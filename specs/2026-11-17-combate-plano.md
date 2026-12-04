# Combate redesenhado (E22) — plano de implementação

> **Para agentes:** usar superpowers:subagent-driven-development ou superpowers:executing-plans, tarefa por tarefa. Passos em checkbox.

**Goal:** P2 passos 27–29 — iniciativa editável no topo, centro Perfil → Ações → Habilidades por caminho (popup que confirma) → Mochila, regra N2.

**Architecture:** refatorar `renderCombate`/`executarCombate` em `ui-combate.js`; popup = nova folha em `renderFolhasCombate` (`combateUi.hab`); símbolos via `<use href="#cam-<caminho>">` (já embutidos por `montar_ficha.py`). Nada em `dados.js`.

**Tech Stack:** JS puro, `montar_ficha.py` gera `../ficha_d4_fase11.html`; testes Python + Playwright (`testes\teste_eNN.py`, padrão de `teste_e21.py`).

**Spec:** `05 - Ficha D4\specs\2026-11-17-combate-design.md`

## Global Constraints
- Sem regra nova; não tocar `dados.js`, Compêndio, livro.
- N2: Livre pode gastar a Ação; Ação nunca gasta a Livre. Usar poção = Ação.
- Textos da tela em PT-BR; nome exibido da habilidade = `nomeHab(h, currentChar)`.
- 390 e 1440 px sem rolagem horizontal; sem erro de console.
- Vault sem git: sem commits; validação = suíte `python "08 - Agentes\rodar_suite.py"` com 0 falhas.

## Review Focus
1. Livre bloqueada (Exausto) com Ação livre → habilidade Livre usa a Ação (N2 vale também para bloqueio).
2. Save antigo de `turnoState` sem `vez`/`foco` → tela abre sem erro (defaults).
3. Ataque Extra devolve a Ação (`ts.slots.acao = false`) → N2 continua correto depois.
4. Mochila sem consumível → seção mostra "Nada na mochila." e nenhum botão Usar.
5. Iniciativa: nome vazio não entra; remover o próprio personagem não é permitido (marcador sempre tem dono).

---

### Task 1: N2 e Mochila (lógica)

**Files:** Modify `ui-combate.js` (`executarCombate` ~375, novas funções perto de `bloqueios` ~290). Test: `testes\teste_e22.py` (criar; seções N2/Mochila).

**Interfaces — Produces:**
- `slotDe(op) -> 'livre' | 'acao' | null` — usa `turnoState.slots` e `bloqueios()`. `op.slot==='acao'` → `'acao'` se livre e não bloqueada, senão `null`. `op.slot==='livre'` → `'livre'` se disponível; senão `'acao'` se disponível; senão `null`.
- `executarCombate()` passa a marcar `ts.slots[slotDe(op)] = true` e loga "(usou a Ação)" quando Livre gastou a Ação.
- `consumiveisCombate() -> [{ i, nome }]` (índices de `inventario` com `EQUIPAMENTOS[k].consumivel`).
- `usarConsumivelCombate(i)` — exige `slotDe({slot:'acao'})==='acao'`; `guardarEstado()`; cura 1d4 + VIG limitado a `hpMaxCombate()`; `inventario[i] = null`; `ts.slots.acao = true`; `dadoPop` igual a `usarConsumivelFicha`; `logCombate`; `salvarCombate()`.

- [ ] **Step 1: testes que falham** em `teste_e22.py` (montar personagem como `teste_e21.py`, entrar em combate via `irPara('combate')`):
  - `slotDe({slot:'livre'})==='livre'`; depois de `turnoState.slots.livre=true` → `'acao'`; depois de `slots.acao=true` também → `null`.
  - `slotDe({slot:'acao'})` com `slots.acao=true` e `livre=false` → `null`.
  - Review 1: com condição `exausto` ativa e Ação livre → `slotDe({slot:'livre'})==='acao'`.
  - Review 3: `slots.acao=true`, depois `slots.acao=false` (Ataque Extra) → `slotDe({slot:'livre'})` volta a depender só da Livre.
  - Poção: `adicionarItem('pocao_cura')`, `currentHp=1`, `usarConsumivelCombate(i)` → `turnoState.slots.acao===true`, `inventario[i]===null`, `currentHp>1`; segunda chamada com outra poção → não cura (Ação usada).
- [ ] **Step 2:** `python testes\teste_e22.py` → FALHA (`slotDe` não existe).
- [ ] **Step 3:** implementar as funções acima.
- [ ] **Step 4:** teste passa; `rodar_suite.py` 0 falhas (testes antigos de combate seguem).

### Task 2: Iniciativa editável

**Files:** Modify `ui-combate.js` (`novaSessao`, `encerrarTurnoCombate`, `cliqueCombate`). Test: `teste_e22.py` (seção Iniciativa).

**Interfaces — Produces:**
- `listaIni() -> [{ nome, voce? }]` — `currentChar.iniciativa`, criada como `[{ nome: currentChar.nome, voce: true }]` se faltar.
- `addIni(nome)` (ignora vazio/espaços), `renIni(i, nome)`, `remIni(i)` (não remove `voce`), `moverIni(i, d)` (d = −1/+1, limita nas pontas). Todas chamam `salvarPersonagem()`.
- `turnoState.vez` (índice, default 0 se ausente — Review 2); `encerrarTurnoCombate` faz `vez = (vez + 1) % listaIni().length`.
- Ações de clique: `iniAdd`, `iniRen`, `iniRem`, `iniSobe`, `iniDesce` (valor `data-v` = índice; nome lido de `#cb-ini-nome`).

- [ ] **Step 1: testes que falham:** lista nova = 1 item `voce`; `addIni('Lobo')`, `addIni('  ')` → 2 itens; `moverIni(1,-1)` → Lobo primeiro; `remIni` do `voce` não remove; recarregar a página → ordem mantida; `encerrarTurnoCombate()` → `turnoState.vez===1`; `delete turnoState.vez; renderCombate()` sem erro.
- [ ] **Step 2:** roda → FALHA.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** passa.

### Task 3: Tela nova (render + popup)

**Files:** Modify `ui-combate.js` (`renderCombate` 666–763, `renderFolhasCombate`, `cliqueCombate`, `fecharFolhasCombate`), `estilo.css` (bloco `.cb-*` novo), `shell.html` só se precisar de contêiner para a barra. Test: `teste_e22.py` (seção Tela, 390 e 1440).

**Interfaces — Consumes:** `slotDe`, `consumiveisCombate`, `usarConsumivelCombate`, `listaIni`, `turnoState.vez`.
**Produces:**
- Topo: `.cb-ini` com chips (`.cb-ini-chip`, `.vez` no da vez), editar via folha simples (`combateUi.ini = true`), botão "Rolar 1d8" (`data-c="iniciativa"`) sempre visível.
- Centro em ordem: `.cb-perfil` (raça · classe · nível; itens equipados) → `.cb-acoes` (checkbox `#cb-mov` → `ts.slots.mov`; botões Ação/Livre `data-c="foco"` alternam `ts.foco`) → `.cb-habs` (ataque simples no topo; blocos por `h.caminho` com `<svg><use href="#cam-ID"/></svg>`; raciais num bloco "Raça"; item = nome + "Ação/Livre" + recarga "volta na rodada R"; `data-c="abrirHab"`; com `ts.foco`, itens cujo `slotDe` não dá aquele espaço recebem `.apagado`) → `.cb-mochila` (`consumiveisCombate()`; `data-c="usarItem"`; vazia: "Nada na mochila.").
- Popup `combateUi.hab = key`: símbolo, nome com `color: var(--<caminho>)`, descrição (`efeitoTxt(efeitoRodadas(h.efeito))` / `sub` do ataque e raciais), quadros "Efeito" e "Dano" (dano só se `op.dano`), aviso "Vai gastar sua Ação." quando `op.slot==='livre' && slotDe(op)==='acao'`, botão "Usar" (`data-c="usarHab"` → `ts.sel = key; executarCombate(); combateUi.hab = null`), desabilitado com motivo se `slotDe(op)===null` ou em recarga.
- Some: lista "O que fazer" e botão Confirmar antigos. Lateral (vida, Em você, aviso, registro) e resultado (`cb-res`, Acertou/Errou) ficam.

- [ ] **Step 1: testes que falham (390 e 1440):** ordem no DOM `.cb-perfil` < `.cb-acoes` < `.cb-habs` < `.cb-mochila`; `.cb-ini-chip` existe; clicar numa habilidade abre `[role=dialog]` com `use[href^="#cam-"]` e botão Usar; Usar numa Livre com Livre gasta → texto "Vai gastar sua Ação" e, depois, `slots.acao===true`; foco Ação apaga ao menos um item Livre quando a Livre está usada; mochila vazia mostra "Nada na mochila." (Review 4); `scrollWidth <= innerWidth`; console sem erro; capturas `e22_390_combate.png`, `e22_1440_combate.png`, `e22_1440_popup.png`.
- [ ] **Step 2:** roda → FALHA.
- [ ] **Step 3:** implementar render, popup e CSS (cores e fontes do estilo atual; nada de estilo novo — passo 31).
- [ ] **Step 4:** `teste_e22.py` passa; ajustar testes antigos que procuram `.cb-opc`/`data-c="exec"` (E4, E6, E13–E15) para o fluxo novo **sem trocar o que conferem**; `rodar_suite.py` 0 falhas.

### Task 4: Registro

**Files:** `PROGRESSO.md` (E22), `01 - Planos\P2 - Ficha.md` (27–29 [x]), `01 - Planos\00 - Mapa.md` (aviso + linha P2), `testes\suite.sh`/`rodar_suite.py` (incluir e22 se listados à mão).

- [ ] **Step 1:** registrar; olhar as capturas; suíte final 0 falhas.
