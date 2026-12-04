#!/usr/bin/env python3
"""teste_e21.py — E21 da fase 11: P2 passos 23, 24 e 25 (pedidos de UX do autor, 13/11).

Uso: python teste_e21.py [validar_ficha.py] [_Compendio_Mecanico.md]   (argumentos ignorados; mesma chamada da suíte)
Conferido (390 e 1440 px):
- passo 23: na criação, cada habilidade mostra o que faz (texto do efeito), sem mudar o id;
- passo 24: na aba Habilidades, blocos por caminho com o SVG do caminho (símbolo embutido no HTML);
- passo 25: renomear habilidade fica no personagem (nomesHab), id e nome canônico intactos;
  \"Restaurar nome original\" apaga o nome do jogador; combate usa o nome do jogador;
- sem erros de console.
"""
import subprocess, sys
from pathlib import Path

SRC = Path(__file__).resolve().parents[1]
OUT = SRC.parent / 'ficha_d4_v2.html'
falhas = 0

def check(nome, ok, det=''):
    global falhas
    falhas += 0 if ok else 1
    print(f"{'OK   ' if ok else 'FALHA'} {nome}" + (f" — {det}" if det else ''))

r = subprocess.run([sys.executable, str(SRC / 'montar_ficha.py')], capture_output=True, text=True)
check('montar_ficha.py roda', r.returncode == 0, (r.stdout + r.stderr).strip()[-200:])

from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for w, h in ((390, 844), (1440, 900)):
        pg = b.new_context(viewport={'width': w, 'height': h}).new_page(); erros = []
        pg.on('console', lambda m: m.type == 'error' and erros.append(m.text))
        pg.on('pageerror', lambda e: erros.append(str(e)))
        pg.goto(OUT.as_uri()); pg.wait_for_timeout(200)
        def ev(expr):
            try: return pg.evaluate(expr)
            except Exception: return None
        P = f'{w}px:'
        def preenche(sel, val):
            try: pg.fill(sel, val, timeout=2000)
            except Exception: check(f'{P} campo {sel}', False, 'campo ausente')
        def clk(sel):
            try: pg.click(sel, timeout=2000); pg.wait_for_timeout(60)
            except Exception as e: check(f'{P} clique em {sel}', False, 'elemento ausente')
        ev("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(200)
        ev("""(() => { localStorage.removeItem('d4_sessao_turno'); turnoState = null;
            usarNovoPersonagem(montarPersonagem({ nome: 'PHab', rId: 'elfo', cId: 'soldado', hId: 'sabio',
            assocId: 'none', nivel: 1, rolls: { raca: 1, idade: 1, pf: 1 },
            caminhos: MAHOU.filter(h => h.classe === 'soldado' && h.tipo === 'base').map(h => h.id) })); irPara('ficha'); })()""")
        pg.wait_for_timeout(100)

        # ── passo 23: criação mostra o efeito
        base = ev("arvoreDe('soldado')[0]")
        com = ev("htmlListaNos(arvoreDe('soldado'), arvoreDe('soldado'), [], 4, 'data-cr=\"base\"', { efeito: true })")
        sem = ev("htmlListaNos(arvoreDe('soldado'), arvoreDe('soldado'), [], 4, 'data-cr=\"base\"')")
        txt_ef = ev(f"efeitoTxt(efeitoRodadas(arvoreDe('soldado')[0].efeito))")
        check(f'{P} passo 23: criação mostra o efeito de cada habilidade', (com or '').count('fc-no-ef') == len(ev("arvoreDe('soldado')") or []) and txt_ef in (com or ''), str(txt_ef)[:60])
        check(f'{P} passo 23: sem a opção, a lista segue sem efeito', 'fc-no-ef' not in (sem or ''))

        # ── passo 24: blocos por caminho com SVG
        pg.evaluate("fichaAba = 'hab'; fichaLadoAba = 'hab'; fichaUi.caminho = 'todos'; fichaUi.editando = false; fichaUi.pentaAberto = true; renderFicha()")
        pg.wait_for_timeout(80)
        n_bl = pg.locator('#ficha-corpo .fc-bloco, .fc-bloco').count()
        n_ids = ev("currentChar.caminhos.map(id => arvoreClasse().find(h => h.id === id).caminho).filter((c, i, a) => a.indexOf(c) === i).length")
        check(f'{P} passo 24: um bloco por caminho com habilidade', n_bl == n_ids and n_bl > 0, f'blocos={n_bl} caminhos={n_ids}')
        logos = pg.evaluate("[...document.querySelectorAll('.fc-bloco-topo svg.fc-logo use')].map(u => u.getAttribute('href'))")
        ok_sym = all(pg.evaluate(f"!!document.querySelector('symbol[id=\"{h[1:]}\"]')") for h in logos) if logos else False
        check(f'{P} passo 24: cada bloco tem SVG do caminho embutido', len(logos) == n_bl and ok_sym, str(logos))
        check(f'{P} passo 24: cinco símbolos de caminho no HTML', ev("document.querySelectorAll('symbol[id^=\"cam-\"]').length") == 5)

        # ── passo 25: renomear
        hid = ev("arvoreClasse().filter(h => currentChar.caminhos.includes(h.id))[0].id")
        canon = ev(f"MAHOU.find(h => h.id === '{hid}').nome")
        clk(f'button[aria-label="Renomear {canon}"]')
        check(f'{P} passo 25: Renomear abre campo com o nome atual', pg.locator(f'#hab-nome-{hid}').count() == 1)
        preenche(f'#hab-nome-{hid}', 'Golpe Meu'); clk(f'[data-f="salvarNome"][data-h="{hid}"]')
        salvo = ev(f"(JSON.parse(localStorage.getItem('d4_chars'))['PHab'] || {{}}).char.nomesHab")
        check(f'{P} passo 25: nome do jogador guardado no personagem', (salvo or {}).get(hid) == 'Golpe Meu', str(salvo))
        check(f'{P} passo 25: ficha mostra o nome do jogador', pg.locator('.fc-hab h3', has_text='Golpe Meu').count() == 1)
        check(f'{P} passo 25: id e nome canônico intactos', ev(f"MAHOU.find(h => h.id === '{hid}').nome") == canon
              and pg.locator(f'[data-f="restaurarNome"][data-h="{hid}"]').count() == 1)
        check(f'{P} passo 25: combate usa o nome do jogador', ev(f"nomeHab(arvoreClasse().find(h => h.id === '{hid}'), currentChar)") == 'Golpe Meu')
        check(f'{P} passo 25: criação segue com o nome canônico', ev(f"nomeHab(MAHOU.find(h => h.id === '{hid}'))") == canon)

        clk(f'[data-f="restaurarNome"][data-h="{hid}"]')
        check(f'{P} passo 25: restaurar apaga o nome do jogador', ev("currentChar.nomesHab") is None
              and pg.locator('.fc-hab h3', has_text=canon).count() >= 1)

        # cancelar não grava
        clk(f'button[aria-label="Renomear {canon}"]')
        preenche(f'#hab-nome-{hid}', 'Outro'); clk('[data-f="cancelarNome"]')
        check(f'{P} cancelar não grava', ev("currentChar.nomesHab") is None)

        check(f'{P} sem erros de console', not erros, '; '.join(erros)[:200])
        pg.close()
    b.close()

print(f'\n{falhas} falha(s)')
sys.exit(1 if falhas else 0)
