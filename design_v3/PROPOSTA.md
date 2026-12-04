# Design v3 — ficha como app (proposta do orquestrador, 18/11)

Pedido do autor: design bem mais moderno, conceitos atuais de UI/UX, tamanhos de tela no padrão de mercado. O autor delegou as decisões; estilo final segue sujeito à aprovação dele (P2 passo 31).

## Por que não a v2
A v2 é só pele (CSS) sobre o mesmo DOM. A v3 muda estrutura de telas, mantendo regras e dados.

## Fixo (não muda)
- `dados.js`, regras, Compêndio, livro. Lógica de cálculo dos `ui-*.js` (só templates/markup mudam).
- IDs e `data-*` usados pela lógica: manter sempre que possível; se mudar, mudar junto no teste.
- Base: `design_v2/src` (já tem pentagrama recolhível e lápis no Renomear).

## Tamanhos (padrão de mercado)
| Faixa | Aparelhos | Layout |
|---|---|---|
| 360–599 | Android 360/412, iPhone 375/390/393/430 | 1 coluna, barra inferior, ações no alcance do polegar |
| 600–1023 | tablets em pé (768, 820, 834) | 2 colunas de cartões, barra inferior |
| 1024–1439 | tablet deitado, notebook | trilho de navegação lateral + 2 colunas |
| ≥1440 | desktop | trilho + 3 colunas (ficha · conteúdo · detalhe), largura máx. ~1360 |
Capturas de validação: 360, 390, 430, 768, 1024, 1440.

## Conceitos de UI/UX
- Mobile-first; container queries nos cartões; unidades `dvh` e `env(safe-area-inset-*)`.
- Barra superior compacta com fichas de Vida/Ataque/Vontade/Defesa; encolhe ao rolar.
- Navegação: barra inferior (≤1023) → trilho lateral (≥1024).
- Detalhes, edição e resultado de rolagem em **painel inferior (bottom sheet)** no celular e painel lateral no desktop, com `<dialog>` nativo; fecha por arrastar/Esc/fundo.
- Rolagem: resultado em aviso curto (snackbar) com o d4 em destaque; animação curta, desligada com `prefers-reduced-motion`.
- "Entrar em combate": botão estendido que **não cobre conteúdo** (espaço reservado no fim da lista).
- Divulgação progressiva: cartões recolhíveis (como o pentagrama), primeira tela só com o essencial.
- Tokens: espaçamento 4/8, escala tipográfica fluida (`clamp`), raio 12–16, elevação por tom de superfície (sem sombras pesadas), escuro padrão + claro, contraste AA.
- Toque ≥ 48 px (≥ 44 no mínimo), foco visível, rótulos ARIA, ícones com `aria-label`.
- Tipografia: fonte de UI limpa (Inter ou system-ui) para texto e números; Cinzel só como acento em títulos. Paleta da v2 como ponto de partida, ajustada para AA.

## Testes
A suíte compara textos/cores/larguras exatas; na v3 passa a conferir comportamento: seletores por papel/`aria-label`, texto sem diferenciar maiúsculas, sem cores fixas, sem rolagem horizontal em todas as larguras acima.

## Fases
1. designer-ux: montar `design_v3/src` e `ficha_d4_v3.html`, capturas nas 6 larguras.
2. implementador: adaptar a suíte da v3 a comportamento; meta 16 testes, 0 falhas.
3. Autor aprova pelas capturas; só então substitui a fase11.

## Estado (18/11, fase 1 concluída — designer-ux)
- Feito: `estilo-v3.css` reescrito (tokens 4/8, `clamp`, raio 12–16, superfícies por tom, escuro padrão + claro AA, Inter na UI e números, Cinzel só em títulos); 4 faixas (<600 · 600–1023 com 2 colunas · ≥1024 trilho lateral · ≥1440 trilho + ficha + conteúdo em 2 colunas, máx. 1360); barra inferior com ícones → trilho ≥1024; folhas em `<dialog>` (painel inferior com alça e arrasto; painel lateral ≥1024; Esc/fundo fecham; Esc com o dado aberto fecha só o dado); rolagem em snackbar com o d4 em destaque; "Entrar em combate" com espaço reservado no fim; topo compacto (nome sai, fichas vitais ficam); toque ≥ 48 px; foco 3 px; `prefers-reduced-motion`.
- Markup: `ui-ficha.js` Perícias virou cartão recolhível (`<details>`, aberto por padrão, estado em `fichaUi.pericias`); `app.js` só o ajuste do Esc. IDs e `data-*` mantidos.
- Capturas: `design_v3/capturas/<n>_<tela>_<largura>.png` (ficha, rolagem, folha, habilidades, combate, criação × 360/390/430/768/1024/1440); 0 rolagem horizontal, 0 erro de JS, nenhum alvo < 44 px fora das perícias.
- Suíte de base: 16 testes, 12 falhas. Causa principal: o `clk` dos testes aperta Esc antes de cada clique, e o Esc agora fecha a folha nativa; o resto é texto/caixa (fichas vitais em caixa alta).
- Falta: fase 2 (adaptar a suíte a comportamento); conferir fontes reais no navegador do autor; paleta/fontes seguem provisórias (P2 passo 31). Combate não ganhou trilho (a ficha ao lado mantém as abas no topo).
- 18/11 (designer-ux): toque das perícias corrigido só em `estilo-v3.css` — `.fc-per-b` 40 → 48 px (`--toque`), linha `.fc-per` 52 → 56 px; em `pointer: coarse` a linha inteira rola (`::after` do botão); no mouse só o botão (preserva o `title` do nome). Suíte v3: 16 testes, 0 falhas. Capturas `capturas/toque_pericias_390.png` e `_1440.png` conferidas. Pendente menor (já existia): em 390 "Sobrevivência" quebra com hífen.
- 18/11 (implementador, fase 2; registrado pelo orquestrador): testes da v3 adaptados a comportamento — e2 (D89 no teste de atributo, igual à fase11), e14/e15 (pentagrama aberto antes de ler recarga/Contra-Posição), e22 (folha por `get_by_role("dialog")`), e5 (movimento reduzido para caber nos 170 s), `clk` sem o Esc que fechava a folha. Sobrou só o bug real de toque (corrigido acima). **Fase 2 concluída: 16 testes, 0 falhas.** Próximo: fase 3 — autor aprova pelas capturas; só então a v3 substitui a fase11.
- v2 fica congelada como referência.

## Fora do escopo
Regra nova, mudança de dados, Painel, P5.
