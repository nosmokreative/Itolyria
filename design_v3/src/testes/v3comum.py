"""v3comum.py — ajustes da suíte para a v3 (P2 design v3, fase 2): conferir comportamento, não aparência.

- Esc antes do clique só com o popup do dado aberto (E18: como o jogador). Sem o dado, o Esc fecharia a
  folha nativa (<dialog>) e o clique seguinte cairia fora dela.
- Texto da tela sem diferenciar maiúsculas: a v3 põe rótulos em caixa alta por CSS (text-transform), e o
  inner_text devolve o texto transformado. A regra conferida é a mesma; só a caixa deixa de contar.
"""

DADO_ABERTO = "!!document.querySelector('#dado-pop:not(.oculto)')"


class CI(str):
    """Texto da tela: `in`, `==`, startswith/endswith e count sem diferenciar maiúsculas."""
    @staticmethod
    def _c(s):
        return s.casefold() if isinstance(s, str) else tuple(x.casefold() for x in s)

    def __contains__(self, s): return str.__contains__(self.casefold(), s.casefold())
    def __eq__(self, o): return isinstance(o, str) and self.casefold() == o.casefold()
    def __ne__(self, o): return not self.__eq__(o)
    def __hash__(self): return hash(self.casefold())
    def startswith(self, p, *a): return self.casefold().startswith(CI._c(p), *a)
    def endswith(self, p, *a): return self.casefold().endswith(CI._c(p), *a)
    def count(self, s, *a): return self.casefold().count(s.casefold(), *a)


def preparar(pg, esc=True):
    """Instala na página: Esc só com o dado aberto (se esc) e inner_text sem caixa."""
    if esc:
        clique = pg.click
        def click(*a, **k):
            if pg.evaluate(DADO_ABERTO):
                pg.keyboard.press('Escape')
            return clique(*a, **k)
        pg.click = click
    texto = pg.inner_text
    pg.inner_text = lambda *a, **k: CI(texto(*a, **k))
    return pg
