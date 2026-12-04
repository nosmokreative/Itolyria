#!/usr/bin/env python3
"""montar.py — gera ficha_imprimivel.html a partir de molde.html, embutindo os SVGs dos caminhos
(mesma leitura do design_v4/src/montar_ficha.py). Depois captura as 2 páginas e confere transbordo.

Uso: python montar.py            (monta e captura)
     python montar.py --so-montar
Saídas: ficha_imprimivel.html, capturas/pagina_1.png, capturas/pagina_2.png, capturas/ficha_imprimivel.pdf
Sem rede: na captura, toda requisição http(s) é bloqueada (as fontes caem nos substitutos da pilha).
"""
import sys, re, datetime
from pathlib import Path

AQUI = Path(__file__).resolve().parent
MOLDE, SAIDA = AQUI / 'molde.html', AQUI / 'ficha_imprimivel.html'
CAPS = AQUI / 'capturas'
ASSETS = AQUI.parents[1] / '07 - Assets' / 'Imagens Aventura' / 'Caminhos Mahou'
CAMINHOS_SVG = [('chama', 'Caminho_SVG-Chama.svg'), ('mares', 'Caminho_SVG-Maré.svg'), ('raiz', 'Caminho_SVG-Raízes.svg'),
                ('sopro', 'Caminho_SVG-Sopro.svg'), ('veu', 'Caminho_SVG-Véu.svg')]


def sprites():
    out = []
    for cid, nome in CAMINHOS_SVG:
        p = ASSETS / nome
        if not p.exists(): sys.exit(f'falta o SVG do caminho: {p}')
        t = p.read_text(encoding='utf8')
        m = re.search(r'<svg\b[^>]*?viewBox="([^"]+)"[^>]*>', t)
        if not m: sys.exit(f'{nome}: sem viewBox')
        corpo = t[m.end():t.rindex('</svg>')]
        corpo = re.sub(r'<title>.*?</title>|<defs>.*?</defs>', '', corpo, flags=re.S)
        corpo = re.sub(r'\s+id="[^"]*"', '', corpo).replace('class="cls-1"', 'class="cam-f"')
        if re.search(r'<script|<foreignObject|<image', corpo, re.I): sys.exit(f'{nome}: elemento não permitido')
        out.append(f'<symbol id="cam-{cid}" viewBox="{m.group(1)}">{corpo}</symbol>')
    return ('<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">'
            + ''.join(out) + '</svg>')


def montar():
    t = MOLDE.read_text(encoding='utf8')
    for ph in ('<!--@SPRITES-->', '<!--@VERSAO-->'):
        if t.count(ph) != 1: sys.exit(f'placeholder {ph} deve ocorrer 1 vez')
    t = t.replace('<!--@SPRITES-->', sprites()).replace('<!--@VERSAO-->', 'montar.py ' + datetime.date.today().isoformat())
    SAIDA.write_text(t, encoding='utf8')
    print('montado:', SAIDA.name, len(t), 'bytes')


# Elementos que saem da sua página (ou da área útil de 10 mm) = transbordo.
CHECA = """() => {
  const r = [];
  document.querySelectorAll('.pagina').forEach((pg, i) => {
    const b = pg.getBoundingClientRect(), pad = parseFloat(getComputedStyle(pg).paddingTop);
    if (pg.scrollHeight > pg.clientHeight + 1) r.push(`página ${i + 1}: conteúdo ${pg.scrollHeight}px > ${pg.clientHeight}px`);
    pg.querySelectorAll('*').forEach(el => {
      const e = el.getBoundingClientRect();
      if (!e.width && !e.height) return;
      if (e.bottom > b.bottom - pad + 1 || e.right > b.right - pad + 1 || e.left < b.left + pad - 1)
        r.push(`página ${i + 1}: ${el.tagName.toLowerCase()}.${el.className} sai da área útil`);
    });
  });
  return r;
}"""


def capturar():
    from playwright.sync_api import sync_playwright
    CAPS.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context(viewport={'width': 900, 'height': 1200}, device_scale_factor=2)
        ctx.route(re.compile(r'^https?://'), lambda rota: rota.abort())
        pg = ctx.new_page(); erros = []
        pg.on('pageerror', lambda e: erros.append(str(e)))
        pg.goto(SAIDA.as_uri()); pg.wait_for_timeout(300)
        prob = pg.evaluate(CHECA)
        for i, el in enumerate(pg.query_selector_all('.pagina'), 1):
            el.screenshot(path=str(CAPS / f'pagina_{i}.png'))
        pg.emulate_media(media='print')
        prob += [f'(impressão) {x}' for x in pg.evaluate(CHECA)]
        pdf = CAPS / 'ficha_imprimivel.pdf'
        pg.pdf(path=str(pdf), format='A4', prefer_css_page_size=True, print_background=True)
        n = len(re.findall(rb'/Type\s*/Page[^s]', pdf.read_bytes()))
        b.close()
    print('páginas no PDF:', n)
    print('transbordo:', prob or 'nenhum')
    print('erros JS:', erros or 'nenhum')
    if n != 2 or prob or erros: sys.exit(1)


if __name__ == '__main__':
    montar()
    if '--so-montar' not in sys.argv: capturar()
