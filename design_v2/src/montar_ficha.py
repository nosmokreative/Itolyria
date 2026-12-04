#!/usr/bin/env python3
"""montar_ficha.py — junta os módulos de fase11_src/ em ../ficha_d4_fase11.html.

Uso: python montar_ficha.py [saída.html]
O HTML gerado nunca é editado à mão: edite os módulos e monte de novo.
Falha se um placeholder do shell não ocorrer exatamente 1 vez ou se faltar módulo.
"""
import sys, re, hashlib, datetime
from pathlib import Path

SRC = Path(__file__).resolve().parent
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else SRC.parent / 'ficha_d4_v2.html'
JS = ['dados.js', 'calculo.js', 'app.js', 'ui-dado.js', 'ui-criacao.js', 'ui-ficha.js', 'ui-combate.js']
# E21 (P2 passo 24): SVGs dos caminhos, lidos da pasta de assets do vault (não copiados para cá).
CAMINHOS_SVG = [('chama', 'Caminho_SVG-Chama.svg'), ('mares', 'Caminho_SVG-Maré.svg'), ('raiz', 'Caminho_SVG-Raízes.svg'),
                ('sopro', 'Caminho_SVG-Sopro.svg'), ('veu', 'Caminho_SVG-Véu.svg')]
ASSETS = SRC.parents[2] / '07 - Assets' / 'Imagens Aventura' / 'Caminhos Mahou'

def sprites():
    # Cada SVG vira <symbol id="cam-<id>">: sem <title>, <defs> nem ids repetidos; preenchimento via classe cam-f (currentColor).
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

def ler(nome):
    p = SRC / nome
    if not p.exists(): sys.exit(f'falta o módulo {nome}')
    return p.read_text(encoding='utf8').rstrip('\n')

def trocar(txt, marca, valor):
    n = txt.count(marca)
    if n != 1: sys.exit(f'placeholder {marca}: {n} ocorrências (esperado 1)')
    return txt.replace(marca, valor)

css = ler('estilo.css') + chr(10) + ler('estilo-v2.css')
js = '\n\n'.join(f'// ▓▓▓▓ {m} ▓▓▓▓\n' + ler(m) for m in JS)
if '</script' in js.lower(): sys.exit('"</script" dentro do JS quebraria o HTML')
html = ler('shell.html')
html = trocar(html, '/*@CSS*/', css)
html = trocar(html, '/*@JS*/', js)
selo = hashlib.sha1((css + js).encode('utf8')).hexdigest()[:10]
html = trocar(html, '<!--@SPRITES-->', sprites())
html = trocar(html, '<!--@VERSAO-->', f'fase11 {datetime.date.today().isoformat()} {selo}')
OUT.write_text(html + '\n', encoding='utf8')
print(f'{OUT.name}: {len(html.splitlines())} linhas, {len(html.encode("utf8")) // 1024} KB, selo {selo}')
