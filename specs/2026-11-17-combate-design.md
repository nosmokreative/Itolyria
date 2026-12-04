---
tipo: design
plano: P2
passos: 27, 28, 29
aprovado: 2026-11-17 (autor)
---

# Combate redesenhado (P2 passos 27–29) — design curto

## Intenção
Tela de combate estilo MMORPG + BG3: máximo de informação sem poluir (anotação do autor, 13/11).

## Objetivos
- 27: barra de iniciativa no topo, anotação do jogador, editável.
- 28: centro na ordem Perfil → Ações → Habilidades por caminho → Mochila.
- 29: regra N2 (P1): livre pode ocupar a ação principal; principal não ocupa a livre.

## Não-objetivos
- Estilo visual fino e fontes (passo 31). Defesa por nível (passo 30). Nomes/efeitos novos (passo 13).
- Não mexer em `dados.js` nem em regra.

## Abordagens
- **Escolhida:** refatorar `renderCombate` em `ui-combate.js`, reaproveitando o modal do dado (E18) e os SVGs dos caminhos (E21).
- Descartada: módulo novo (duplicaria estado do turno, desfazer e registro).
- Popup: **A** (autor) — o popup é onde se confirma (botão Usar dentro dele); lista só com nomes.

## Design
- **Iniciativa:** chips com nomes livres; o personagem entra por padrão; adicionar, renomear, remover, reordenar (arrastar ou ↑↓). Marcador ▸ avança ao encerrar o turno *(minha escolha)*. "Rolar 1d8" junto da barra. Salvo no personagem (`ch.iniciativa`).
- **Perfil:** raça · classe · nível; itens equipados e consumíveis em uma linha.
- **Ações:** Movimento = checkbox usado/não usado. Ação e Livre = botões; clicar destaca as habilidades que cabem naquele espaço e esmaece as outras. Ataque simples = item sem caminho, no topo *(minha escolha)*.
- **Habilidades por caminho:** blocos com o símbolo do caminho; cada linha = nome (nome do jogador, E21) + Ação/Livre + recarga. Clique → popup central: símbolo, nome colorido, descrição, quadros de efeito/dano, botão Usar.
- **N2:** habilidade Livre usa o espaço Livre; se já usado, gasta a Ação; o popup avisa ("vai gastar sua Ação"). Habilidade de Ação nunca usa a Livre.
- **Mochila:** só consumíveis; Usar = Ação (vault, Inventário §88), desconta 1.
- Lateral (Vida/Defesa, Em você, Registro) fica como está.

## Testes
`teste_e22.py` curto: N2, iniciativa salva e reordenada, poção gasta a Ação. Suíte inteira com 0 falhas.

## Fica para o construtor
Classes CSS, markup exato do popup, comportamento no celular (390 px: ordem vertical, iniciativa rolável na horizontal).
