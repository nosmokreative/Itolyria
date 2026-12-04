#!/usr/bin/env python3
"""teste_e19.py — E19 da fase 11: criação em 4 telas (P2 passos 19–22, autor 13/11).

Uso: python teste_e19.py [validar_ficha.py] [_Compendio_Mecanico.md]   (argumentos ignorados; mesma chamada da suíte)
Conferido:
- 19: telas (1) Raça + Fase da vida · (2) Onde cresceu + Lealdade · (3) Problema + O que move · (4) Ofício;
      nome e foto no topo de toda tela;
- 20: valores ocultos até chegar em Ofício pela 1ª vez; depois, visíveis ao voltar; rolagens não mudam ao voltar;
- 21: interlúdios só com rolagens (sem texto); o texto aparece só no final, com a foto acima;
- 22: foto com recorte e zoom.
"""
import re, struct, subprocess, sys, zlib
import tempfile
T = tempfile.gettempdir().replace(chr(92), "/")
from pathlib import Path

SRC = Path(__file__).resolve().parents[1]
OUT = SRC.parent / 'ficha_d4_fase11.html'
CAPT = Path(__file__).resolve().parent / 'capturas'
falhas = 0

def check(nome, ok, det=''):
    global falhas
    falhas += 0 if ok else 1
    print(f"{'OK   ' if ok else 'FALHA'} {nome}" + (f" — {det}" if det else ''))

def png_duas_cores(caminho, w=400, h=200):
    """PNG w×h: metade esquerda vermelha, metade direita azul."""
    linha = b'\x00' + b'\xff\x00\x00' * (w // 2) + b'\x00\x00\xff' * (w - w // 2)
    bloco = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    Path(caminho).write_bytes(b'\x89PNG\r\n\x1a\n' + bloco(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0))
                              + bloco(b'IDAT', zlib.compress(linha * h)) + bloco(b'IEND', b''))

r = subprocess.run([sys.executable, str(SRC / 'montar_ficha.py')], capture_output=True, text=True)
check('montar_ficha.py roda', r.returncode == 0, (r.stdout + r.stderr).strip()[-200:])
js = re.findall(r'<script>(.*?)</script>', OUT.read_text(encoding='utf8'), re.S)[0]
Path(T + '/f11e19.js').write_text(js, encoding='utf8')
r = subprocess.run(['node', '-e', "new Function(require('fs').readFileSync('" + T + "/f11e19.js','utf8'))"], capture_output=True, text=True)
check('sintaxe JS', r.returncode == 0, r.stderr[:200])
png_duas_cores(T + '/f11e19_foto.png')

from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for w, h in ((390, 844), (1440, 900)):
        pg = b.new_context(viewport={'width': w, 'height': h}).new_page(); erros = []
        pg.on('console', lambda m: m.type == 'error' and erros.append(m.text))
        pg.on('pageerror', lambda e: erros.append(str(e)))
        pg.goto(OUT.as_uri()); pg.wait_for_timeout(200)
        ev = pg.evaluate
        P = f'{w}px:'
        dado = lambda v: ev(f"Math.random = () => ({v} - 0.5) / 4")
        def clk(sel):
            pg.keyboard.press('Escape'); pg.click(sel); pg.wait_for_timeout(40)
        clk0 = lambda sel: (pg.click(sel), pg.wait_for_timeout(40))   # sem Esc: no recorte, Esc cancela
        corpo = lambda: pg.inner_text('#criacao-corpo')
        blocos = lambda: ev("[...document.querySelectorAll('#criacao-corpo [data-bloco]')].map(x => x.dataset.bloco)")
        topo = lambda: ev("!!document.querySelector('#criacao-corpo #cr-nome') && !!document.querySelector('#criacao-corpo #cr-foto')")
        valores = lambda: pg.locator('#criacao-corpo .cr-imp').count() + pg.locator('#criacao-corpo .cr-painel').count()
        previa = lambda: pg.inner_text('#cr-rodape .cr-previa')
        avancar = lambda: clk('[data-cr=avancar]')

        # ── 19: quatro telas ──
        et = ev("[...document.querySelectorAll('#cr-etapas button')].map(x => x.textContent.trim())")
        check(f'{P} 4 etapas, a última é Ofício', len(et) == 4 and et[3] == 'Ofício', str(et))
        check(f'{P} tela 1: Raça + Fase da vida', blocos() == ['rId', 'idadeId'], str(blocos()))
        check(f'{P} tela 1: nome e foto no topo', topo())
        check(f'{P} sem nome não avança', pg.locator('[data-cr=avancar]').is_disabled())
        pg.fill('#cr-nome', 'Ilwen')
        clk('[data-k=rId][data-v=elfo]'); clk('[data-k=idadeId][data-v=idoso]')
        # ── 20: valores ocultos antes de Ofício ──
        check(f'{P} antes de Ofício: cards sem valores', valores() == 0 and '+1' not in corpo(), corpo()[:200])
        check(f'{P} antes de Ofício: prévia sem números', not re.search(r'\d', previa()), previa())
        # ── 21: interlúdio só com rolagens ──
        avancar()
        check(f'{P} interlúdio 1: 5 atributos base + idade', pg.locator('[data-cr=rolar]').count() == 6)
        check(f'{P} interlúdio sem texto de história', pg.locator('#criacao-corpo .narrativa').count() == 0
              and pg.locator('#criacao-corpo .cr-chip').count() == 0)
        check(f'{P} interlúdio: nome e foto no topo', topo())
        check(f'{P} interlúdio: não segue sem rolar', pg.locator('[data-cr=avancar]').is_disabled())
        for i, k in enumerate(['FOR', 'VIG', 'AGI', 'INT', 'VONT']):
            dado(i % 4 + 1); clk(f'[data-cr=rolar][data-d={k}]')
        dado(3); clk('[data-cr=rolar][data-d=idade]'); pg.keyboard.press('Escape')
        rolls = ev('JSON.stringify(wzSel.rolls)')
        check(f'{P} dados rolados', ev('wzSel.rolls.FOR') == 1 and ev('wzSel.rolls.VONT') == 1 and ev('wzSel.rolls.idade') == 3, rolls)
        check(f'{P} interlúdio antes de Ofício: mostra só a face', '+3' not in corpo() and 'VIG' not in pg.inner_text('.cr-dados:not(.cr-dados-base)'), corpo()[:300])
        avancar()
        check(f'{P} tela 2: Onde cresceu + Lealdade', blocos() == ['hId', 'assocId'], str(blocos()))
        check(f'{P} "Onde você cresceu?" no lugar de "Como você cresceu?"', 'Onde você cresceu?' in corpo() and 'Como você cresceu' not in corpo())
        check(f'{P} tela 2: nome e foto no topo', topo() and pg.input_value('#cr-nome') == 'Ilwen')
        clk('[data-k=hId][data-v=sabio]'); clk('[data-k=assocId][data-v=merc]')
        avancar()
        check(f'{P} tela 2 → 3 sem interlúdio (não há dado)', blocos()[:2] == ['estId', 'motId'], str(blocos()))
        check(f'{P} tela 3: nome e foto no topo', topo())
        est, mot = ev('Object.keys(ESTILOS)[0]'), ev('Object.keys(MOTIVACOES)[0]')
        clk(f'[data-k=estId][data-v={est}]'); clk(f'[data-k=motId][data-v={mot}]')
        check(f'{P} tela 3: ainda sem valores', valores() == 0, corpo()[:200])
        avancar()
        check(f'{P} interlúdio 2: só o peso da fraqueza', pg.locator('[data-cr=rolar]').count() == 1
              and pg.locator('[data-cr=rolar][data-d=pf]').count() == 1 and pg.locator('#criacao-corpo .narrativa').count() == 0)
        dado(2); clk('[data-cr=rolar][data-d=pf]'); pg.keyboard.press('Escape')
        avancar()
        check(f'{P} tela 4: Ofício, com nome e foto no topo', pg.locator('[data-cr=classe]').count() == 8 and topo())
        check(f'{P} em Ofício a prévia mostra números', bool(re.search(r'Vida \d', previa())), previa())
        # ── 20: ao voltar, valores visíveis e rolagens iguais ──
        clk('[data-cr=ir][data-n="1"]')
        check(f'{P} voltou à tela 1: valores visíveis', valores() > 0 and '+1' in corpo(), corpo()[:200])
        clk('[data-k=idadeId][data-v=adulto]')
        avancar()
        check(f'{P} voltar não abre interlúdio de novo nem muda rolagem', blocos() == ['hId', 'assocId'] and ev('JSON.stringify(wzSel.rolls)') ==
              rolls.replace('"pf":null', '"pf":2'), ev('JSON.stringify(wzSel.rolls)'))
        clk('[data-cr=ir][data-n="4"]')
        clk('[data-cr=classe][data-v=soldado]'); clk('[data-cr=liberar][data-v=chama]'); clk('[data-cr=liberar][data-v=mares]'); clk('[data-cr=base]:not([disabled])')   # D90: 2 caminhos primeiro

        # ── 22: foto com recorte e zoom ──
        pg.set_input_files('#cr-foto', T + '/f11e19_foto.png'); pg.wait_for_selector('#cr-corte:not(.oculto)', timeout=3000)
        check(f'{P} escolher foto abre o recorte, com zoom', pg.locator('#cr-corte #cr-zoom').count() == 1 and ev('wzSel.foto') is None)
        vis = pg.locator('#cr-corte .cr-corte-vis').bounding_box()
        cx, cy = vis['x'] + vis['width'] / 2, vis['y'] + vis['height'] / 2
        pg.mouse.move(cx, cy); pg.mouse.down(); pg.mouse.move(cx + 600, cy, steps=5); pg.mouse.up()   # arrasta a imagem para a direita
        pg.screenshot(path=str(CAPT / f'e19_{w}_recorte.png'))
        clk0('[data-cr=usarFoto]')
        cor = ev("""(async () => { const im = new Image(); im.src = wzSel.foto; await im.decode();
            const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
            const x = c.getContext('2d'); x.drawImage(im, 0, 0);
            const p = (px, py) => [...x.getImageData(px, py, 1, 1).data].slice(0, 3);
            return { w: im.naturalWidth, h: im.naturalHeight, meio: p(128, 128), dir: p(250, 128) }; })()""")
        check(f'{P} foto salva quadrada 256×256', cor['w'] == 256 and cor['h'] == 256, str(cor))
        check(f'{P} arrastar para a direita mostra o lado esquerdo (vermelho)', cor['dir'][0] > 200 and cor['dir'][2] < 60, str(cor))
        check(f'{P} recorte fecha e a foto aparece no topo', ev("document.getElementById('cr-corte').classList.contains('oculto')")
              and pg.locator('#criacao-corpo .cr-foto img').count() == 1)
        clk('[data-cr=ajustarFoto]'); pg.wait_for_selector('#cr-corte:not(.oculto)')
        pg.fill('#cr-zoom', '4'); pg.dispatch_event('#cr-zoom', 'input')
        antes = ev('wzSel.foto')
        clk0('[data-cr=cancelarFoto]')
        check(f'{P} cancelar o ajuste mantém a foto', ev('wzSel.foto') == antes and ev("document.getElementById('cr-corte').classList.contains('oculto')"))
        clk('[data-cr=ajustarFoto]'); pg.wait_for_selector('#cr-corte:not(.oculto)'); pg.keyboard.press('Escape'); pg.wait_for_timeout(40)
        check(f'{P} Esc cancela o ajuste', ev('wzSel.foto') == antes and ev("document.getElementById('cr-corte').classList.contains('oculto')"))
        clk('[data-cr=ajustarFoto]'); pg.wait_for_selector('#cr-corte:not(.oculto)')
        pg.fill('#cr-zoom', '4'); pg.dispatch_event('#cr-zoom', 'input')
        vis = pg.locator('#cr-corte .cr-corte-vis').bounding_box(); cx, cy = vis['x'] + vis['width'] / 2, vis['y'] + vis['height'] / 2
        pg.mouse.move(cx, cy); pg.mouse.down(); pg.mouse.move(cx - 900, cy, steps=5); pg.mouse.up()   # zoom 4 e arrasta para a esquerda
        clk0('[data-cr=usarFoto]')
        cor = ev("""(async () => { const im = new Image(); im.src = wzSel.foto; await im.decode();
            const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
            return [...x.getImageData(6, 128, 1, 1).data].slice(0, 3); })()""")
        check(f'{P} zoom 4 + arrastar para a esquerda: tudo azul', cor[2] > 200 and cor[0] < 60, str(cor))

        # ── 21: texto só no final, foto acima ──
        avancar()
        ordem = ev("""(() => { const f = document.querySelector('#criacao-corpo .cr-cron-foto'), t = document.querySelector('#criacao-corpo .cr-cronica h2');
            return f && t ? [f.getBoundingClientRect().bottom, t.getBoundingClientRect().top, !!f.querySelector('img')] : null; })()""")
        check(f'{P} final: foto acima da história', bool(ordem) and ordem[0] <= ordem[1] and ordem[2], str(ordem))
        check(f'{P} final: história inteira', 'Crônica de Ilwen' in corpo() and pg.locator('#criacao-corpo .cr-hist-txt').count() == 3)
        pg.screenshot(path=str(CAPT / f'e19_{w}_final.png'))
        clk('[data-cr=criar]')
        check(f'{P} personagem criado com a foto recortada', ev("telaAtual") == 'ficha' and ev("currentChar.nome") == 'Ilwen'
              and ev("(currentPhotoDataUrl || '').startsWith('data:image/jpeg')"))

        # ── Gerar aleatório: cai em Ofício, com valores ──
        ev("irPara('criacao')"); pg.wait_for_timeout(60)
        clk('[data-cr=aleatorio]')
        check(f'{P} aleatório: Ofício com valores à vista', pg.locator('[data-cr=classe]').count() == 8 and bool(re.search(r'Vida \d', previa())))
        clk('[data-cr=ir][data-n="1"]')
        check(f'{P} aleatório: ao voltar, valores visíveis', valores() > 0)
        check(f'{P} sem erros de console', not erros, '; '.join(erros)[:300])
    b.close()

print(f'\n{falhas} falha(s)')
sys.exit(1 if falhas else 0)
