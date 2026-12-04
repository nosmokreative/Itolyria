# Design v2 — "Obsidiana e Latão" (proposta)

Referência: HUD de MMORPG + painéis do BG3. Mesma lógica, mesmo DOM, mesmos IDs/data-*: só muda a pele (CSS) e as fontes. A ficha atual (fase11) não foi tocada.

## Conceito
Grimório de viagem em obsidiana: fundo azul-negro, filetes de latão, números grandes em Cinzel como valores de HUD. Informação máxima no topo (faixa vital fixa), ornamento mínimo (só cantos chanfrados e filete dourado).

## Paleta
- Noite (padrão visual): fundo #0C0F14, painel #151A22, tinta #E9E4D8, suave #98A2AF, linha #2A3240, latão #D2A24C (ação), vida rubi #B23A3A, vontade turquesa #4DB6A8.
- Dia ("velino frio"): fundo #E8E5DD, painel #F8F6F1, tinta #1B1F27, latão #8A5A12.
- Caminhos: matizes antigos, mais claros no escuro para contraste AA.

## Tipografia
Cinzel (títulos e números de HUD), Barlow Semi Condensed (UI; compacta, boa para tabelas e muita informação), Crimson Pro itálico (narrativa).

## Layout
- 390 px: topo fixo com avatar, nome e faixa vital (Vida / Ataque / Vontade / Defesa) em placas chanfradas; corpo em cartões de coluna única; navegação inferior como "hotbar" com filete latão e brilho no item ativo; botão de combate flutuante em latão.
- 1440 px: duas colunas (ficha 460 px à esquerda, abas Habilidades/Itens/Notas à direita), topo largo, grades de perícias em 2 colunas.

## Componentes
Placas vitais (corte chanfrado, número Cinzel 28 px); atributos como barra de 5 células; perícias em linhas compactas com botão de rolar latão; folhas/modais com borda latão; botões: cheio (latão), contorno (linha forte), fantasma. Alvo de toque ≥ 44 px, foco azul visível, sem rolagem horizontal.

## Arquivos
`src/` = cópia de fase11_src + `estilo-v2.css` (camada de tema, concatenada após estilo.css); saída `ficha_d4_v2.html`.
