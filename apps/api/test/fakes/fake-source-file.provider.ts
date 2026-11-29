import { ok, type Result } from '@mf/shared-kernel';

import type {
  SourceFetch,
  SourceFile,
  SourceFileProvider,
  SourceRequest,
} from '../../src/modules/market-data/application/ports/source-file-provider.port.js';

type ScriptedFetch = (request: SourceRequest) => Result<SourceFetch> | Promise<Result<SourceFetch>>;

/** Responde pelo roteiro do teste; sem roteiro, nada novo. */
export class FakeSourceFileProvider implements SourceFileProvider {
  readonly requests: SourceRequest[] = [];
  readonly confirmed: SourceFile[] = [];
  readonly discarded: SourceFile[] = [];

  constructor(private readonly script: ScriptedFetch = () => ok({ kind: 'no-new-data' })) {}

  async fetch(request: SourceRequest): Promise<Result<SourceFetch>> {
    this.requests.push(request);
    return this.script(request);
  }

  discard(files: readonly SourceFile[]): Promise<void> {
    this.discarded.push(...files);
    return Promise.resolve();
  }

  confirmImported(file: SourceFile): Promise<void> {
    this.confirmed.push(file);
    return Promise.resolve();
  }
}
