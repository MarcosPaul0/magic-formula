import { DomainError } from '@mf/shared-kernel';

export class InvalidCompanyError extends DomainError {
  constructor(cnpj: string, field: string) {
    super(
      'MARKET_DATA_INVALID_COMPANY',
      `Cadastro da empresa ${cnpj} sem o campo ${field}. Use o arquivo oficial da CVM.`,
      { cnpj, field },
    );
  }
}
