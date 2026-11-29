import { AggregateRoot, type Cnpj, err, ok, type Result } from '@mf/shared-kernel';

import { InvalidCompanyError } from '../errors/invalid-company.error.js';

const CANCELLED_STATUS = 'CANCELADA';

export interface CompanyProps {
  readonly cnpj: Cnpj;
  readonly cvmCode: string;
  readonly legalName: string;
  readonly tradeName: string | undefined;
  /** `SETOR_ATIV` da CVM, cru: as exclusões por setor são regra da E2. */
  readonly sector: string | undefined;
  readonly status: string;
  readonly issuerStatus: string | undefined;
  /** `TP_MERC` da CVM, cru: AD-009 guarda também quem está ativo em outros mercados. */
  readonly market: string | undefined;
}

/** CAD-01: empresas canceladas também ficam na base, para o histórico point-in-time. */
export class Company extends AggregateRoot<string> {
  private constructor(private readonly props: CompanyProps) {
    super(props.cnpj.value);
  }

  static create(props: CompanyProps): Result<Company, InvalidCompanyError> {
    if (props.legalName === '') return err(new InvalidCompanyError(props.cnpj.value, 'nome'));
    if (props.cvmCode === '') return err(new InvalidCompanyError(props.cnpj.value, 'código CVM'));
    return ok(new Company(props));
  }

  static restore(props: CompanyProps): Company {
    return new Company(props);
  }

  get isCancelled(): boolean {
    return this.props.status === CANCELLED_STATUS;
  }

  get cnpj(): Cnpj {
    return this.props.cnpj;
  }

  get cvmCode(): string {
    return this.props.cvmCode;
  }

  get legalName(): string {
    return this.props.legalName;
  }

  get tradeName(): string | undefined {
    return this.props.tradeName;
  }

  get sector(): string | undefined {
    return this.props.sector;
  }

  get status(): string {
    return this.props.status;
  }

  get issuerStatus(): string | undefined {
    return this.props.issuerStatus;
  }

  get market(): string | undefined {
    return this.props.market;
  }
}
