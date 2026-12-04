# Monta simulacao.html: modelo.html + SVGs dos caminhos como <symbol id="cam-<id>"> (mesma regra do montar_ficha.py da fase11).
import re, sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
ASSETS = AQUI.parents[2] / '07 - Assets' / 'Imagens Aventura' / 'Caminhos Mahou'
CAMINHOS_SVG = [('chama', 'Caminho_SVG-Chama.svg'), ('mares', 'Caminho_SVG-Maré.svg'), ('raiz', 'Caminho_SVG-Raízes.svg'),
                ('sopro', 'Caminho_SVG-Sopro.svg'), ('veu', 'Caminho_SVG-Véu.svg')]

def sprites():
    out = []
    for cid, nome in CAMINHOS_SVG:
        t = (ASSETS / nome).read_text(encoding='utf-8')
        m = re.search(r'<svg[^>]*viewBox="([^"]+)"[^>]*>', t)
        if not m: sys.exit(f'{nome}: sem viewBox')
        corpo = t[m.end():t.rindex('</svg>')]
        corpo = re.sub(r'<title>.*?</title>|<defs>.*?</defs>', '', corpo, flags=re.S)
        corpo = re.sub(r'\s+id="[^"]*"|\s+data-name="[^"]*"', '', corpo).replace('class="cls-1"', 'class="cam-f"')
        corpo = re.sub(r'(\d+\.\d)\d+', r'\1', corpo)   # 1 casa decimal basta a 1080 px
        corpo = re.sub(r'>\s+<', '><', corpo).strip()
        if re.search(r'<script|<foreignObject|<image', corpo, re.I): sys.exit(f'{nome}: elemento não permitido')
        out.append(f'<symbol id="cam-{cid}" viewBox="{m.group(1)}">{corpo}</symbol>')
    return ('<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">'
            + ''.join(out) + '</svg>')

modelo = (AQUI / 'modelo.html').read_text(encoding='utf-8')
d20 = re.search(r"const DP_D20 = '([^']+)'", (AQUI.parents[1] / 'fase11_src' / 'ui-dado.js').read_text(encoding='utf-8')).group(1)
html = modelo.replace('<!--SPRITE-->', sprites(), 1).replace('__D20__', d20, 1)
(AQUI / 'simulacao.html').write_text(html, encoding='utf-8')
print(f'simulacao.html: {len(html) // 1024} KB')
