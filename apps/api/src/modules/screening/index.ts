/** API pública do contexto: outros contextos só importam daqui (architecture.md). */
export { NoQuotesError } from './domain/errors/no-quotes.error.js';
export {
  type PublicRankedCompany,
  type PublicRanking,
  ScreeningFacade,
} from './screening.facade.js';
export { ScreeningModule } from './screening.module.js';
