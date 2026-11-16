import { DomainError } from '@mf/shared-kernel';

/** PLN-09, RF-EDU-02: o plano só nasce com o termo de ciência aceito. */
export class AcknowledgementRequiredError extends DomainError {
  constructor() {
    super(
      'PORTFOLIO_ACKNOWLEDGEMENT_REQUIRED',
      'Marque "Li e entendi os pontos acima" para criar o plano',
    );
  }
}
