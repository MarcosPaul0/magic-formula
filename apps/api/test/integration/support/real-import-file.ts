import type { Clock } from '@mf/shared-kernel';

import { ImportFileUseCase } from '../../../src/modules/market-data/application/use-cases/import-file/import-file.use-case.js';
import {
  createImportPipelines,
  type ImportRepositories,
} from '../../../src/modules/market-data/application/use-cases/import-file/import-pipeline.js';
import { Sha256FileHasher } from '../../../src/modules/market-data/infrastructure/adapters/sha256-file-hasher.adapter.js';
import { UuidIdGenerator } from '../../../src/modules/market-data/infrastructure/adapters/uuid-id-generator.adapter.js';
import { CotahistParser } from '../../../src/modules/market-data/infrastructure/gateways/b3/cotahist.parser.js';
import { IbovespaParser } from '../../../src/modules/market-data/infrastructure/gateways/b3/ibovespa.parser.js';
import { SectorClassificationParser } from '../../../src/modules/market-data/infrastructure/gateways/b3/sector-classification.parser.js';
import { SgsCdiTranslator } from '../../../src/modules/market-data/infrastructure/gateways/bcb/sgs-cdi.translator.js';
import { CvmCompanyParser } from '../../../src/modules/market-data/infrastructure/gateways/cvm/cvm-company.parser.js';
import { CvmStatementParser } from '../../../src/modules/market-data/infrastructure/gateways/cvm/cvm-statement.parser.js';
import { FcaTickerParser } from '../../../src/modules/market-data/infrastructure/gateways/cvm/fca-ticker.parser.js';
import { PrismaDataImportRepository } from '../../../src/modules/market-data/infrastructure/persistence/prisma-data-import.repository.js';
import { PrismaFinancialStatementRepository } from '../../../src/modules/market-data/infrastructure/persistence/prisma-financial-statement.repository.js';
import { PrismaMarketRecordsRepository } from '../../../src/modules/market-data/infrastructure/persistence/prisma-market-records.repository.js';
import type { PrismaService } from '../../../src/shared/infrastructure/prisma/prisma.service.js';
import { PrismaUnitOfWork } from '../../../src/shared/infrastructure/prisma/transaction.js';
import { InMemoryImportLogger } from '../../fakes/in-memory-import-logger.js';

export interface RealImportFileOptions {
  readonly clock: Clock;
  readonly logger?: InMemoryImportLogger;
  /** Troca um repositório real por outro que falha, para provar o rollback (REL-01). */
  readonly repositories?: Partial<ImportRepositories>;
}

/** O caminho de escrita de produção: parsers, repositórios Prisma e unit of work reais. */
export function createRealImportFile(
  prisma: PrismaService,
  options: RealImportFileOptions,
): ImportFileUseCase {
  const pipelines = createImportPipelines(
    {
      companies: new CvmCompanyParser(),
      tickers: new FcaTickerParser(),
      statements: new CvmStatementParser(),
      quotes: new CotahistParser(),
      ibovespa: new IbovespaParser(),
      cdi: new SgsCdiTranslator(),
      sectors: new SectorClassificationParser(),
    },
    {
      statements: new PrismaFinancialStatementRepository(prisma),
      records: new PrismaMarketRecordsRepository(prisma),
      ...options.repositories,
    },
  );
  return new ImportFileUseCase({
    pipelines,
    imports: new PrismaDataImportRepository(prisma),
    hasher: new Sha256FileHasher(),
    ids: new UuidIdGenerator(),
    unitOfWork: new PrismaUnitOfWork(prisma),
    clock: options.clock,
    logger: options.logger ?? new InMemoryImportLogger(),
  });
}
