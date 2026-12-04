#!/usr/bin/env python3
"""teste_e20.py — E20 da fase 11: excluir personagem no menu Personagens (P2 passo 33, pedido do autor 17/11).

Uso: python teste_e20.py [validar_ficha.py] [_Compendio_Mecanico.md]   (argumentos ignorados; mesma chamada da suíte)
Conferido (390 e 1440 px):
- cada linha tem Excluir; Excluir abre a confirmação na própria folha; Cancelar não tira nada;
- Confirmar em personagem não usado: some da lista e de d4_chars; a ficha aberta segue igual;
- Confirmar no personagem em uso: abre o restante (d4_em_uso aponta para ele); sem nenhum, vai para a Criação;
- combate salvo do excluído some; recarregar a página não traz o excluído de volta;
- Abrir e Criar novo seguem funcionando; sem erros de console.
"""
import re, subprocess, sys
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
        ev = pg.evaluate
        P = f'{w}px:'
        clk = lambda sel: (pg.click(sel), pg.wait_for_timeout(60))
        ev("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(200)
        novo = lambda nome, cls='soldado': ev(f"""(() => {{ localStorage.removeItem('d4_sessao_turno'); turnoState = null;
            usarNovoPersonagem(montarPersonagem({{ nome: '{nome}', rId: 'elfo', cId: '{cls}', hId: 'sabio',
            assocId: 'none', nivel: 1, rolls: {{ raca: 1, idade: 1, pf: 1 }},
            caminhos: MAHOU.filter(h => h.classe === '{cls}' && h.tipo === 'base').map(h => h.id) }})); irPara('ficha'); }})()""")
        nomes = lambda: ev("Object.keys(JSON.parse(localStorage.getItem('d4_chars') || '{}'))")
        lista = lambda: pg.evaluate("[...document.querySelectorAll('#folhas .fc-perso [data-abrir]')].map(b => decodeURIComponent(b.dataset.abrir))")
        abre_lista = lambda: (ev("document.getElementById('folhas').innerHTML = ''"), clk('#btn-personagens'))
        fecha = lambda: (pg.keyboard.press('Escape'), pg.wait_for_timeout(40), ev("document.getElementById('folhas').innerHTML = ''"))

        novo('PNao'); novo('POutro'); novo('PUso')          # PUso fica em uso
        abre_lista()
        check(f'{P} lista: Excluir em cada personagem', pg.locator('#folhas .fc-perso-excluir').count() == 3)
        check(f'{P} lista: Abrir e Excluir são botões separados', pg.locator('#folhas .fc-perso button[data-abrir]').count() == 3
              and pg.locator('#folhas .fc-perso button[data-excluir]').count() == 3)

        # ── Cancelar não tira nada
        pg.click('#folhas [data-excluir="PNao"]'); pg.wait_for_timeout(60)
        check(f'{P} Excluir abre confirmação na própria folha', pg.locator('#folhas .fc-perso-conf').count() == 1
              and 'Não dá para desfazer' in pg.inner_text('#folhas .fc-perso-conf'))
        check(f'{P} confirmação mostra o nome e não some a lista toda', pg.locator('#folhas .fc-perso-conf strong').inner_text() == 'Excluir PNao?'
              and len(lista()) == 2)
        clk('#folhas [data-cancelar-excluir]')
        check(f'{P} Cancelar: nada some', lista() == ['PNao', 'POutro', 'PUso'] and len(nomes()) == 3 and pg.locator('#folhas .fc-perso-conf').count() == 0)

        # ── Confirmar em personagem não usado
        ficha_antes = ev("JSON.stringify(currentChar)")
        pg.click('#folhas [data-excluir="PNao"]'); pg.wait_for_timeout(40)
        clk('#folhas [data-confirmar="PNao"]')
        check(f'{P} confirmar: some da lista', lista() == ['POutro', 'PUso'], str(lista()))
        check(f'{P} confirmar: some de d4_chars', 'PNao' not in nomes() and len(nomes()) == 2, str(nomes()))
        check(f'{P} confirmar fora de uso: ficha aberta intacta', ev("currentChar.nome") == 'PUso' and ev("JSON.stringify(currentChar)") == ficha_antes
              and ev("telaAtual") == 'ficha')
        check(f'{P} confirmar fora de uso: folha continua com a lista', pg.locator('#folhas .fc-perso').count() == 2)

        # ── Combate salvo do excluído some
        ev("localStorage.setItem('d4_sessao_turno', JSON.stringify({ nomePersonagem: 'POutro', conds: [] }))")
        pg.click('#folhas [data-excluir="POutro"]'); pg.wait_for_timeout(40); clk('#folhas [data-confirmar="POutro"]')
        check(f'{P} combate salvo do excluído some', ev("localStorage.getItem('d4_sessao_turno')") is None)
        check(f'{P} excluído sem combate: d4_chars só com o em uso', nomes() == ['PUso'], str(nomes()))

        # ── Confirmar no personagem em uso: abre o restante
        novo('PNovo')                                      # agora PNovo está em uso; PUso sobra na lista
        abre_lista()
        pg.click('#folhas [data-excluir="PNovo"]'); pg.wait_for_timeout(40); clk('#folhas [data-confirmar="PNovo"]')
        check(f'{P} em uso excluído: abre o restante', ev("telaAtual") == 'ficha' and ev("currentChar.nome") == 'PUso')
        check(f'{P} em uso excluído: d4_em_uso aponta para o restante', ev("localStorage.getItem('d4_em_uso')") == 'PUso')
        check(f'{P} em uso excluído: folha fechada', pg.locator('#folhas .folha-fundo').count() == 0)

        # ── Recarregar não traz de volta
        pg.reload(); pg.wait_for_timeout(200)
        check(f'{P} recarregar: excluídos não voltam', nomes() == ['PUso'] and ev("currentChar.nome") == 'PUso')

        # ── Excluir o último: vai para a Criação
        abre_lista()
        pg.click('#folhas [data-excluir="PUso"]'); pg.wait_for_timeout(40); clk('#folhas [data-confirmar="PUso"]')
        check(f'{P} último excluído: tela Criação', ev("telaAtual") == 'criacao' and ev("currentChar") is None)
        check(f'{P} último excluído: d4_chars vazio e sem em uso', nomes() == [] and ev("localStorage.getItem('d4_em_uso')") is None)

        # ── Abrir e Criar novo seguem funcionando
        pg.reload(); pg.wait_for_timeout(200)
        novo('PFinal'); novo('PAbre')
        abre_lista()
        check(f'{P} Criar novo segue na lista', pg.locator('#folhas [data-novo]').count() == 1)
        clk('#folhas [data-abrir="PFinal"]')
        check(f'{P} Abrir segue funcionando', ev("currentChar.nome") == 'PFinal' and ev("telaAtual") == 'ficha')
        check(f'{P} sem erros de console', not erros, '; '.join(erros)[:300])
        pg.close()
    b.close()

print(f'\n{falhas} falha(s)')
sys.exit(1 if falhas else 0)
