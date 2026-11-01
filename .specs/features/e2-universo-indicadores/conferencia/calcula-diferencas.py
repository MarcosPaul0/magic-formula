#!/usr/bin/env python3
"""Calcula a diferença do valor de mercado contra o que o usuário preencheu da B3 (CHK-05).

  python3 -I .specs/features/e2-universo-indicadores/conferencia/calcula-diferencas.py

Sem argumento, usa o relatório desta feature; um caminho no argumento troca o relatório.

Aprova com todas as linhas preenchidas e diferença < 1% em cada uma (RNF-PRE-04).
Saída: 0 aprovado; 1 reprovado; 2 ainda falta preencher.
"""
import re
import sys
from decimal import Decimal, InvalidOperation
from pathlib import Path

RELATORIO = Path(__file__).resolve().parent.parent / 'conferencia-10-empresas.md'
LIMITE_PERCENTUAL = Decimal(1)
LINHA = re.compile(r'^\| (\S+) \| ([\d.,]+) \|(.*?)\|(.*?)\| (\d{4}-\d{2}-\d{2}) \|$')
SECAO_B3 = '## Valor de mercado publicado pela B3'
STATUS = re.compile(r'^\*\*Status: .*\*\*$', re.M)
RESULTADO = re.compile(r'^\*\*Resultado:\*\* .*$', re.M)


def numero(texto):
    """Aceita 1.234.567,89 (pt-BR) e 1234567.89."""
    limpo = texto.strip().replace('R$', '').replace(' ', '')
    if ',' in limpo:
        limpo = limpo.replace('.', '').replace(',', '.')
    try:
        return Decimal(limpo)
    except InvalidOperation as erro:
        raise SystemExit(f'Valor inválido na tabela: "{texto.strip()}". Use reais, como 1.234,56.') from erro


def processa(texto):
    inicio = texto.index(SECAO_B3)
    antes, secao = texto[:inicio], texto[inicio:]
    faltando, reprovados, total = [], [], 0
    saida = []
    for linha in secao.split('\n'):
        achado = LINHA.match(linha)
        if not achado:
            saida.append(linha)
            continue
        ticker, sistema, b3, _, data = achado.groups()
        total += 1
        if not b3.strip():
            faltando.append(ticker)
            saida.append(f'| {ticker} | {sistema} |  |  | {data} |')
            continue
        publicado = numero(b3)
        if publicado <= 0:
            raise SystemExit(f'{ticker}: o valor publicado precisa ser positivo.')
        percentual = abs(numero(sistema) - publicado) / publicado * 100
        if percentual >= LIMITE_PERCENTUAL:
            reprovados.append(ticker)
        saida.append(f'| {ticker} | {sistema} | {b3.strip()} | {percentual:.2f}% | {data} |')
    return antes, '\n'.join(saida), faltando, reprovados, total


def main():
    caminho = Path(sys.argv[1]) if len(sys.argv) > 1 else RELATORIO
    antes, secao, faltando, reprovados, total = processa(caminho.read_text(encoding='utf8'))
    if faltando:
        resultado, status, codigo = (
            f'aguardando o preenchimento de {", ".join(faltando)}.',
            'Aguardando o preenchimento do usuário',
            2,
        )
    elif reprovados:
        resultado, status, codigo = (
            f'REPROVADO, diferença de 1% ou mais em {", ".join(reprovados)}.',
            'Reprovada no valor de mercado',
            1,
        )
    else:
        resultado, status, codigo = (
            f'APROVADO, {total} empresas com diferença menor que 1%.',
            'Valor de mercado aprovado; confira os documentos no ENET',
            0,
        )
    secao = RESULTADO.sub(f'**Resultado:** {resultado}', secao, count=1)
    caminho.write_text(STATUS.sub(f'**Status: {status}**', antes, count=1) + secao, encoding='utf8')
    print(resultado)
    return codigo


if __name__ == '__main__':
    sys.exit(main())
