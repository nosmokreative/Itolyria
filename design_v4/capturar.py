#!/usr/bin/env python3
"""capturar.py — capturas da v4 em 390 e 1440 px, em design_v4/capturas/. Uso: python capturar.py"""
from pathlib import Path
from playwright.sync_api import sync_playwright

AQUI = Path(__file__).resolve().parent
HTML = AQUI.parent / 'ficha_d4_v4.html'
OUT = AQUI / 'capturas'; OUT.mkdir(exist_ok=True)

with sync_playwright() as pw:
    b = pw.chromium.launch()
    for w, h in ((390, 844), (1440, 900)):
        larga = w >= 1024
        ctx = b.new_context(viewport={'width': w, 'height': h}); pg = ctx.new_page(); erros = []
        pg.on('pageerror', lambda e: erros.append(str(e)))
        pg.goto(HTML.as_uri()); pg.wait_for_timeout(400)
        ev = pg.evaluate
        snap = lambda nome, full=False: (pg.wait_for_timeout(450), pg.screenshot(path=str(OUT / f'{nome}_{w}.png'), full_page=full))
        ev("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(300)
        ev("aplicarTema('dia'); usarNovoPersonagem(personagemExemplo()); irPara('ficha')")
        snap('01_ficha', True)
        pg.click('.fc-per.forte, .fc-per'); pg.wait_for_timeout(950); snap('02_pericia_dado'); pg.keyboard.press('Escape'); pg.click('[data-f=fecharRoll]')
        ev("fichaAba = 'hab'; fichaLadoAba = 'hab'; renderFicha()"); snap('03_habilidades_baixa')
        if not larga:
            pg.click('.alca'); snap('04_habilidades_alta'); pg.click('.alca')
        pg.click('.no[data-v=chama]'); pg.wait_for_timeout(1300); snap('04b_roda_chama')
        pg.click('.fc-editar'); snap('05_editar'); pg.click('.fc-editar')
        ev("fichaAba = 'itens'; fichaLadoAba = 'itens'; renderFicha()"); snap('06_itens', True)
        pg.click('#btn-entrar-combate'); pg.wait_for_timeout(300); snap('07_combate', True)
        ev("receberDanoCombate(99); renderCombate()"); snap('08_morte')
        ev("fecharFolhasCombate(); turnoState.queda = false; renderCombate(); sairDoCombate()"); pg.wait_for_timeout(200)
        ev("irPara('criacao')"); snap('09_criacao')
        ev("aplicarTema('noite'); irPara('ficha'); fichaAba = 'ficha'; renderFicha()"); snap('10_noite_ficha', True)
        ev("fichaAba = 'hab'; fichaLadoAba = 'hab'; renderFicha()"); snap('11_noite_habilidades')
        print(w, 'erros JS:', erros or 'nenhum')
        ctx.close()
    b.close()
