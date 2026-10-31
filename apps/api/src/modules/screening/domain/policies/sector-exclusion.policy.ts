import type { ExcludableSector } from '../value-objects/screening-parameters.vo.js';

export interface SectorExclusionInput {
  readonly b3EconomicSector: string | undefined;
  readonly cvmSector: string | undefined;
  readonly excludedSectors: readonly ExcludableSector[];
}

export type SectorExclusion =
  | { readonly kind: 'excluded'; readonly group: ExcludableSector }
  | { readonly kind: 'kept'; readonly isUndefinedSector: boolean };

const HOLDING_PREFIX = 'Emp. Adm. Part. - ';
const UNDEFINED_CVM_SECTOR = `${HOLDING_PREFIX}Sem Setor Principal`;

/** Livro p. 105, nota 48; 03 §1.2. */
const B3_SECTOR_GROUPS: ReadonlyMap<string, ExcludableSector> = new Map([
  ['Financeiro', 'FINANCIAL'],
  ['Utilidade Pública', 'UTILITIES'],
]);

/** Só os valores de 03 §1.2: variantes abreviadas de outros setores não são excluídas. */
const CVM_SECTOR_GROUPS: ReadonlyMap<string, ExcludableSector> = new Map([
  ['Bancos', 'FINANCIAL'],
  ['Seguradoras e Corretoras', 'FINANCIAL'],
  ['Intermediação Financeira', 'FINANCIAL'],
  ['Securitização de Recebíveis', 'FINANCIAL'],
  ['Arrendamento Mercantil', 'FINANCIAL'],
  ['Crédito Imobiliário', 'FINANCIAL'],
  ['Bolsas de Valores/Mercadorias e Futuros', 'FINANCIAL'],
  ['Factoring', 'FINANCIAL'],
  ['Energia Elétrica', 'UTILITIES'],
  ['Saneamento, Serv. Água e Gás', 'UTILITIES'],
]);

function cvmGroupOf(cvmSector: string | undefined): ExcludableSector | undefined {
  if (cvmSector === undefined) return undefined;
  const sector = cvmSector.startsWith(HOLDING_PREFIX)
    ? cvmSector.slice(HOLDING_PREFIX.length)
    : cvmSector;
  return CVM_SECTOR_GROUPS.get(sector);
}

function outcomeFor(
  group: ExcludableSector | undefined,
  excludedSectors: readonly ExcludableSector[],
  isUndefinedSector: boolean,
): SectorExclusion {
  if (group && excludedSectors.includes(group)) return { kind: 'excluded', group };
  return { kind: 'kept', isUndefinedSector };
}

/** RF-UNI-02: a fonte é decidida por empresa, B3 se houver classificação, senão `SETOR_ATIV`. */
export const SectorExclusionPolicy = {
  evaluate(input: SectorExclusionInput): SectorExclusion {
    if (input.b3EconomicSector !== undefined) {
      const group = B3_SECTOR_GROUPS.get(input.b3EconomicSector);
      return outcomeFor(group, input.excludedSectors, false);
    }
    return outcomeFor(
      cvmGroupOf(input.cvmSector),
      input.excludedSectors,
      input.cvmSector === UNDEFINED_CVM_SECTOR,
    );
  },
};
