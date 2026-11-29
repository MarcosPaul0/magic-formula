import { Cnpj, Ticker } from '@mf/shared-kernel';

import {
  Company,
  type CompanyProps,
} from '../../src/modules/market-data/domain/model/company.aggregate.js';
import {
  type ShareClass,
  TickerListing,
} from '../../src/modules/market-data/domain/model/ticker-listing.entity.js';

function weg(): Cnpj {
  const cnpj = Cnpj.create('84.429.695/0001-11');
  if (!cnpj.ok) throw cnpj.error;
  return cnpj.value;
}

export function companyProps(overrides: Partial<CompanyProps> = {}): CompanyProps {
  return {
    cnpj: weg(),
    cvmCode: '5410',
    legalName: 'WEG SA',
    tradeName: 'WEG SA',
    sector: 'Emp. Adm. Part. - Máqs., Equip., Veíc. e Peças',
    status: 'ATIVO',
    issuerStatus: 'FASE OPERACIONAL',
    market: 'BOLSA',
    ...overrides,
  };
}

export function aCompany(overrides: Partial<CompanyProps> = {}): Company {
  const company = Company.create(companyProps(overrides));
  if (!company.ok) throw company.error;
  return company.value;
}

export function aTickerListing(shareClass: ShareClass = 'ON', isActive = true): TickerListing {
  const ticker = Ticker.create('WEGE3');
  if (!ticker.ok) throw ticker.error;
  return TickerListing.of({
    ticker: ticker.value,
    cnpj: weg(),
    shareClass,
    market: 'Bolsa',
    listingSegment: 'Novo Mercado',
    isActive,
  });
}
