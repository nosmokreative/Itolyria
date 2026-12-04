#!/usr/bin/env bash
# suite.sh — roda os testes da fase 11. Uso: bash suite.sh [eN ...]
# Padrão: lista completa. Cada teste tem limite de 170 s.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="$(cd "$HERE/../../.." && pwd)"   # raiz do vault: Obsidian/
VALID="$WORK/04 - Livro Basico/validar_ficha.py"
COMP="$WORK/04 - Livro Basico/_Compendio_Mecanico.md"
F10="$WORK/99 - Arquivo/Ficha - fases antigas (etapa2 a fase10)/ficha_d4_fase10_compendio.html"
LISTA=${*:-e0 e1 e2 e3 e4 e5 e6 e11 e13 e14 e15 e18 e19 e20 e21 e22}
falhas_tot=0
for e in $LISTA; do
  if [ "$e" = e0 ]; then args=("$F10" "$VALID" "$COMP"); else args=("$VALID" "$COMP"); fi
  saida=$(cd "$HERE" && timeout 170 python3 "teste_$e.py" "${args[@]}" 2>&1); rc=$?
  n=$(printf '%s\n' "$saida" | grep -c '^FALHA')
  printf '%-6s rc=%s falhas=%s | %s\n' "$e" "$rc" "$n" "$(printf '%s\n' "$saida" | tail -1)"
  [ "$rc" -ne 0 ] || [ "$n" -ne 0 ] && falhas_tot=$((falhas_tot+1))
done
echo "--- testes com falha: $falhas_tot"
exit $falhas_tot
