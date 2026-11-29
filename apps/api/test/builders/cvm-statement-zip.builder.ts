import { buildZip, type ZipEntrySpec } from './zip-file.builder.js';

const INDEX_HEADER = 'CNPJ_CIA;DT_REFER;VERSAO;DENOM_CIA;CD_CVM;CATEG_DOC;ID_DOC;DT_RECEB;LINK_DOC';
const DRE_HEADER =
  'CNPJ_CIA;DT_REFER;VERSAO;DENOM_CIA;CD_CVM;GRUPO_DFP;MOEDA;ESCALA_MOEDA;ORDEM_EXERC;DT_INI_EXERC;DT_FIM_EXERC;CD_CONTA;DS_CONTA;VL_CONTA;ST_CONTA_FIXA';
const BALANCE_HEADER =
  'CNPJ_CIA;DT_REFER;VERSAO;DENOM_CIA;CD_CVM;GRUPO_DFP;MOEDA;ESCALA_MOEDA;ORDEM_EXERC;DT_FIM_EXERC;CD_CONTA;DS_CONTA;VL_CONTA;ST_CONTA_FIXA';
const SHARES_HEADER =
  'CNPJ_CIA;DT_REFER;VERSAO;DENOM_CIA;QT_ACAO_ORDIN_CAP_INTEGR;QT_ACAO_PREF_CAP_INTEGR;QT_ACAO_TOTAL_CAP_INTEGR;QT_ACAO_ORDIN_TESOURO;QT_ACAO_PREF_TESOURO;QT_ACAO_TOTAL_TESOURO';

const WEG = '84.429.695/0001-11';
const REFERENCE_DATE = '2026-06-30';

export interface DreRowOptions {
  readonly cnpj?: string;
  readonly version?: number;
  readonly currency?: string;
  readonly scale?: string;
  readonly order?: string;
  readonly start?: string;
  readonly end?: string;
  readonly account?: string;
  readonly description?: string;
  readonly value?: string;
}

export function aDreRow(options: DreRowOptions = {}): string {
  return [
    options.cnpj ?? WEG,
    REFERENCE_DATE,
    String(options.version ?? 1),
    'WEG S.A.',
    '005410',
    'DF Consolidado - Demonstração do Resultado',
    options.currency ?? 'REAL',
    options.scale ?? 'MIL',
    options.order ?? 'ÚLTIMO',
    options.start ?? '2026-01-01',
    options.end ?? REFERENCE_DATE,
    options.account ?? '3.05',
    options.description ?? 'EBIT',
    options.value ?? '100.0000000000',
    'S',
  ].join(';');
}

export function aBalanceRow(options: DreRowOptions = {}): string {
  return [
    options.cnpj ?? WEG,
    REFERENCE_DATE,
    String(options.version ?? 1),
    'WEG S.A.',
    '005410',
    'DF Consolidado - Balanço Patrimonial',
    options.currency ?? 'REAL',
    options.scale ?? 'MIL',
    options.order ?? 'ÚLTIMO',
    options.end ?? REFERENCE_DATE,
    options.account ?? '1.01',
    options.description ?? 'Ativo Circulante',
    options.value ?? '100.0000000000',
    'S',
  ].join(';');
}

export function anIndexRow(version = 1, cnpj = WEG, receivedAt = '2026-07-22'): string {
  return `${cnpj};${REFERENCE_DATE};${String(version)};WEG S.A.;005410;ITR;1;${receivedAt};http://rad/doc`;
}

export function aSharesRow(version = 1, common = '4197317998'): string {
  return `${WEG};${REFERENCE_DATE};${String(version)};WEG S.A.;${common};0;${common};1488307;0;1488307`;
}

export interface CvmStatementZipOptions {
  readonly prefix?: 'itr' | 'dfp';
  readonly index?: readonly string[];
  readonly dreCon?: readonly string[];
  readonly bpaCon?: readonly string[];
  readonly bppInd?: readonly string[];
  readonly shares?: readonly string[];
  /** Troca ou remove partes do ZIP, para simular mudança de layout. */
  readonly headerOf?: (entryName: string, header: string) => string;
  readonly omitEntry?: string;
}

/** ZIP mínimo com todos os arquivos internos do ITR/DFP, em Latin-1 e CRLF como o original. */
export function buildCvmStatementZip(options: CvmStatementZipOptions = {}): Buffer {
  const prefix = options.prefix ?? 'itr';
  const year = '2026';
  const contents: readonly (readonly [string, string, readonly string[]])[] = [
    [`${prefix}_cia_aberta_${year}.csv`, INDEX_HEADER, options.index ?? [anIndexRow()]],
    [`${prefix}_cia_aberta_DRE_con_${year}.csv`, DRE_HEADER, options.dreCon ?? []],
    [`${prefix}_cia_aberta_DRE_ind_${year}.csv`, DRE_HEADER, []],
    [`${prefix}_cia_aberta_BPA_con_${year}.csv`, BALANCE_HEADER, options.bpaCon ?? []],
    [`${prefix}_cia_aberta_BPA_ind_${year}.csv`, BALANCE_HEADER, []],
    [`${prefix}_cia_aberta_BPP_con_${year}.csv`, BALANCE_HEADER, []],
    [`${prefix}_cia_aberta_BPP_ind_${year}.csv`, BALANCE_HEADER, options.bppInd ?? []],
    [`${prefix}_cia_aberta_composicao_capital_${year}.csv`, SHARES_HEADER, options.shares ?? []],
  ];
  const entries: ZipEntrySpec[] = contents
    .filter(([name]) => name !== options.omitEntry)
    .map(([name, header, rows]) => {
      const finalHeader = options.headerOf ? options.headerOf(name, header) : header;
      return { name, data: Buffer.from([finalHeader, ...rows, ''].join('\r\n'), 'latin1') };
    });
  return buildZip(entries);
}
