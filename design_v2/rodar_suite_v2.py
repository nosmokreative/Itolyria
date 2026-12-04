#!/usr/bin/env python3
"""Equivalente a 05 - Ficha D4/fase11_src/testes/suite.sh, sem bash. Stdlib apenas.

Uso: python "08 - Agentes/rodar_suite.py" [eN ...]   (padrão: lista completa, mesma ordem)
Cada teste tem limite de 170 s. Exit = número de testes com falha.
"""
import subprocess
import sys
from pathlib import Path

VAULT = Path(__file__).resolve().parents[2]
HERE = VAULT / "05 - Ficha D4" / "design_v2" / "src" / "testes"
VALID = VAULT / "04 - Livro Basico" / "validar_ficha.py"
COMP = VAULT / "04 - Livro Basico" / "_Compendio_Mecanico.md"
F10 = VAULT / "99 - Arquivo" / "Ficha - fases antigas (etapa2 a fase10)" / "ficha_d4_fase10_compendio.html"
LISTA = "e0 e1 e2 e3 e4 e5 e6 e11 e13 e14 e15 e18 e19 e20 e21 e22".split()


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    lista = sys.argv[1:] or LISTA
    falhas_tot = 0
    for e in lista:
        args = [str(F10), str(VALID), str(COMP)] if e == "e0" else [str(VALID), str(COMP)]
        try:
            p = subprocess.run([sys.executable, f"teste_{e}.py", *args], cwd=HERE, capture_output=True,
                               timeout=170, encoding="utf-8", errors="replace",
                               env={**__import__("os").environ, "PYTHONIOENCODING": "utf-8"})
            saida, rc = (p.stdout or "") + (p.stderr or ""), p.returncode
        except subprocess.TimeoutExpired as t:
            saida = (t.stdout or b"").decode("utf-8", "replace") if isinstance(t.stdout, bytes) else (t.stdout or "")
            rc = 124  # mesmo código do `timeout` do GNU
        linhas = saida.rstrip("\n").split("\n")
        n = sum(1 for l in linhas if l.startswith("FALHA"))
        print(f"{e:<6} rc={rc} falhas={n} | {linhas[-1] if linhas else ''}")
        if rc != 0 or n != 0:
            falhas_tot += 1
    print(f"--- testes com falha: {falhas_tot}")
    print(f"{len(lista)} testes, {falhas_tot} falhas")
    sys.exit(falhas_tot)


if __name__ == "__main__":
    main()
