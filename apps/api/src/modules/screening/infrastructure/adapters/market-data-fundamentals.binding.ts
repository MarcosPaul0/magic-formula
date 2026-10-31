import { MarketDataFacade, MarketDataModule } from '../../../market-data/index.js';
import { FUNDAMENTALS_PROVIDER } from '../../screening.tokens.js';
import { MarketDataFundamentalsAdapter } from './market-data-fundamentals.adapter.js';

/** O `index.ts` de outro contexto só entra por `adapters/`; o módulo do contexto usa estes dois. */
export const FundamentalsSourceModule = MarketDataModule;

export const fundamentalsProviderBinding = {
  provide: FUNDAMENTALS_PROVIDER,
  useFactory: (facade: MarketDataFacade) => new MarketDataFundamentalsAdapter(facade),
  inject: [MarketDataFacade],
};
