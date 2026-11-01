#!/usr/bin/env python3
"""Recalcula 10 empresas direto dos arquivos oficiais em data/raw (RNF-PRE-04, CHK-04, AD-008).

Independente do app: só biblioteca padrão, sem importar nada do sistema e sem ler data/app.db.
A saída do sistema entra só para comparar, por um JSON gerado pela prova:

  pnpm --filter api proof:universe --json /tmp/universo.json
  python3 -I .specs/features/e2-universo-indicadores/conferencia/recalcula.py --raiz . --sistema /tmp/universo.json

Fórmulas: doc 03 §2.1 (EBIT LTM), §2.2, §2.3 e §2.4. Só lê data/raw; escreve só o relatório.
"""
import argparse
import csv
import io
import json
import re
import zipfile
from dataclasses import dataclass
from decimal import Decimal
from pathlib import Path

DATA_BASE = '2026-10-30'
JANELA_LIQUIDEZ = 42
EMPRESAS = ['WEGE3', 'PETR4', 'VALE3', 'ABEV3', 'SUZB3', 'RENT3', 'GGBR4', 'RADL3', 'KLBN11', 'EMBJ3']
OBSERVACAO = ['LAVV3']
# Premissa manual: estas informam ações em milhares na composição do capital, e o arquivo não tem
# coluna de escala. A evidência sai no relatório (premissa_de_escala); só a B3 prova o valor.
ACOES_EM_MILHARES = {'ABEV3', 'VALE3', 'EMBJ3'}
MARCADOR = '<!-- preenchimento do usuário: o script preserva o texto abaixo desta linha -->'


def digitos(texto):
    return re.sub(r'\D', '', texto)


def linhas_csv(zip_path, nome):
    with zipfile.ZipFile(zip_path) as arquivo:
        with arquivo.open(nome) as bruto:
            yield from csv.DictReader(io.TextIOWrapper(bruto, encoding='latin1'), delimiter=';')


def cnpj_do_ticker(raiz, ticker):
    """O FCA liga o ticker ao CNPJ. KLBN11 é a linha que o FCA traz para a Klabin."""
    fca = raiz / 'fca_cia_aberta_2026.zip'
    achados = {
        digitos(linha['CNPJ_Companhia'])
        for linha in linhas_csv(fca, 'fca_cia_aberta_valor_mobiliario_2026.csv')
        if linha['Codigo_Negociacao'] == ticker
    }
    if len(achados) != 1:
        raise SystemExit(f'{ticker}: esperava um CNPJ no FCA, achei {sorted(achados)}')
    return achados.pop()


@dataclass(frozen=True)
class Documento:
    tipo: str
    zip_path: Path
    ano: str
    dt_refer: str
    versao: int
    dt_receb: str
    link: str


def documentos(raiz, cnpj):
    fontes = [
        ('ITR', raiz / 'itr_cia_aberta_2026.zip', 'itr', '2026'),
        ('DFP', raiz / 'dfp_cia_aberta_2025.zip', 'dfp', '2025'),
    ]
    achados = []
    for tipo, zip_path, prefixo, ano in fontes:
        for linha in linhas_csv(zip_path, f'{prefixo}_cia_aberta_{ano}.csv'):
            if digitos(linha['CNPJ_CIA']) == cnpj:
                achados.append(
                    Documento(tipo, zip_path, ano, linha['DT_REFER'], int(linha['VERSAO']),
                              linha['DT_RECEB'], linha['LINK_DOC'])
                )
    return achados


def vigente(docs):
    """Doc 03 §0: maior DT_REFER entregue até a data-base e, nele, a maior versão entregue."""
    entregues = [d for d in docs if d.dt_receb <= DATA_BASE]
    return max(entregues, key=lambda d: (d.dt_refer, d.versao))


def linhas_doc(doc, cnpj, demonstracao, escopo):
    prefixo = doc.tipo.lower()
    nome = f'{prefixo}_cia_aberta_{demonstracao}_{escopo}_{doc.ano}.csv'
    return [
        linha for linha in linhas_csv(doc.zip_path, nome)
        if digitos(linha['CNPJ_CIA']) == cnpj
        and linha['DT_REFER'] == doc.dt_refer
        and int(linha['VERSAO']) == doc.versao
    ]


def em_reais(linha):
    escala = Decimal(1000) if linha['ESCALA_MOEDA'] == 'MIL' else Decimal(1)
    return Decimal(linha['VL_CONTA']) * escala


def conta_balanco(linhas, conta):
    for linha in linhas:
        if linha['CD_CONTA'] == conta and linha['ORDEM_EXERC'] == 'ÚLTIMO':
            return em_reais(linha)
    return None


def ebit_acumulado(dre, ordem):
    """03 §2.1: o acumulado é a linha 3.05 com o início de período mais antigo."""
    candidatas = [l for l in dre if l['CD_CONTA'] == '3.05' and l['ORDEM_EXERC'] == ordem]
    if not candidatas:
        return None
    return em_reais(min(candidatas, key=lambda l: l['DT_INI_EXERC']))


def ebit_ltm(doc, cnpj, escopo, docs):
    dre = linhas_doc(doc, cnpj, 'DRE', escopo)
    ytd = ebit_acumulado(dre, 'ÚLTIMO')
    if doc.tipo == 'DFP':
        return ytd, {'Anual': ytd}
    anterior = ebit_acumulado(dre, 'PENÚLTIMO')
    dfp = max((d for d in docs if d.tipo == 'DFP' and d.dt_receb <= DATA_BASE),
              key=lambda d: (d.dt_refer, d.versao))
    anual = ebit_acumulado(linhas_doc(dfp, cnpj, 'DRE', escopo), 'ÚLTIMO')
    return ytd + anual - anterior, {'YTD': ytd, 'Anual ano anterior': anual, 'YTD ano anterior': anterior}


def cotacoes(raiz, emissores):
    """COTAHIST: lote padrão (02), à vista (010), até a data-base, com o preço ÷ FATCOT."""
    por_ticker = {}
    pregoes = set()
    limite = DATA_BASE.replace('-', '')
    with zipfile.ZipFile(raiz / 'COTAHIST_A2026.ZIP') as arquivo:
        with arquivo.open(arquivo.namelist()[0]) as bruto:
            for linha in bruto:
                if linha[:2] != b'01' or linha[24:27] != b'010' or linha[10:12] != b'02':
                    continue
                data = linha[2:10].decode()
                if data > limite:
                    continue
                pregoes.add(data)
                ticker = linha[12:24].decode('latin1').strip()
                if ticker[:4] not in emissores:
                    continue
                registro = por_ticker.setdefault(ticker, {'volumes': {}, 'data': '', 'preco': None})
                registro['volumes'][data] = Decimal(int(linha[170:188])) / 100
                if data >= registro['data']:
                    registro['data'] = data
                    registro['especi'] = linha[39:49].decode('latin1').strip()
                    registro['preco'] = Decimal(int(linha[108:121])) / 100 / Decimal(int(linha[210:217]))
    janela = sorted(pregoes)[-JANELA_LIQUIDEZ:]
    for registro in por_ticker.values():
        registro['liquidez'] = sum((registro['volumes'].get(d, Decimal(0)) for d in janela), Decimal(0))
    return por_ticker


def preco_da_classe(precos, emissor, especie):
    """03 §2.3: ticker mais líquido da classe, pelo ESPECI do COTAHIST. Units não entram."""
    finais = re.compile(r'^(3|4|5|6|7|8)$')
    candidatos = [
        (registro['liquidez'], ticker, registro['preco'])
        for ticker, registro in precos.items()
        if ticker[:4] == emissor and finais.match(ticker[4:]) and registro['especi'].startswith(especie)
    ]
    return max(candidatos)[2] if candidatos else None


def composicao(doc, cnpj):
    prefixo = doc.tipo.lower()
    for linha in linhas_csv(doc.zip_path, f'{prefixo}_cia_aberta_composicao_capital_{doc.ano}.csv'):
        if digitos(linha['CNPJ_CIA']) == cnpj and linha['DT_REFER'] == doc.dt_refer and int(linha['VERSAO']) == doc.versao:
            return linha
    return None


def recalcula(raiz, ticker, precos):
    cnpj = cnpj_do_ticker(raiz, ticker)
    docs = documentos(raiz, cnpj)
    doc = vigente(docs)
    bpa_con = linhas_doc(doc, cnpj, 'BPA', 'con')
    escopo = 'con' if conta_balanco(bpa_con, '1.01') is not None else 'ind'
    bpa = bpa_con if escopo == 'con' else linhas_doc(doc, cnpj, 'BPA', 'ind')
    bpp = linhas_doc(doc, cnpj, 'BPP', escopo)
    ebit, termos = ebit_ltm(doc, cnpj, escopo, docs)
    capital = composicao(doc, cnpj)
    on = Decimal(capital['QT_ACAO_ORDIN_CAP_INTEGR']) - Decimal(capital['QT_ACAO_ORDIN_TESOURO'])
    pn = Decimal(capital['QT_ACAO_PREF_CAP_INTEGR']) - Decimal(capital['QT_ACAO_PREF_TESOURO'])
    escala = Decimal(1000) if ticker in ACOES_EM_MILHARES else Decimal(1)
    preco_on = preco_da_classe(precos, ticker[:4], 'ON')
    preco_pn = preco_da_classe(precos, ticker[:4], 'PN')
    vm = on * escala * (preco_on or preco_pn or 0) + pn * escala * (preco_pn or preco_on or 0)
    return {
        'ticker': ticker, 'cnpj': cnpj, 'doc': doc, 'escopo': escopo, 'termos': termos,
        'acoes': (on, pn), 'escala': escala, 'precos': (preco_on, preco_pn),
        'patrimonio': conta_balanco(bpp, '2.03'),
        'valores': {
            'EBIT LTM': ebit,
            'Imobilizado (1.02.03)': conta_balanco(bpa, '1.02.03'),
            'Empréstimos CP (2.01.04)': conta_balanco(bpp, '2.01.04'),
            'Empréstimos LP (2.02.01)': conta_balanco(bpp, '2.02.01'),
            'Caixa (1.01.01)': conta_balanco(bpa, '1.01.01'),
            'Aplicações (1.01.02)': conta_balanco(bpa, '1.01.02'),
            'Valor de mercado': vm,
        },
    }


def do_sistema(universo, cnpj):
    fato = next((f for f in universo['facts'] if f['cnpj'] == cnpj), None)
    elegivel = next((e for e in universo['universe']['eligible'] if e['cnpj'] == cnpj), None)
    excluida = next((e for e in universo['universe']['excluded'] if e['cnpj'] == cnpj), None)
    figuras = (fato or {}).get('statement', {}).get('figures', {}) if fato else {}
    vm = elegivel['marketCap'] if elegivel else next(
        (i['value'] for i in (excluida or {}).get('evidence', []) if i['label'] == 'Valor de mercado'), None)
    valores = {
        'EBIT LTM': (fato or {}).get('statement', {}).get('ebitTtm'),
        'Imobilizado (1.02.03)': figuras.get('fixedAssets'),
        'Empréstimos CP (2.01.04)': figuras.get('currentLoans'),
        'Empréstimos LP (2.02.01)': figuras.get('nonCurrentLoans'),
        'Caixa (1.01.01)': figuras.get('cash'),
        'Aplicações (1.01.02)': figuras.get('financialInvestments'),
        'Valor de mercado': vm,
    }
    return {
        'valores': {k: (Decimal(v) if v is not None else None) for k, v in valores.items()},
        'situacao': 'elegível' if elegivel else (excluida['reasonCode'] if excluida else 'fora das listas'),
        'marcas': elegivel['markers'] if elegivel else [],
        'statement': (fato or {}).get('statement') or {},
    }


def reais(valor):
    if valor is None:
        return '-'
    texto = f'{valor:,.2f}'
    return texto.replace(',', '#').replace('.', ',').replace('#', '.')


def inteiro(valor):
    return f'{valor:,.0f}'.replace(',', '.')


def bloco(calculo, sistema):
    doc = calculo['doc']
    on, pn = calculo['acoes']
    preco_on, preco_pn = calculo['precos']
    declarado = sistema['statement']
    linhas = [
        f"### {calculo['ticker']} ({calculo['cnpj']})",
        '',
        f"Documento: {doc.tipo} v{doc.versao}, `DT_REFER` {doc.dt_refer}, `DT_RECEB` {doc.dt_receb}, "
        f"escopo {calculo['escopo']}. [Abrir no ENET]({doc.link}).",
        f"Sistema: {sistema['situacao']}, {declarado.get('type', '-')} v{declarado.get('version', '-')}, "
        f"`DT_REFER` {declarado.get('referenceDate', '-')}. Marcações: {', '.join(sistema['marcas']) or 'nenhuma'}.",
        f"Ações em circulação informadas: ON {inteiro(on)}, PN {inteiro(pn)}, multiplicadas por "
        f"{calculo['escala']}. Preços: ON {preco_on or '-'}, PN {preco_pn or '-'}.",
        'Termos do EBIT: ' + '; '.join(f'{k} {reais(v)}' for k, v in calculo['termos'].items()) + '.',
        '',
        '| Item | CVM/B3 (script) | Sistema | Diferença |',
        '|---|---:|---:|---:|',
    ]
    divergencias = []
    for item, valor in calculo['valores'].items():
        do_app = sistema['valores'][item]
        if do_app is None or valor is None:
            diferenca = None
        else:
            diferenca = valor - do_app
        if diferenca is None or diferenca != 0:
            divergencias.append((calculo['ticker'], item, valor, do_app))
        linhas.append(f'| {item} | {reais(valor)} | {reais(do_app)} | {reais(diferenca)} |')
    return linhas + [''], divergencias


CABECALHO_B3 = '| Ticker | VM do sistema (R$) | VM publicado pela B3 (usuário) | Diferença | Data de referência |'


def tabela_b3(calculos, sistemas):
    linhas = [CABECALHO_B3, '|---|---:|---:|---:|---|']
    for calculo in calculos:
        vm = sistemas[calculo['ticker']]['valores']['Valor de mercado']
        linhas.append(f"| {calculo['ticker']} | {reais(vm)} |  |  | {DATA_BASE} |")
    return linhas


def parte_do_usuario(calculos, sistemas):
    return '\n'.join([
        MARCADOR,
        '',
        '## Valor de mercado publicado pela B3 (preenchido pelo usuário)',
        '',
        'Limite: diferença menor que 1% em cada uma das 10 empresas (RNF-PRE-04, CHK-05).',
        '',
        '**Como preencher:**',
        '',
        '1. Acesse o site da B3: Market Data e Índices > Serviços de dados > Market Data > Consultas > Mercado à vista > "Valor de mercado das empresas listadas". Este caminho não foi testado por este script; se a página mudou, procure por esse título no site da B3.',
        f'2. Baixe a posição de {DATA_BASE}. Se a página só oferece fechamento de mês, use outubro de 2026 e confira se é a mesma data.',
        '3. Na coluna "VM publicado pela B3 (usuário)", escreva o valor da empresa em reais, por exemplo `202.910.000.000,00`. A B3 publica por empresa, então KLBN11 é o total da Klabin. Se a planilha estiver em milhares, multiplique por 1.000.',
        '4. Na raiz do repositório, rode `python3 -I .specs/features/e2-universo-indicadores/conferencia/calcula-diferencas.py`. Ele escreve a coluna "Diferença" e o resultado.',
        '',
        *tabela_b3(calculos, sistemas),
        '',
        '**Resultado:** aguardando o preenchimento.',
        '',
        '## Documentos conferidos no ENET (usuário)',
        '',
        'Escolha 2 ou 3 documentos pelos links acima e confira no próprio documento os valores da tabela da empresa (AD-008).',
        '',
        '| Ticker | Documento | Conta conferida | Valor no ENET | Igual ao relatório? |',
        '|---|---|---|---|---|',
        '|  |  |  |  |  |',
        '|  |  |  |  |  |',
        '|  |  |  |  |  |',
        '',
    ])


OBSERVACOES = """## Observações: saltos na quantidade de ações

Estas linhas não contam para a aprovação. Os números vêm dos ZIPs da CVM e estão em `real-proof.md`.

| Ticker | Ações na demonstração anterior | Ações na vigente ou seguinte | Observação |
|---|---:|---:|---|
| LAVV3 | 195.434.352 (1T26) | 1.954.343.520 (2T26) | Parece digitação ×10; preço de 14,26 para 11,48. Detalhe na tabela acima |
| JALL3 | 303.541.864 (DFP 31/03/26) | 3.035.418.640 (30/06/26) | Mesmo padrão ×10; preço de 3,57 para 2,21 |
| SAUD3 | 545.825.286 (1T26) | 2.924.199.731 (2T26 e 3T26) | ×5,4; sem marcação hoje, porque o 3T repete o 2T. Pode ser evento societário |
"""


def premissa_de_escala(calculos):
    partes = [
        '## Premissa de escala das ações',
        '',
        f'O script multiplica por 1.000 as ações de {", ".join(sorted(ACOES_EM_MILHARES))}. É uma premissa escolhida à mão, porque a composição do capital não tem coluna de escala. A evidência vem dos documentos oficiais: a quantidade da composição do capital do ITR/DFP, o fechamento do COTAHIST e o patrimônio líquido (conta 2.03). Sem o fator, o valor de mercado fica muito abaixo do patrimônio:',
        '',
        '| Ticker | Ações informadas | Preço | VM sem o fator | PL (2.03) | VM/PL sem o fator |',
        '|---|---:|---:|---:|---:|---:|',
    ]
    for calculo in calculos:
        if calculo['ticker'] not in ACOES_EM_MILHARES:
            continue
        on, pn = calculo['acoes']
        preco_on, preco_pn = calculo['precos']
        vm = on * (preco_on or preco_pn or 0) + pn * (preco_pn or preco_on or 0)
        partes.append(
            f"| {calculo['ticker']} | {inteiro(on + pn)} | {preco_on or preco_pn} | {reais(vm)} "
            f"| {reais(calculo['patrimonio'])} | {vm / calculo['patrimonio']:.4f} |"
        )
    partes += [
        '',
        'A diferença 0 nessas três empresas **não prova AD-005 sozinha**: o script e o sistema partem da mesma leitura da escala, então concordar entre si não mostra que ela está certa. Quem prova é a comparação com o valor de mercado publicado pela B3, na seção de preenchimento abaixo.',
        '',
    ]
    return partes


def relatorio(calculos, sistemas, observados, divergencias, anterior):
    partes = [
        '# Conferência de 10 empresas (RNF-PRE-04)',
        '',
        '**Status: Aguardando o preenchimento do usuário**',
        '',
        f'Data-base {DATA_BASE}. Gerado por `conferencia/recalcula.py`, que lê os arquivos oficiais de `data/raw` e não usa o sistema nem `data/app.db`; a única entrada que não vem deles é a premissa de escala descrita abaixo. A coluna Sistema vem de `GET /api/v1/universe` e da facade, gravados pela prova real. Valores em reais.',
        '',
        *premissa_de_escala(calculos),
        '## Contas da CVM e valor de mercado',
        '',
        f'Divergências entre o script e o sistema: **{len(divergencias)}**.',
        '',
    ]
    if divergencias:
        partes += ['| Ticker | Item | Script | Sistema |', '|---|---|---:|---:|']
        partes += [f'| {t} | {i} | {reais(a)} | {reais(b)} |' for t, i, a, b in divergencias]
        partes += ['']
    for calculo in calculos:
        partes += bloco(calculo, sistemas[calculo['ticker']])[0]
    partes += ['## Linha de observação', '']
    for calculo in observados:
        partes += bloco(calculo, sistemas[calculo['ticker']])[0]
    partes += [OBSERVACOES, '']
    corpo = '\n'.join(partes)
    return corpo + (anterior if anterior else parte_do_usuario(calculos, sistemas))


def main():
    argumentos = argparse.ArgumentParser()
    argumentos.add_argument('--raiz', default='.', help='raiz do repositório')
    argumentos.add_argument('--sistema', required=True, help='JSON gravado pela prova real')
    opcoes = argumentos.parse_args()
    raiz_repo = Path(opcoes.raiz)
    raiz = raiz_repo / 'data' / 'raw'
    saida = raiz_repo / '.specs/features/e2-universo-indicadores/conferencia-10-empresas.md'
    universo = json.loads(Path(opcoes.sistema).read_text(encoding='utf8'))

    todos = EMPRESAS + OBSERVACAO
    precos = cotacoes(raiz, {t[:4] for t in todos})
    calculados = [recalcula(raiz, t, precos) for t in todos]
    sistemas = {c['ticker']: do_sistema(universo, c['cnpj']) for c in calculados}
    calculos = calculados[:len(EMPRESAS)]
    observados = calculados[len(EMPRESAS):]
    divergencias = []
    for calculo in calculos:
        divergencias += bloco(calculo, sistemas[calculo['ticker']])[1]

    anterior = None
    if saida.exists():
        texto = saida.read_text(encoding='utf8')
        if MARCADOR in texto:
            anterior = texto[texto.index(MARCADOR):]
    saida.write_text(relatorio(calculos, sistemas, observados, divergencias, anterior), encoding='utf8')
    for divergencia in divergencias:
        print('DIVERGE', divergencia[0], divergencia[1], reais(divergencia[2]), reais(divergencia[3]))
    print(f'{len(divergencias)} divergências; relatório em {saida}')


if __name__ == '__main__':
    main()
