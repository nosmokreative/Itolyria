# Itolyria — Ficha D4

Ficha de personagem do RPG **Itolyria** (Sistema D4 / Mahou), em um único arquivo HTML.
Criação, ficha e combate. Roda offline no navegador; salva no `localStorage`.

**Versão:** V2.01 (03/12/2026) · versão anterior preservada na tag `v1-fase11`.

**Base:** design v4, etapa E23 + D92 · Compêndio seguido: **v1.19** (D63–D92) · suíte com 16 testes, 0 falhas (18/11/2026).

| Criação | Ficha | Combate | Dado |
|---|---|---|---|
| ![](docs/img/criacao.png) | ![](docs/img/ficha.png) | ![](docs/img/combate.png) | ![](docs/img/dado.png) |

### Mobile

| Criação | Ficha | Combate | Dado |
|---|---|---|---|
| ![](docs/img/criacao_mobile.png) | ![](docs/img/ficha_mobile.png) | ![](docs/img/combate_mobile.png) | ![](docs/img/dado_mobile.png) |

## Usar

Abrir no navegador. Sem instalação.

- `ficha_d4_v4.html` — ficha atual (design v4)
- `ficha_d4_fase11.html` — base fase 11
- `ficha_imprimivel/ficha_imprimivel.html` — versão para impressão

## V2.01 — novidades

- Design v4 adotado como ficha atual (`ficha_d4_v4.html`), sucedendo v2/v3
- Ficha imprimível (`ficha_imprimivel/`)
- Specs de combate (17/11/2026)
- Reorganização: design_v2/, design_v3/, design_v4/, specs/, Design da Ficha/

Histórico completo em [CHANGELOG.md](CHANGELOG.md).

## Visão geral de pastas

```
ficha_d4_v4.html          ficha atual (gerada de design_v4/src)
design_v2/ design_v3/     propostas de design anteriores (src, suíte)
design_v4/                design atual: src, logs, simulação
ficha_imprimivel/         molde + montador da ficha para impressão
specs/                    specs do combate (17/11/2026)
Design da Ficha/          notas de estilo e layout
plano_ficha_itolyria.md   plano geral da ficha
```

## Estrutura

```
ficha_d4_fase11.html      arquivo final (gerado, não editar)
fase11_src/
  shell.html              esqueleto HTML com placeholders
  estilo.css              tokens dia/noite e componentes
  dados.js                RACAS, CLASSES, MAHOU (200 habilidades), BUFFS, DEBUFFS…
  calculo.js              estado global e cálculos herdados da fase 10
  app.js                  personagem, salvamento, navegação, layout, tema
  ui-dado.js              popup central de dado (E18)
  ui-criacao.js           criação em 4 etapas, interlúdios, crônica
  ui-ficha.js             ficha: atributos, perícias, habilidades, itens, notas
  ui-combate.js           combate: rodadas, ações, condições, queda, registro
  montar_ficha.py         build: junta módulos → HTML único
  extrair_fase10.py       extrai dados.js/calculo.js da fase 10 (histórico)
  PROGRESSO.md            ledger E0–E18: rulings e resultados
  testes/                 teste_e*.py (Playwright, 390–1920 px)
docs/
  ARQUITETURA.md          módulos, build, estado, telas
  DADOS.md                estruturas de dados
  REGRAS.md               regras implementadas (Compêndio v1.15)
  TESTES.md               suíte e como rodar
  ROADMAP.md              pendências e próximos passos
  design/                 estilo visual e layout
  historico/              plano de migração para o Mahou
```

## Build

```bash
python fase11_src/montar_ficha.py            # gera ficha_d4_fase11.html
python fase11_src/montar_ficha.py saida.html # saída alternativa
```

Regra: editar só os módulos de `fase11_src/`; o HTML final é sempre gerado.

## Documentação

- [Changelog](CHANGELOG.md)
- [Arquitetura](docs/ARQUITETURA.md)
- [Dados](docs/DADOS.md)
- [Regras implementadas](docs/REGRAS.md)
- [Testes](docs/TESTES.md)
- [Roadmap](docs/ROADMAP.md)
- [Ledger de progresso](fase11_src/PROGRESSO.md)
