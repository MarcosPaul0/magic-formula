#!/usr/bin/env python3
"""Confere DOC-01 e DOC-02 nos documentos, item por item. Rode da raiz do repositório.

  python3 -I .specs/features/e2-universo-indicadores/conferencia/confere-documentos.py doc-01
  python3 -I .specs/features/e2-universo-indicadores/conferencia/confere-documentos.py doc-02

Saída: 0 tudo presente; 1 falta algum item, listado na saída.
"""
import re
import sys
from pathlib import Path

DOC_03 = Path('docs/requisitos/03-especificacao-dos-calculos.md')
DOC_07 = Path('docs/requisitos/07-rastreabilidade.md')
MARCA = '[Adaptação B3]'
# Seção do doc 03 → termo que identifica a regra e a decisão que a originou (DOC-01).
REGRAS = [
    ('### 2.3', 'quantidade_acoes_inferida', 'AD-005'),
    ('## 0.', 'versao_vigente_sem_linhas', 'AD-006'),
    ('### 1.1', 'Os tickers de U2 são corrigidos', 'AD-007'),
    ('## 0.', 'Só demonstrações e cotações são', 'AD-011'),
]
ITENS = (
    [f'RF-UNI-0{n}' for n in range(1, 6)]
    + [f'RF-IND-0{n}' for n in range(1, 5)]
    + ['RF-CFG-01', 'RNF-PRE-01', 'RNF-PRE-03', 'RNF-PRE-04', 'RNF-QUA-01', 'RNF-QUA-02']
)
STATUS = {'Implementado', 'Pendente', 'Parcial'}


def secao(texto, titulo):
    """Da linha do título até o próximo título de nível igual ou superior."""
    nivel = titulo.split(' ')[0]
    linhas = texto.split('\n')
    inicio = next((i for i, l in enumerate(linhas) if l.startswith(titulo)), None)
    if inicio is None:
        return ''
    fim = next(
        (
            i
            for i in range(inicio + 1, len(linhas))
            if re.match(rf'#{{1,{len(nivel)}}} ', linhas[i])
        ),
        len(linhas),
    )
    return '\n'.join(linhas[inicio:fim])


def marcada(linhas, indice):
    """A marca vale na própria linha ou no título da lista de notas em que a linha está."""
    if MARCA in linhas[indice]:
        return True
    acima = indice - 1
    while acima >= 0 and (linhas[acima].startswith('- ') or not linhas[acima].strip()):
        acima -= 1
    return acima >= 0 and MARCA in linhas[acima]


def faltas_doc_01():
    texto = DOC_03.read_text(encoding='utf8')
    faltas = []
    for titulo, termo, decisao in REGRAS:
        linhas = secao(texto, titulo).split('\n')
        indice = next((i for i, linha in enumerate(linhas) if termo in linha), None)
        if indice is None:
            faltas.append(f'{decisao}: "{termo}" fora da seção {titulo}')
            continue
        if decisao not in linhas[indice]:
            faltas.append(f'{decisao}: decisão não citada na regra da seção {titulo}')
        if not marcada(linhas, indice):
            faltas.append(f'{decisao}: regra da seção {titulo} sem a marca {MARCA}')
    return faltas


def status_de(texto, item):
    """Última célula da linha da tabela cujo primeiro campo é o item."""
    for linha in texto.split('\n'):
        celulas = [c.strip() for c in linha.strip().strip('|').split('|')]
        if linha.startswith('|') and celulas[0] == item:
            if item.startswith('RNF') and len(celulas) > 1 and celulas[1] in STATUS:
                return celulas[1]
            if celulas[-1] in STATUS:
                return celulas[-1]
    return None


def faltas_doc_02():
    texto = DOC_07.read_text(encoding='utf8')
    return [f'{item}: sem status na tabela' for item in ITENS if status_de(texto, item) is None]


def main():
    faltas = {'doc-01': faltas_doc_01, 'doc-02': faltas_doc_02}[sys.argv[1]]()
    for falta in faltas:
        print(falta)
    print(f'{sys.argv[1]}: {len(faltas)} faltas')
    return 1 if faltas else 0


if __name__ == '__main__':
    sys.exit(main())
