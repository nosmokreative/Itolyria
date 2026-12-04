#!/usr/bin/env python3
"""teste_e22.py — E22 da fase 11: P2 passos 27, 28 e 29 (combate redesenhado).

Uso: python teste_e22.py [validar_ficha.py] [_Compendio_Mecanico.md]   (argumentos ignorados; mesma chamada da suíte)
Conferido (390 e 1440 px):
- N2: Livre gasta a Ação quando a Livre acabou ou está bloqueada; Ação nunca gasta a Livre; Ataque Extra devolve a Ação;
- Mochila: poção gasta a Ação e some; sem consumível mostra "Nada na mochila.";
- Iniciativa: lista salva no personagem, adicionar/mover/remover, marcador avança, save antigo sem vez abre;
- Tela: Perfil < Ações < Habilidades < Mochila; popup com símbolo e botão Usar; aviso "Vai gastar sua Ação"; foco apaga;
- sem rolagem horizontal e sem erros de console. Capturas: testes/capturas/e22_*.png
"""
import subprocess, sys
from pathlib import Path

SRC = Path(__file__).resolve().parents[1]
OUT = SRC.parent / 'ficha_d4_v2.html'
CAPT = SRC / 'testes' / 'capturas'; CAPT.mkdir(exist_ok=True)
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
        _clique = pg.click   # E18: como o jogador, fecha o popup de dado (Esc) antes de clicar
        pg.click = lambda *a, **k: (pg.keyboard.press('Escape'), _clique(*a, **k))[1]
        pg.on('console', lambda m: m.type == 'error' and erros.append(m.text))
        pg.on('pageerror', lambda e: erros.append(str(e)))
        pg.goto(OUT.as_uri()); pg.wait_for_timeout(200)
        def ev(expr):
            try: return pg.evaluate(expr)
            except Exception as e: return 'ERRO ' + str(e)[:80]
        clk = lambda sel: (pg.click(sel, timeout=3000), pg.wait_for_timeout(50))
        P = f'{w}px:'
        ev("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(200)
        ev("Math.random = () => 0.5")
        ev("usarNovoPersonagem(personagemExemplo()); irPara('combate')"); pg.wait_for_timeout(100)

        # ── N2 (slotDe)
        check(f'{P} N2: Livre usa a Livre', ev("slotDe({slot:'livre'})") == 'livre')
        ev("turnoState.slots.livre = true")
        check(f'{P} N2: Livre usada, Livre gasta a Ação', ev("slotDe({slot:'livre'})") == 'acao')
        ev("turnoState.slots.acao = true")
        check(f'{P} N2: as duas usadas, nada cabe', ev("slotDe({slot:'livre'})") is None)
        ev("turnoState.slots.livre = false")
        check(f'{P} N2: Ação usada, Livre livre: Ação nunca usa a Livre', ev("slotDe({slot:'acao'})") is None and ev("slotDe({slot:'livre'})") == 'livre')
        ev("turnoState.slots.acao = false; turnoState.slots.livre = true")   # Ataque Extra devolve a Ação
        check(f'{P} N2: Ação devolvida (Ataque Extra), Livre volta a depender só da Livre', ev("slotDe({slot:'livre'})") == 'acao' and ev("slotDe({slot:'acao'})") == 'acao')
        ev("turnoState.slots.livre = false; turnoState.conds.push({id:'exausto', dur:3, t:1, origem:'ficha'}); renderCombate()")
        check(f'{P} N2: Exausto bloqueia a Livre, Livre usa a Ação', ev("slotDe({slot:'livre'})") == 'acao')
        ev("turnoState.conds = []; renderCombate()")

        # ── Mochila
        check(f'{P} mochila vazia: "Nada na mochila." e nenhum Usar', 'Nada na mochila.' in pg.inner_text('.cb-mochila') and pg.locator('[data-c=usarItem]').count() == 0)
        ev("irPara('ficha'); adicionarItem('pocao_cura'); adicionarItem('pocao_cura'); irPara('combate')"); pg.wait_for_timeout(80)
        ivs = ev("consumiveisCombate().map(c => c.i)") or []
        check(f'{P} mochila lista as duas poções', len(ivs) == 2 and pg.locator('[data-c=usarItem]').count() == 2, str(ivs))
        ev("currentHp = 1")
        ev(f"usarConsumivelCombate({ivs[0]})")
        check(f'{P} poção gasta a Ação, some do inventário e cura', ev("turnoState.slots.acao") is True and ev(f"inventario[{ivs[0]}]") is None and ev("currentHp") > 1)
        hp1 = ev("currentHp"); ev(f"usarConsumivelCombate({ivs[1]})")
        check(f'{P} segunda poção com a Ação usada não cura', ev("currentHp") == hp1 and ev(f"inventario[{ivs[1]}]") is not None)
        ev("desfazerCombate()")
        check(f'{P} Desfazer devolve a poção', ev(f"inventario[{ivs[0]}]") is not None and ev("turnoState.slots.acao") is False)
        ev("encerrarTurnoCombate(); desfazerCombate(); currentHp = hpMaxCombate()")

        # ── Iniciativa
        check(f'{P} iniciativa nova: 1 item, o próprio personagem', ev("listaIni().length") == 1 and ev("listaIni()[0].voce") is True)
        ev("addIni('Lobo'); addIni('  '); addIni('')")
        check(f'{P} iniciativa: nome vazio não entra', ev("listaIni().length") == 2)
        ev("moverIni(1, -1)")
        check(f'{P} iniciativa: ↑ põe o Lobo primeiro', ev("listaIni()[0].nome") == 'Lobo')
        ev("moverIni(0, -1)")
        check(f'{P} iniciativa: mover nas pontas não faz nada', ev("listaIni()[0].nome") == 'Lobo')
        ev("remIni(1)")
        check(f'{P} iniciativa: o próprio personagem não sai', ev("listaIni().length") == 2)
        ev("renIni(0, 'Lobo cinzento')")
        pg.reload(); pg.wait_for_timeout(200)
        ev("irPara('combate')"); pg.wait_for_timeout(80)
        nomes = ev("listaIni().map(i => i.nome)")
        check(f'{P} iniciativa: ordem e nome salvos após recarregar', nomes and nomes[0] == 'Lobo cinzento' and len(nomes) == 2, str(nomes))
        ev("turnoState.vez = 0; encerrarTurnoCombate()")
        check(f'{P} encerrar turno avança o marcador', ev("turnoState.vez") == 1)
        ev("delete turnoState.vez; delete turnoState.foco")
        check(f'{P} save antigo sem vez/foco abre sem erro', ev("(renderCombate(), pg_ok = true)") is True and pg.locator('.cb-ini-chip.vez').count() == 1)
        ev("remIni(0)"); check(f'{P} iniciativa: remover o Lobo', ev("listaIni().length") == 1)

        # ── Tela
        ev("addIni('Goblin'); renderCombate()")
        pos = ev("""(() => { const q = s => document.querySelector(s), ord = (a, b) => !!(q(a).compareDocumentPosition(q(b)) & Node.DOCUMENT_POSITION_FOLLOWING);
            return ord('.cb-perfil', '.cb-acoes') && ord('.cb-acoes', '.cb-habs') && ord('.cb-habs', '.cb-mochila'); })()""")
        check(f'{P} ordem: Perfil, Ações, Habilidades, Mochila', pos is True)
        check(f'{P} chips de iniciativa e Rolar 1d8', pg.locator('.cb-ini-chip').count() == 2 and pg.locator('[data-c=iniciativa]').count() == 1)
        check(f'{P} blocos por caminho com símbolo', pg.locator('.cb-habs .cb-bloco svg use[href^="#cam-"]').count() >= 1)
        # editar iniciativa
        clk('[data-c=iniEditar]')
        check(f'{P} folha da iniciativa abre', pg.locator('[role=dialog] #cb-ini-nome').count() == 1)
        pg.fill('#cb-ini-nome', 'Corvo'); clk('[data-c=iniAdd]')
        check(f'{P} adicionar pela folha', ev("listaIni().map(i => i.nome).includes('Corvo')"))
        clk('[data-c=fechar]')
        # popup de habilidade
        hab = 'mago_vetor_de_pressao'
        clk(f'[data-c=abrirHab][data-v={hab}]')
        check(f'{P} popup: símbolo do caminho e botão Usar', pg.locator('[role=dialog] use[href^="#cam-"]').count() == 1 and pg.locator('[role=dialog] [data-c=usarHab]').count() == 1)
        ev("turnoState.slots.livre = true; renderCombate()")
        check(f'{P} popup: aviso "Vai gastar sua Ação"', 'Vai gastar sua Ação' in pg.inner_text('[role=dialog]'))
        pg.screenshot(path=str(CAPT / f'e22_{w}_popup.png'))
        clk('[data-c=usarHab]')
        check(f'{P} Usar Livre com Livre gasta a Ação e fecha o popup', ev("turnoState.slots.acao") is True and pg.locator('[role=dialog]').count() == 0)
        check(f'{P} log registra "usou a Ação"', ev("turnoState.log.some(l => l.msg.includes('usou a Ação'))"))
        # foco
        ev("encerrarTurnoCombate(); turnoState.slots.livre = true; renderCombate()")
        clk('[data-c=foco][data-v=livre]')
        check(f'{P} foco Livre (Livre usada) apaga item Livre', pg.locator('.cb-hab.apagado').count() >= 1)
        clk('[data-c=foco][data-v=livre]')
        check(f'{P} clicar de novo tira o foco', ev("turnoState.foco") is None)
        # movimento
        clk('#cb-mov')
        check(f'{P} Movimento: checkbox marca usado', ev("turnoState.slots.mov") is True)
        ev("turnoState.slots.livre = false; renderCombate()")
        pg.screenshot(path=str(CAPT / f'e22_{w}_combate.png'), full_page=(w == 390))

        sem_rolagem = ev("document.documentElement.scrollWidth <= window.innerWidth")
        check(f'{P} sem rolagem horizontal', sem_rolagem is True, str(ev("[document.documentElement.scrollWidth, window.innerWidth]")))
        alvos = ev("""[...document.querySelectorAll('#tela-combate button')].filter(e => e.offsetParent)
            .map(e => [e.dataset.c || e.className, Math.round(e.getBoundingClientRect().height)]).filter(([_, h]) => h < 44)""")
        check(f'{P} toque mínimo 44px', not alvos, str(alvos))
        check(f'{P} sem erros de console', not erros, '; '.join(erros)[:200])
        pg.close()
    b.close()

print(f'\n{falhas} falha(s)')
sys.exit(1 if falhas else 0)
