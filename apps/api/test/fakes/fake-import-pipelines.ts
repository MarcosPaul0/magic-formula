import { DomainError, err, ok } from '@mf/shared-kernel';

import type {
  ImportPipeline,
  ImportPipelines,
  ImportSummary,
} from '../../src/modules/market-data/application/use-cases/import-file/import-pipeline.js';

class ScriptedParseError extends DomainError {
  constructor(filePath: string) {
    super('SCRIPTED_PARSE_ERROR', `Layout do arquivo ${filePath} mudou`);
  }
}

const EMPTY_SUMMARY: ImportSummary = {
  coveredPeriod: undefined,
  companyCount: 3,
  tickerCount: undefined,
};

/** Sem parser real: cada arquivo "tem" 1 registro, e os caminhos em `failing` não passam. */
export class FakeImportPipelines {
  readonly written: string[] = [];
  readonly failing = new Set<string>();
  /** Caminho que lança exceção em vez de devolver `Err`. */
  readonly throwing = new Set<string>();
  summary: ImportSummary = EMPTY_SUMMARY;
  warningCount = 0;

  asPipelines(): ImportPipelines {
    const pipeline: ImportPipeline = {
      parserVersion: 'fake@1',
      prepare: (filePath) => {
        if (this.throwing.has(filePath)) throw new Error(`falha inesperada em ${filePath}`);
        if (this.failing.has(filePath)) {
          return Promise.resolve(err(new ScriptedParseError(filePath)));
        }
        return Promise.resolve(
          ok({
            recordCount: 1,
            warningCount: this.warningCount,
            summary: this.summary,
            write: () => {
              this.written.push(filePath);
              return Promise.resolve();
            },
          }),
        );
      },
    };
    return {
      CVM_COMPANIES: pipeline,
      CVM_TICKERS: pipeline,
      CVM_QUARTERLY: pipeline,
      CVM_ANNUAL: pipeline,
      B3_QUOTES: pipeline,
      B3_IBOVESPA: pipeline,
      B3_SECTORS: pipeline,
      BCB_CDI: pipeline,
    };
  }
}
