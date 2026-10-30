# E1 — Ingestão de dados Design

**Spec**: `.specs/features/e1-ingestao-dados/spec.md`
**Status**: Approved

---

## Architecture Overview

Decisão central: **analisar primeiro, gravar depois**. Cada arquivo é lido em streaming, filtrado e validado até o fim sem tocar no banco. Só então uma transação curta grava os registros em lotes.

| Abordagem | Atomicidade | Memória | Trava o banco | Veredito |
| --- | --- | --- | --- | --- |
| **Analisar e depois gravar em uma transação** | Layout ruim nunca chega ao banco; a transação cobre a escrita | Só as linhas filtradas (cerca de 63 mil por ZIP anual real, 18 mil linhas no COTAHIST diário antes do filtro) | Só na escrita | **Escolhida** |
| Gravar em streaming dentro de uma transação | Correta | Mínima | Durante todo o parse (minutos), e o cliente Prisma com better-sqlite3 usa uma só conexão | Rejeitada |
| Tabelas de staging | Correta | Mínima | Só na troca | Rejeitada: dobra o schema sem ganho no volume real |

```mermaid
sequenceDiagram
    participant W as Tela /dados ou job
    participant C as Controller
    participant R as StartImportRun
    participant S as Fonte (download ou upload)
    participant I as ImportFile
    participant P as Parser ACL
    participant D as SQLite
    W->>C: POST updates ou confirmations
    C->>R: execute
    R-->>W: 202 runId
    loop cada fonte, em segundo plano
        R->>S: obter arquivo (condicional)
        S-->>R: arquivo, NOT_MODIFIED ou erro
        R->>I: execute(arquivo)
        I->>D: hash já importado?
        I->>P: parse em streaming + validação
        P-->>I: registros ou Err de layout
        I->>D: transação: upserts + DataImport
    end
    W->>C: GET runs/:id (polling)
```

**Onde as regras rodam:** tudo o que muda o que o usuário vê (alertas, contagens, paginação, status) roda na API e é testado lá. A web só apresenta.

---

## Code Reuse Analysis

| Componente | Local | Uso |
| --- | --- | --- |
| `Decimal`, `LocalDate`, `Result`, `DomainError`, `AggregateRoot`, `Clock`, `UnitOfWork` | `@mf/shared-kernel` | Base do domínio e dos casos de uso |
| `PrismaUnitOfWork`, `PrismaService.client()` | `apps/api/src/shared/infrastructure/prisma` | Transação da escrita; repositórios sempre usam `client()` |
| Filtro Problem Details, `ZodValidationPipe`, `result-to-http` | `apps/api/src/shared/presentation/http` | Erros HTTP |
| `FixedClock`, `InlineUnitOfWork`, publisher em memória | `apps/api/test/fakes` | Testes de aplicação |
| `createTestApp`, `createTestDatabase` | `apps/api/test/integration/support` | Integração |
| `Skeleton`, `Button`, sidebar | `apps/web/src/components/ui` | Tela e item de menu |

---

## Components

### Shared kernel e infraestrutura transversal

- `Cnpj`, `Ticker`: `packages/shared-kernel/src/values/`.
- `HttpDownloader` (`shared/infrastructure/http/http-downloader.ts`): `download(url, validators): Promise<DownloadOutcome>`, com `User-Agent`, 1 s por host, 3 retentativas em timeout/5xx e resultado `{kind:'file'|'not-modified'|'not-found'}`. Grava em arquivo; não carrega o corpo na memória.
- `ZipReader` (`shared/infrastructure/files/zip-reader.ts`): `entries(path)` e `openEntry(name)` em streaming sobre `yauzl`, com limites de zip-slip, zip-bomb e tamanho total.
- `Latin1LineReader` (`shared/infrastructure/files/latin1-line-reader.ts`): linhas decodificadas com `iconv-lite`.
- `FileStorage` (`shared/infrastructure/files/file-storage.ts`): salva em `data/raw/`, substitui pelo nome e apaga.

### `market-data/domain`

- `FinancialStatement` (aggregate): documento e versão, `receivedAt`, linhas e quantidade de ações.
- `StatementVersionPolicy.currentVersionOf(versions)`: maior versão vigente.
- `Company`, `TickerListing`: cadastro e FCA.
- `DataImport` (aggregate): `RUNNING → SUCCEEDED | FAILED | SKIPPED`.
- `ImportRun` (aggregate): execução e resultado por fonte (`PENDING → RUNNING → SUCCEEDED | NOT_MODIFIED | SKIPPED | FAILED`); `failInterrupted()` no boot.
- `QuoteUpdatePlanner.plan(lastSession, today)`: arquivo anual ou lista de dias úteis.
- `CdiRequestPlanner.windows(from, to)`: janelas de até 10 anos.
- `compoundDailyRates(points)`: acumulado do CDI.
- `DataFreshnessPolicy.evaluate(...)`: alertas de cotações e demonstrações.
- `CvmDeadlineCalendar`: prazos de 02 e janela de 15 dias.

**Contas CVM no domínio:** `StatementLine.accountCode` é uma string opaca, porque 06 pede o código na tabela. A *lista* de contas e o seu significado ficam só em `gateways/cvm/cvm-account-codes.ts` (ACL). Os nomes (`ebit`, `fixedAssets`) nascem na facade da E2.

### `market-data/application`

- `ImportFileUseCase`: hash → parse → transação com upserts e `DataImport`. Único caminho de escrita, usado por download e upload; isso garante UPL-11.
- `StartImportRunUseCase` + `ProcessImportRunUseCase`: cria a execução (409 se houver outra) e processa as fontes em segundo plano.
- `PreviewUploadUseCase`, `DiscardUploadUseCase`, `PurgeExpiredPreviewsUseCase`.
- `GetDataStatusHandler`, `ListDataImportsHandler`, `GetImportRunHandler`.
- Portas: `SourceFileProvider`, `FileParser`, `FileTypeDetector`, `RawFileStore`, `DataStatusReader`.

### `market-data/infrastructure`

- `gateways/cvm`: `cvm-statement.parser.ts`, `cvm-statement.translator.ts`, `cvm-account-codes.ts`, `cvm-company.parser.ts`, `fca-ticker.parser.ts`.
- `gateways/b3`: `cotahist.parser.ts`, `cotahist-quote.translator.ts`, `ibovespa.parser.ts`, `sector-classification.parser.ts`.
- `gateways/bcb`: `sgs-cdi.translator.ts`.
- `gateways/source-file.provider.ts`: lista fechada de URLs de 02 (DL-10).
- `persistence`: repositórios Prisma com upsert em lotes de 500 e mappers.

### `market-data/presentation`

| Rota | Resposta |
| --- | --- |
| `POST /api/v1/data-imports/updates` | 202 `{ runId }`; 409 `MARKET_DATA_UPDATE_CONFLICT` |
| `GET /api/v1/data-imports/runs/:runId` | Andamento por fonte |
| `POST /api/v1/data-imports/uploads` | 201 prévia; 413; 422 com a mensagem específica |
| `DELETE /api/v1/data-imports/uploads/:previewId` | 204; 404 |
| `POST /api/v1/data-imports/uploads/confirmations` | 202 `{ runId }`; 404 `MARKET_DATA_PREVIEW_NOT_FOUND`; 409 |
| `GET /api/v1/data-imports/status` | Datas e alertas |
| `GET /api/v1/data-imports?page=N` | Histórico, 20 por página, mais recente primeiro |

A confirmação do upload usa o mesmo `ImportRun` da atualização, então a tela acompanha os dois do mesmo jeito.

`presentation/jobs/market-data-update.job.ts` registra os crons pelo `SchedulerRegistry`, porque `@Cron` não lê expressão do env. Exige `cron` como dependência direta; ela já vem com `@nestjs/schedule`.

### `apps/web/src/features/data-import`

`pages/data-page.tsx` (container), e em `components/`: `data-status-card`, `update-data-button`, `import-instructions`, `upload-zone`, `upload-preview-list`, `import-history-table`. Em `api/`: `queries.ts`, `mutations.ts`, `query-keys.ts`. Na base: `lib/api-client.ts`, `lib/query-client.ts`, `lib/format.ts`. O arrastar e soltar usa eventos nativos, sem dependência nova.

---

## Data Models

Tabelas em `prisma/schema/market-data.prisma`, prefixo `market_data_`. Decimais e datas são `String`.

| Tabela | Chave | Colunas principais |
| --- | --- | --- |
| `company` | `cnpj` | `cvm_code`, `legal_name`, `trade_name`, `sector`, `status`, `issuer_status` |
| `ticker_listing` | `ticker` | `cnpj`, `share_class`, `market`, `listing_segment`, `is_active` |
| `financial_statement` | `cnpj, reference_date, version, type` | `received_at`, `link`, `is_current`, `cvm_code` |
| `statement_line` | `statement key, scope, account_code, period_order, period_start, period_end` | `description`, `value`, `scope` = consolidado ou individual |
| `share_count` | `statement key` | ON/PN integralizadas e em tesouraria |
| `daily_quote` | `ticker, session_date` | `close`, `volume`, `trade_count`, `quantity`, `specification`, `isin` |
| `benchmark_point` | `benchmark, point_date` | `value` |
| `sector_classification` | `issuer_code` | `economic_sector`, `subsector`, `segment`, `trading_name`, `listing_segment` |
| `data_import` | `id` | `source`, `file_name`, `sha256`, `imported_at`, `record_count`, `parser_version`, `result`, `error_message` |
| `import_run`, `import_run_source` | `id` | `status`, `started_at`, `finished_at`; fonte, resultado, mensagem |
| `download_validator` | `url` | `etag`, `last_modified` |
| `upload_preview` | `id` | `file_name`, `stored_path`, `detected_type`, `created_at` |

Tabelas de negócio usam **chave natural e não têm timestamp**: é o que torna REL-03 e UPL-11 comparáveis linha a linha.

---

## Error Handling Strategy

| Cenário | Tratamento | O usuário vê |
| --- | --- | --- |
| Coluna ausente, campo inválido | `Err` do parser, antes de qualquer escrita | `Layout do arquivo X mudou: coluna Y ausente` |
| ZIP corrompido, zip-slip, zip-bomb | `Err` do `ZipReader` | Mensagem específica; 422 no upload |
| Falha de rede ou 5xx depois das retentativas | Fonte `FAILED`; as outras continuam | Mensagem com link de upload |
| Falha na escrita | A transação desfaz tudo; `DataImport` com `FAILED` gravado fora dela | Erro por arquivo |
| Processo reiniciado no meio da execução | `failInterrupted()` no boot | Execução aparece como falha; nova execução liberada |
| Linha de demonstração sem documento no índice | `Err`: sem `receivedAt` não há point-in-time | Mensagem naming o documento |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| `$transaction` usa o timeout padrão de 5 s do Prisma | `apps/api/src/shared/infrastructure/prisma/transaction.ts:18` | Escrita de um ZIP anual aborta | Tarefa dedicada: timeout de 10 min e `maxWait` de 2 min, com teste |
| O adapter better-sqlite3 tem uma só conexão; o polling espera durante a escrita, e usar o cliente base dentro da transação trava até o timeout | `apps/api/src/shared/infrastructure/prisma/prisma.service.ts:45` | Tela lenta durante a escrita; deadlock em caso de erro de programação | Repositórios sempre via `client()`; gravação em lotes de 500; `DataImport` de falha só depois da transação; polling a cada 2 s, sem erro por demora |
| `DataImport` gravado dentro da transação desfeita perderia o registro da falha | `apps/api/src/shared/infrastructure/prisma/transaction.ts:12` | RF-ING-09 perde falhas | Sucesso entra na transação; falha é gravada depois dela |
| Upload de arquivo grande no parse da prévia | `POST uploads` | Request de cerca de 1 min no ZIP anual | App local; a linha mostra carregando; multer em disco, nunca em memória |
| Layout da planilha setorial é de 05/09/2025 | `sector-classification.parser.ts` | Pode ter mudado | RNF-CON-03 falha com mensagem clara em vez de gravar errado |
| `E0` não testa `prisma generate` com vários schemas de negócio | `apps/api/prisma/schema` | Migração ou client incoerente | A tarefa da migração tem teste de integração |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Upsert | SQL `INSERT ... ON CONFLICT` em lotes de 500 no repositório | Prisma não tem upsert em lote; sem regra de negócio no SQL |
| Versão vigente | Política no domínio; o repositório só grava `is_current` | patterns.md proíbe regra em SQL |
| Hash | SHA-256 do arquivo bruto; no CDI, do corpo JSON | Mesmo valor em download e upload |
| CDI e idempotência | Download incremental; CDI não passa por upload | RF-ING-07 cita "os mesmos arquivos"; a API do BCB não oferece arquivo. Exceção: o JSON salvo não é aceito |
| Proteção da prova de rede | Script `apps/api/scripts/real-import-proof.ts`, fora de `pnpm test` | testing.md proíbe rede nos testes |
