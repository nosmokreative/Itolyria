# Conferências alteradas na v4 (D91)

Formato: antes → depois → motivo. Nenhuma conferência de regra ou cálculo mudou.
Todos os testes apontam para `ficha_d4_v4.html` (caminho de saída; não é conferência).

## (b) Pontos de uso aprovados

| Teste | Antes | Depois | Motivo |
|---|---|---|---|
| e0, e2, e3, e4, e5, e20 | clicar `#btn-personagens` | clicar `#btn-mais` e depois `#btn-personagens` | Personagens passa para o ⋯ |
| e11, e18 | clicar `[data-f=nivel]` | `#btn-mais` e depois `[data-f=nivel]` | Subir de nível sai da página e fica só no ⋯ |
| e11 | seção "Nível 1 de 5" com botão na página | menu ⋯ mostra "Subir de nível 1 → 2" | idem |
| e11 | botão desabilitado em combate / ativo fora / sumido no nível 5 | mesmas conferências, com o ⋯ aberto; no nível 5 o item fica desabilitado com "Nível máximo" | idem |
| e11, e5 | `#ficha-linha` lido na aba aberta após subir de nível | lê `linhaPersonagem(currentChar)` | após subir de nível a ficha abre em Habilidades; o Perfil só existe na aba Ficha |
| e2, e18 | clicar `[data-f=attrs]` para abrir/recolher atributos | sem clique; atributos sempre abertos (5 `.fc-attr`) | Vitais e atributos ficam sempre abertos, depois do Perfil |
| e4 | 3 abas à direita; 4 botões no menu inferior | 4 (com Combate); 5 | Combate vira item do menu |
| e4 | ordem no celular: vital, perfil, ações, habilidades, mochila | perfil, vital, ações, habilidades, mochila | Perfil compacto acima da Vida |
| e4 | `.fc-pers` (1º) com 3 colunas | último `.fc-pers` (as perícias fortes têm grade própria) | Perícias de maior valor em destaque |
| e21 | um bloco `.fc-bloco` por caminho, com SVG no topo | um cartão `.fc-hab` por habilidade escolhida, com SVG antes do nome | Cartão de habilidade com o SVG antes do nome |

## (a) Cor ou fonte
Nenhuma conferência de texto mudou por cor/fonte. Os rótulos `.fc-v-r` e `.cb-rot` ficaram sem `text-transform: uppercase`
para o texto lido pelos testes ("Vida", "Defesa") continuar igual.

## Rodada de correção (log em design_v4/logs)

| Teste | Antes | Depois | Motivo |
|---|---|---|---|
| e0 | 20 tokens hex da fase 11 no CSS | os 20 tokens equivalentes da v4 (mesma ordem: fundo, papel, tinta, suave, linha, ação, rosé, rosé-borda, ouro, vida, vontade, vontade-fundo, 5 caminhos, fundo/papel/tinta da noite) | (a) cor |
| e0 | fundo noite `rgb(30, 26, 22)`, dia `rgb(243, 236, 221)` | noite `rgb(17, 14, 30)`, dia `rgb(248, 246, 253)` | (a) cor |
| e2 | clicava `Todos` na roda com Editar aberto | no celular baixa a gaveta (`.alca`) antes | (b) roda e gaveta: em Editar a gaveta sobe e cobre a roda |
| e5 | abria Personagens direto, de qualquer aba | volta à aba Ficha (celular) antes de abrir o ⋯ | (b) Personagens fica no ⋯ do Perfil |
| todos | — | `pg.set_default_timeout(3000)` após o `goto` | falhar rápido; não muda conferência |

Correções feitas no código (não no teste): títulos das folhas e `Habilidades` do combate sem caixa-alta (o texto lido era "ILWEN MORREU"); item Combate do ficha-nav escondido no layout duplo; Concluir/trocar de aba baixa a gaveta.

## D92 — caminho de vínculo e dados livres (27/11, Compêndio v1.19)

| Teste | Antes | Depois | Motivo |
|---|---|---|---|
| e3 | Ofício: liberar 2 caminhos, 4 pontos, árvore, filtro do pentagrama; personagem criado com `chama,mares` | Ofício sem caminhos nem árvore (basta o ofício); personagem criado com 0 nós e 0 caminhos; novo bloco D92: Despertar → vínculo Chama, marca sugerida/livre, 2º caminho, confirmação, vínculo travado em Editar, troca do outro caminho, chip Vínculo, dados livres d4/d8; aleatório sem caminhos | regra nova (D92) |
| e5 | 2 bases + 2 aprimoramentos na criação | criação sem caminhos; despertar na ficha (1º vínculo + 1 outro) e 2 bases + 2 aprimoramentos em Editar | regra nova (D92) |
| e19 | `liberar` chama/mares + base na tela 4 | só o ofício | regra nova (D92) |
