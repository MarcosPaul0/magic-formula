"""Confere que os requisitos da E4a estão implementados em 07-rastreabilidade.md.

Sai com 0 só quando cada requisito tem uma linha na tabela e o Status dela é
"Implementado" ou "Verificado". Usa só a biblioteca padrão.
"""

import sys
from pathlib import Path

REQUIREMENTS = (
    "RF-CAR-01",
    "RF-CAR-02",
    "RF-CAR-03",
    "RF-CAR-04",
    "RF-CAR-07",
    "RF-EDU-02",
    "RF-CFG-02",
    "RF-EXP-02",
)
DONE_STATUSES = {"Implementado", "Verificado"}
MATRIX = Path(__file__).resolve().parents[4] / "docs" / "requisitos" / "07-rastreabilidade.md"


def statuses(text: str) -> dict[str, str]:
    """Requisito -> Status (última coluna) de cada linha de tabela que começa por um ID."""
    found: dict[str, str] = {}
    for line in text.splitlines():
        cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
        if len(cells) >= 2 and cells[0] in REQUIREMENTS:
            found[cells[0]] = cells[-1]
    return found


def main() -> int:
    found = statuses(MATRIX.read_text(encoding="utf-8"))
    problems = [
        f"{requirement}: {found.get(requirement, 'sem linha na tabela')}"
        for requirement in REQUIREMENTS
        if found.get(requirement) not in DONE_STATUSES
    ]
    if problems:
        print("Requisitos da E4a ainda não implementados em 07-rastreabilidade.md:")
        print("\n".join(f"- {problem}" for problem in problems))
        return 1
    print(f"OK: {len(REQUIREMENTS)} requisitos da E4a implementados.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
