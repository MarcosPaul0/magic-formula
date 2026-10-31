# E1 — Ingestão de dados Specification

**Approved**: 2026-10-30 - user: "aprovado"

## Problem Statement

O sistema não tem dados. Sem as demonstrações da CVM, as cotações da B3 e os benchmarks na base local, as etapas E2 a E6 não têm o que calcular. A E1 cria o contexto `market-data`, que obtém esses arquivos oficiais e gratuitos por download ou upload e os grava de forma atômica, idempotente e auditável, preservando o `DT_RECEB` exigido pelo ranking point-in-time.

## Goals

- [ ] O botão "Atualizar dados" importa cadastro, FCA, 6 arquivos ITR/DFP, COTAHIST do ano e CDI a partir das fontes reais, sem erro.
- [ ] WEGE3 em 27/10/2026 = R$ 46,16 e conta 3.05 da WEG no 2T2026 = R$ 3.805.395 mil na base.
- [ ] O upload do mesmo arquivo gera base idêntica à do download, e RNF-CON-01, 02 e 03 têm testes.
- [ ] A tela `/dados` mostra a situação de cada dado e o histórico de importações.

## Out of Scope

| Feature | Reason |
| ------- | ------ |
| Facade pública de fundamentos e `TrailingTwelveMonthsCalculator` | Só têm consumidor na E2 (`screening`) |
| Regras de elegibilidade U1–U10 e uso dos setores | E2; a E1 só guarda os dados crus normalizados |
| Carga histórica desde 2011 | E6 (06 §E6) |
| RF-ING-08 (CSV genérico de indicadores) | E7 |
| CLI com nest-commander | Decisão do usuário: só botão + API |
| Download automático do Ibovespa e da planilha setorial | 02 §3 e §5 definem upload como modo padrão; RNF-CUS-01 limita as URLs às de 02 e AGENTS.md proíbe scraping |
| Selic meta (SGS 432) | RF-ING-05 pede só o CDI; nenhum requisito até a E6 consome a Selic |
| Backup antes da importação (RNF-CON-05) | E5 |
| Tabela de feriados da B3 | `review-calendar`, E4 |
| Configuração do agendamento pela interface | RF-CFG-02 é E4; aqui o ajuste é por env (backend-nestjs.md) |
| CI remota | AD-003 |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Disparo manual | Só o botão na tela e a API; sem CLI | RF-ING-01 CA1 aceita botão | y - user: "Só botão + API (Recomendado)" |
| Estado padrão do agendamento | Ligado; `MARKET_DATA_SCHEDULE_ENABLED=false` desliga | RF-ING-10 CA1 | y - user: "Ligado (Recomendado)" |
| Falha de uma fonte durante "Atualizar dados" | As demais continuam; o erro aparece por arquivo com link de upload | Cada arquivo é atômico (RNF-CON-01) | y - user: "Continua as demais (Recomendado)" |
| Conflito 02 ("usar só `ÚLTIMO`") × 03 §2.1 (`YTD(Y−1,q)` usa `PENÚLTIMO`) | DRE guarda `ÚLTIMO` e `PENÚLTIMO`; balanço guarda só `ÚLTIMO`; a linha de 02 é corrigida | 03 é normativo e a E2 depende do comparativo | y - user: "aprovado" |
| Anos de ITR/DFP | Ano corrente e 2 anteriores (6 arquivos) | RF-ING-01 é mais específico e cobre os "2 anos" do DoD | y - user: "aprovado" |
| Anos do COTAHIST | Só o arquivo anual do ano corrente na carga inicial | RF-ING-04 CA2 e DoD. Numa primeira carga em janeiro a E2 terá menos de 42 pregões até o usuário enviar o ano anterior por upload | y - user: "aprovado" |
| Ano do FCA | Ano corrente; se o arquivo não existir (404), usa o ano anterior | 02 §7; o FCA do ano só aparece depois do início do ano | y - user: "aprovado" |
| Início do CDI | 1º de janeiro de dois anos atrás; depois, o dia seguinte ao último ponto | "Data mais antiga necessária" na E1 é a do ITR/DFP mais antigo | y - user: "aprovado" |
| Unidade do CDI | Guardado como fração diária: `0.050788` % a.d. vira `0.00050788` | `Percentage` guarda fração (E0) | y - user: "aprovado" |
| Prova do CDI acumulado (RF-ING-05 CA1) | Compara o composto da série 12 com a série oficial SGS 4391 (set/2026: 1,0817% × 1,08%) | A calculadora do BCB é um formulário sem API; a 4391 é o mesmo dado oficial e dá prova determinística | y - user: "aprovado" |
| Classe do ticker | `Ações Ordinárias`→ON, `Ações Preferenciais`→PN, `Units`→UNIT, `Certificados de depósito de valores mobiliários` ou texto com "BDR"→BDR; os demais valores são ignorados | RF-ING-03; a CVM não usa a palavra BDR em todas as linhas | y - user: "aprovado" |
| Lixo no FCA (`NÃO HÁ`, `N/A`, `0000`) | Código fora de `^[A-Z][A-Z0-9]{2}[A-Z][0-9]{1,2}B?$`, depois de passar para maiúsculas, é ignorado e contado como alerta; a importação continua | Dado real de 2026 tem esses valores; rejeitar o arquivo impediria o uso | y - user: "aprovado" |
| CNPJ repetido no cadastro | Filtrar `TP_MERC = BOLSA` antes de gravar | Arquivo real: 2.678 linhas, 140 CNPJs repetidos entre mercados, 495 linhas `BOLSA` com CNPJ único | y - user: "aprovado" |
| Dia útil sem COTAHIST (404) | Tratado como dia sem pregão, sem falha | Não há feriados até a E4 | y - user: "aprovado" |
| Contagem de "5 pregões" no alerta | Conta dias de segunda a sexta desde o último pregão | Não há feriados até a E4 | y - user: "aprovado" |
| Prazo CVM no alerta | Datas de 02: 31/03, 15/05, 14/08 e 14/11; alerta quando a última passou e não há importação de ITR/DFP concluída depois dela | RF-ING-09 CA1 | y - user: "aprovado" |
| Upload de arquivo mais antigo que o da base | Cadastro e FCA: a última importação vence. Demonstrações e cotações: upsert pela chave natural | Reimportar um arquivo antigo não é fluxo normal; a prévia mostra o período | y - user: "aprovado" |
| Arquivos em `data/raw/` | Guarda o último de cada nome. Prévias não confirmadas são apagadas depois de 24 h | backend-nestjs.md exige salvar; 3 anos de ZIP não precisam acumular versões | y - user: "aprovado" |
| Execução da atualização | Em segundo plano: `202` com o ID da execução e a tela consulta o andamento. Só uma execução por vez; a segunda recebe `409` | Baixar e importar leva minutos, mais que um request HTTP | y - user: "aprovado" |
| Tela de importação e tela "Dados" | Uma só rota, `/dados` | frontend-react.md lista só `/dados`; a feature `data-import` cobre RF-ING-07/09 | y - user: "aprovado" |
| Alcance do DoD com rede real | Prova manual registrada em `verification.md`, sobre um banco temporário. A suíte de testes usa só fixtures | testing.md proíbe rede nos testes; `data/app.db` não é alterado | y - user: "aprovado" |
| Horários do agendamento | Fuso `America/Sao_Paulo`: cotações seg–sex 21h30; CDI diário 21h45; demonstrações, cadastro e FCA sábado 06h; reforço diário às 06h nos 15 dias depois de cada prazo CVM. Cada cron é configurável por env | RF-ING-10 define só "após as 21h" e "semanais" | y - user: "aprovado" |
| Limites do ZIP (RNF-SEG-03) | 600 MB por upload, 2 GB descompactados por arquivo ZIP, taxa máxima de 200:1 por entrada | ZIP real tem 20 MB → 505 MB (cerca de 25:1) | y - user: "aprovado" |
| Dependências de runtime | Só as já previstas na ADR-0001: `yauzl`, `iconv-lite`, `csv-parse`, `p-retry`, `@nestjs/schedule`, `exceljs`, `@tanstack/react-query`, `sonner`. O `multer` já vem com `@nestjs/platform-express` | AGENTS.md pede confirmação para dependência nova; aprovar esta spec confirma a lista | y - user: "aprovado" |
| Branch | `feat/market-data-ingestao`, só local | AGENTS.md; o repositório não tem remote | y - user: "aprovado" |

**Correção durante a execução (2026-10-30):** o padrão original de FCA-04, `^[A-Z]{4}[0-9]{1,2}$`, descartava tickers reais como `B3SA3`, `EQMA3B` e `tgma3`. O novo padrão foi conferido com o FCA 2026 e continua rejeitando `NÃO HÁ`, `N/A` e `0000`. Ajuste do agente, a confirmar pelo usuário no relatório final.

**Open questions:** none - all resolved or logged above (required before the spec is confirmed).

---

## User Stories

### P1: Demonstrações financeiras da CVM ⭐ MVP

**User Story**: Como investidor, quero os ITR e DFP na base local com data de entrega e versões para que o ranking use só o que já era público na data-base.

**Why P1**: RF-ING-01; base de EBIT LTM, ROC e EY.

**Acceptance Criteria**:

1. WHEN a ITR or DFP ZIP is imported THEN the system SHALL store each document from the index file with `cnpj`, `referenceDate`, `version`, `receivedAt`, document type and link <!-- STM-01 -->
2. WHEN a statement line has `ESCALA_MOEDA = MIL` THEN the system SHALL store its value multiplied by 1000, as canonical decimal `TEXT`, and WHEN it has `UNIDADE` THEN the system SHALL store it unchanged <!-- STM-02 -->
3. WHEN the WEG ITR fixture is imported THEN the consolidated line `3.05` from 2026-01-01 to 2026-06-30 with order `ÚLTIMO` SHALL equal `3805395000` <!-- STM-03 -->
4. WHEN a document has several versions THEN the system SHALL keep every version with its own `receivedAt` and SHALL mark only the highest as current <!-- STM-04 -->
5. WHEN a later file brings a new version of a stored document THEN the system SHALL mark the new version as current and SHALL keep the previous one <!-- STM-05 -->
6. The system SHALL store from DRE, BPA and BPP, consolidated and individual, only the accounts `3.05`, `3.11`, `3.11.01`, `1`, `1.01`, `1.01.01`, `1.01.02`, `1.02.03`, `1.02.04`, `2.01`, `2.01.04`, `2.02.01`, `2.03`, `2.03.09` and the sub-accounts of `2.01.05` and `2.02.02` whose description contains "Arrendamento" <!-- STM-06 -->
7. WHEN a DRE line is imported THEN the system SHALL keep both `ÚLTIMO` and `PENÚLTIMO` with `periodStart` and `periodEnd`, so the quarter and the year-to-date lines stay distinct <!-- STM-07 -->
8. WHEN a BPA or BPP line has order `PENÚLTIMO` THEN the system SHALL discard it <!-- STM-08 -->
9. WHEN `composicao_capital` is imported THEN the system SHALL store common and preferred shares, paid-in and treasury, per document version <!-- STM-09 -->
10. WHEN a DFP ZIP is imported THEN the system SHALL apply the same rules and record the document type as `ANNUAL`, and an ITR as `QUARTERLY` <!-- STM-10 -->
11. IF a line carries a `MOEDA` other than `REAL` or an unknown `ESCALA_MOEDA` THEN the system SHALL reject the file with a message naming the value and SHALL write nothing <!-- STM-11 -->

**Independent Test**: importar a fixture ITR da WEG e consultar a linha 3.05 no banco.

---

### P1: Cadastro e tickers ⭐ MVP

**User Story**: Como investidor, quero as empresas ligadas a seus tickers para que cotação e demonstração se encontrem.

**Why P1**: RF-ING-02 e RF-ING-03; a E2 filtra por empresa e classe.

**Acceptance Criteria**:

1. WHEN `cad_cia_aberta.csv` is imported THEN the system SHALL store one company for each line with `TP_MERC = BOLSA`, including cancelled ones, with CNPJ, CVM code, names, `SETOR_ATIV`, `SIT` and `SIT_EMISSOR` <!-- CAD-01 -->
2. WHEN a line has `TP_MERC` other than `BOLSA` THEN the system SHALL NOT store it <!-- CAD-02 -->
3. WHEN the FCA ZIP is imported THEN `WEGE3` SHALL be linked to CNPJ `84.429.695/0001-11` with class ON and segment Novo Mercado <!-- FCA-01 -->
4. WHEN a security has `Data_Fim_Negociacao` filled THEN the system SHALL store its ticker as inactive <!-- FCA-02 -->
5. WHEN a company has several versions in the FCA file THEN the system SHALL use only its highest `Versao` <!-- FCA-03 -->
6. IF `Codigo_Negociacao`, once upper-cased, does not match `^[A-Z][A-Z0-9]{2}[A-Z][0-9]{1,2}B?$` or the security is outside the ON, PN, UNIT and BDR classes THEN the system SHALL skip the line, and only a malformed code on one of those classes SHALL add to the warning count <!-- FCA-04 -->
7. The `Cnpj` and `Ticker` value objects SHALL live in `@mf/shared-kernel` and reject malformed values with a `Result` error <!-- FCA-05 -->
8. WHEN a newer FCA is imported THEN the system SHALL replace the stored tickers of each company present in the file, and SHALL keep the tickers of companies absent from it <!-- FCA-06 -->

**Independent Test**: importar as fixtures e consultar o WEGE3.

---

### P1: Cotações da B3 ⭐ MVP

**User Story**: Como investidor, quero os fechamentos oficiais de cada pregão para calcular valor de mercado e liquidez.

**Why P1**: RF-ING-04; DoD da E1.

**Acceptance Criteria**:

1. WHEN the reduced `COTAHIST_D27102026.ZIP` fixture is imported THEN WEGE3 on 2026-10-27 SHALL have close `46.16` and volume `1003920441` <!-- COT-01 -->
2. The parser SHALL keep only records with `TIPREG = 01`, `TPMERC = 010` and `CODBDI = 02` <!-- COT-02 -->
3. WHEN `FATCOT` is greater than 1 THEN the close SHALL equal `PREULT / FATCOT` <!-- COT-03 -->
4. The system SHALL store close, volume, trade count, quantity, `ESPECI` and ISIN per ticker and session <!-- COT-04 -->
5. WHEN yearly, monthly and daily COTAHIST files are imported THEN the system SHALL accept all three with the same parser <!-- COT-05 -->
6. WHEN a session already stored is imported again THEN the system SHALL end with one row per ticker and session <!-- COT-06 -->
7. WHILE no quote exists, WHEN an update runs THEN the system SHALL download the yearly file of the current year <!-- COT-07 -->
8. WHILE quotes exist, WHEN an update runs THEN the system SHALL download the daily file of each weekday after the last stored session, up to the current date <!-- COT-08 -->
9. IF a daily file returns 404 THEN the system SHALL treat that day as without trading and continue <!-- COT-09 -->

**Independent Test**: importar a fixture e consultar WEGE3 em 27/10/2026.

---

### P1: Benchmarks ⭐ MVP

**User Story**: Como investidor, quero CDI e Ibovespa na base para comparar a carteira com o mercado e com a renda fixa.

**Why P1**: RF-ING-05 e RF-ING-06.

**Acceptance Criteria**:

1. WHEN the CDI is updated THEN the system SHALL request SGS series 12 in windows of at most 10 years each <!-- BEN-01 -->
2. WHEN the CDI is stored THEN each point SHALL hold the daily rate as a decimal fraction <!-- BEN-02 -->
3. WHEN the stored points of September 2026 are compounded THEN the result SHALL differ by at most 0.01 percentage point from the official SGS 4391 value of 1.08% <!-- BEN-03 -->
4. WHEN the real `IBOV - 2025` CSV is imported THEN the system SHALL store exactly 250 closes, one per session of that year, and SHALL read `131.147,29` in the April 1st cell as `131147.29` <!-- BEN-04 -->
5. The Ibovespa parser SHALL ignore lines whose first cell is not a day from 1 to 31, such as `MÍNIMO` <!-- BEN-05 -->
6. IF a cell holds a date that does not exist THEN the system SHALL reject the file with a message naming the day and month <!-- BEN-06 -->
7. WHEN benchmark data already stored is imported again THEN the system SHALL end with one point per benchmark and date <!-- BEN-07 -->

**Independent Test**: importar a fixture do Ibovespa e contar os pontos.

---

### P1: Classificação setorial da B3 ⭐ MVP

**User Story**: Como investidor, quero enviar a planilha setorial para que a E2 use a fonte preferencial de exclusão por setor.

**Why P1**: RF-ING-07 inclui a planilha entre os arquivos aceitos.

**Acceptance Criteria**:

1. WHEN the B3 sector ZIP or XLSX is imported THEN the system SHALL store economic sector, subsector, segment, trading name, issuer code and listing segment for each issuer <!-- SET-01 -->
2. WHEN a row leaves sector, subsector or segment blank THEN the system SHALL inherit the value from the previous row <!-- SET-02 -->
3. WHEN a repeated header row appears inside the sheet THEN the system SHALL skip it <!-- SET-03 -->
4. WHEN the file is imported THEN the classification SHALL replace the previous one entirely <!-- SET-04 -->
5. IF the sector sheet has no issuer rows THEN the system SHALL reject it with a layout message and keep the stored classification <!-- SET-05 -->

**Independent Test**: importar a fixture e consultar o setor de `PETR`.

---

### P1: Importação confiável ⭐ MVP

**User Story**: Como investidor, quero que uma importação nunca deixe a base pela metade e possa ser repetida sem risco.

**Why P1**: RNF-CON-01, 02 e 03; DoD da E1.

**Acceptance Criteria**:

1. IF an import fails at any point THEN the system SHALL leave every business table exactly as it was before the import <!-- REL-01 -->
2. WHEN a file with a SHA-256 already imported successfully is imported again THEN the system SHALL write no business data and SHALL record the import as `SKIPPED` <!-- REL-02 -->
3. WHEN a file is imported twice with the hash record removed between runs THEN all business tables SHALL have identical content after both runs <!-- REL-03 -->
4. IF a CSV lacks an expected column THEN the system SHALL fail with `Layout do arquivo <arquivo> mudou: coluna <coluna> ausente` and SHALL write nothing <!-- REL-04 -->
5. IF a COTAHIST `01` record does not have 245 characters or a key field is not valid THEN the system SHALL fail with `Layout do arquivo <arquivo> mudou: campo <campo> inválido` and SHALL write nothing <!-- REL-05 -->
6. The parsers SHALL decode CVM, B3 and Ibovespa files as Latin-1 and store accented text correctly in UTF-8 <!-- REL-06 -->
7. The system SHALL read CSV and TXT entries as streams, without loading a whole entry into memory <!-- REL-07 -->
8. WHEN any import starts or ends THEN the system SHALL write a structured log with file, record count and duration <!-- REL-08 -->

**Independent Test**: fazer a última linha de uma fixture falhar e comparar as tabelas antes e depois.

---

### P1: Download automático ⭐ MVP

**User Story**: Como investidor, quero atualizar tudo com um botão, sem baixar arquivo à mão.

**Why P1**: RF-ING-01, 02, 03, 04 e 05; RNF-LEG-03 e RNF-CON-04.

**Acceptance Criteria**:

1. WHEN `POST /api/v1/data-imports/updates` is called THEN the system SHALL respond 202 with the run ID and process the cadastre, the FCA, the 6 ITR/DFP files, COTAHIST and CDI in the background <!-- DL-01 -->
2. WHILE a run is in progress, WHEN another update is requested THEN the system SHALL respond 409 with code `MARKET_DATA_UPDATE_CONFLICT` <!-- DL-02 -->
3. WHEN a file was downloaded before THEN the request SHALL send the stored `ETag` as `If-None-Match` and `Last-Modified` as `If-Modified-Since` <!-- DL-03 -->
4. WHEN the server responds 304 THEN the system SHALL NOT import the file and SHALL record the source as `NOT_MODIFIED` <!-- DL-04 -->
5. The downloader SHALL send `User-Agent: magic-formula/<version>` on every request <!-- DL-05 -->
6. The downloader SHALL wait at least 1 second between requests to the same host <!-- DL-06 -->
7. IF a request times out or returns 5xx THEN the downloader SHALL retry up to 3 times with exponential backoff <!-- DL-07 -->
8. IF a request returns 4xx other than a tolerated 404 THEN the downloader SHALL fail without retrying <!-- DL-08 -->
9. IF one source fails THEN the system SHALL continue with the others and SHALL report that source as failed with a pt-BR message and its upload link <!-- DL-09 -->
10. The system SHALL contact only the hosts listed in `02-fontes-de-dados.md`: `dados.cvm.gov.br`, `bvmf.bmfbovespa.com.br` and `api.bcb.gov.br` <!-- DL-10 -->
11. IF the process restarts during a run THEN the system SHALL mark that run as failed at boot, allowing a new one <!-- DL-11 -->
12. IF an unexpected failure interrupts a run THEN the system SHALL mark the run as failed so a new update is accepted <!-- DL-12 -->
13. IF a redirect changes the protocol or host THEN the downloader SHALL fail without contacting the target <!-- DL-13 -->
14. WHEN a daily COTAHIST import fails THEN the system SHALL delete the files downloaded for later days <!-- DL-14 -->

**Independent Test**: com um servidor HTTP fake, rodar a atualização duas vezes e ver `NOT_MODIFIED` na segunda.

---

### P1: Upload manual com prévia ⭐ MVP

**User Story**: Como investidor, quero enviar os arquivos oficiais pela tela quando a fonte estiver fora do ar.

**Why P1**: RF-ING-07 e RNF-SEG-03; contingência de todo o fluxo.

**Acceptance Criteria**:

1. The `/dados` screen SHALL show the step-by-step from `02 §7` with clickable links that open in a new tab <!-- UPL-01 -->
2. WHEN the user drops files on the upload area or selects them through its control THEN the screen SHALL send each file and show a preview row for it <!-- UPL-02 -->
3. WHEN `POST /api/v1/data-imports/uploads` receives a file THEN the system SHALL detect its type from name and content and SHALL respond with type, covered period, company or ticker count and validation warnings, writing no business data <!-- UPL-03 -->
4. WHEN the user uses "Confirmar importação" THEN the system SHALL import the valid files of the preview and the screen SHALL show the result per file <!-- UPL-04 -->
5. WHEN the user uses "Remover" on a preview row THEN the screen SHALL remove that row and the system SHALL delete the stored upload <!-- UPL-05 -->
6. IF the file name and the content point to different types THEN the system SHALL reject it with a message naming both <!-- UPL-06 -->
7. IF a ZIP is corrupted, the layout is unknown or the encoding is invalid THEN the system SHALL reject it with a specific pt-BR message and leave the business tables unchanged <!-- UPL-07 -->
8. IF a file exceeds 600 MB THEN the system SHALL respond 413 <!-- UPL-08 -->
9. IF a ZIP entry path escapes the target or is absolute THEN the system SHALL reject the file <!-- UPL-09 -->
10. IF a ZIP exceeds 2 GB uncompressed or an entry exceeds a 200:1 ratio THEN the system SHALL stop reading and reject the file <!-- UPL-10 -->
11. WHEN the same file is imported by upload and by download on two empty databases THEN all business tables SHALL have identical content <!-- UPL-11 -->
12. WHEN a preview has not been confirmed for 24 hours THEN the system SHALL delete its stored file and the preview SHALL no longer be confirmable <!-- UPL-12 -->
13. IF a preview ID is unknown or expired THEN confirmation SHALL respond 404 with code `MARKET_DATA_PREVIEW_NOT_FOUND` <!-- UPL-13 -->
14. IF the file name exceeds 255 characters or has no usable base name THEN the system SHALL respond 422 and SHALL store nothing <!-- UPL-14 -->

**Independent Test**: enviar a fixture pela tela, ver a prévia e confirmar.

---

### P1: Tela "Dados" e registro de importações ⭐ MVP

**User Story**: Como investidor, quero ver de quando são os dados e o que foi importado para saber se posso confiar no ranking.

**Why P1**: RF-ING-09.

**Acceptance Criteria**:

1. WHEN any import ends or is skipped THEN the system SHALL record source, file name, SHA-256, date and time, record count, parser version and result <!-- REG-01 -->
2. WHEN the user opens `/dados` THEN the screen SHALL show the last session, the last ITR/DFP received and the last cadastre import date in `DD/MM/AAAA` <!-- REG-02 -->
3. WHEN the last session is more than 5 weekdays old THEN the screen SHALL show the alert for quotes <!-- REG-03 -->
4. WHEN the latest CVM deadline has passed with no statement import completed after it THEN the screen SHALL show the alert for statements <!-- REG-04 -->
5. WHEN the database has no data THEN the screen SHALL show an empty state pointing to "Atualizar dados" and upload <!-- REG-05 -->
6. WHILE the status is loading the screen SHALL show a skeleton <!-- REG-06 -->
7. IF the status request fails THEN the screen SHALL show an error state with a "Tentar novamente" control that repeats the request <!-- REG-07 -->
8. WHEN the user uses "Atualizar dados" THEN the screen SHALL disable the button, show progress per source until the run ends and refresh the status <!-- REG-08 -->
9. IF an update source fails THEN the screen SHALL show its message and a link to the upload steps <!-- REG-09 -->
10. The screen SHALL list import history newest first, in pages of 20, with "Anterior" and "Próxima" controls <!-- REG-10 -->
11. The sidebar SHALL include a "Dados" item that opens `/dados` <!-- REG-11 -->
12. The screen SHALL work at 360 px wide with no horizontal page scroll, and only the history table SHALL scroll sideways <!-- REG-12 -->

**Independent Test**: abrir `/dados` com a API simulada em cada estado.

---

### P2: Agendamento

**User Story**: Como investidor, quero os dados atualizados sozinhos enquanto o app estiver no ar.

**Why P2**: RF-ING-10 tem prioridade S.

**Acceptance Criteria**:

1. WHERE the schedule is enabled the system SHALL run quotes at 21:30 on weekdays, CDI at 21:45 daily and CVM files at 06:00 on Saturdays, in `America/Sao_Paulo` <!-- SCH-01 -->
2. WHERE the schedule is enabled, WHEN a date falls within the 15 days after a CVM deadline THEN the system SHALL also run the CVM files at 06:00 that day <!-- SCH-02 -->
3. WHEN `MARKET_DATA_SCHEDULE_ENABLED=false` THEN the system SHALL register no market-data job <!-- SCH-03 -->
4. WHERE a cron env variable is set the system SHALL use its expression instead of the default <!-- SCH-04 -->
5. IF a cron env variable is invalid THEN the application SHALL refuse to boot with a message naming the variable <!-- SCH-05 -->
6. WHILE a run is in progress, WHEN a job fires THEN the system SHALL skip it and log the skip <!-- SCH-06 -->

**Independent Test**: acionar os jobs com relógio controlado e ver as fontes chamadas.

---

### P2: Desempenho

**User Story**: Como investidor, quero uma importação do ZIP anual sem travar a máquina.

**Why P2**: RNF-DES-02 tem prioridade S.

**Acceptance Criteria**:

1. WHEN the real 2026 ITR ZIP is imported THEN the system SHALL finish in at most 3 minutes with peak memory of at most 1.5 GB, measured once and recorded in `verification.md` <!-- PERF-01 -->

**Independent Test**: rodar a prova manual com `/usr/bin/time -v`.

---

### P1: Fechamento da etapa ⭐ MVP

**User Story**: Como desenvolvedor, quero a E1 provada e documentada para que a E2 comece sobre dados confiáveis.

**Why P1**: DoD da E1 e RNF-MAN-05, RNF-QUA-03.

**Acceptance Criteria**:

1. The repository SHALL hold reduced real CVM, COTAHIST, Ibovespa and sector fixtures under `apps/api/test/fixtures/`, and no test SHALL use the network <!-- END-01 -->
2. WHEN the manual proof runs against the real sources on a temporary database THEN the full import SHALL end without a failed source, and WEGE3 and account 3.05 SHALL hold the DoD values, recorded in `verification.md` <!-- END-02 -->
3. WHEN the E1 ends THEN `07-rastreabilidade.md` SHALL mark RF-ING-01 to 07, 09 and 10 as `Implementado` and the README SHALL explain how to import data <!-- END-03 -->
4. The line "Usar só `ÚLTIMO`" in `02-fontes-de-dados.md` SHALL be corrected to reflect 03 §2.1 <!-- END-04 -->
5. A Playwright test SHALL cover uploading a fixture on `/dados`, confirming it and seeing the result in the history <!-- END-05 -->
6. The `market-data` tables SHALL be created by a versioned migration in `prisma/schema/market-data.prisma`, with the prefix `market_data_` <!-- END-06 -->

**Independent Test**: `pnpm verify`, `pnpm --filter api test:int` e `pnpm --filter e2e test`.

---

## Edge Cases

- IF a ZIP lacks an expected internal file THEN the system SHALL reject it with `Layout do arquivo <arquivo> mudou: coluna <arquivo interno> ausente` semantics, covered by REL-04.
- IF a statement line references a document missing from the index file THEN the system SHALL fail the import, because without `receivedAt` the point-in-time rule cannot hold; covered by REL-01.
- WHEN a CVM CNPJ appears in a statement but not in the cadastre THEN the system SHALL store the statement, because cadastre and statements arrive in any order.
- WHEN a CSV ends with an empty last line THEN the parser SHALL ignore it.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| STM-01 | P1: Demonstrações (RF-ING-01) | Execute | Implementing |
| STM-02 | P1: Demonstrações (RF-ING-01 CA3) | Execute | Implementing |
| STM-03 | P1: Demonstrações (DoD) | Execute | Implementing |
| STM-04 | P1: Demonstrações (RF-ING-01 CA3) | Execute | Implementing |
| STM-05 | P1: Demonstrações (RF-ING-01 CA3) | Execute | Implementing |
| STM-06 | P1: Demonstrações (RNF-DES-02) | Execute | Implementing |
| STM-07 | P1: Demonstrações (03 §2.1) | Execute | Implementing |
| STM-08 | P1: Demonstrações (02 §1) | Execute | Implementing |
| STM-09 | P1: Demonstrações (RF-ING-01) | Execute | Implementing |
| STM-10 | P1: Demonstrações (RF-ING-01) | Execute | Implementing |
| STM-11 | P1: Demonstrações (RNF-CON-03) | Execute | Implementing |
| CAD-01 | P1: Cadastro (RF-ING-02 CA1) | Execute | Implementing |
| CAD-02 | P1: Cadastro (RF-ING-02) | Execute | Implementing |
| FCA-01 | P1: Cadastro (RF-ING-03 CA1) | Execute | Implementing |
| FCA-02 | P1: Cadastro (RF-ING-03 CA2) | Execute | Implementing |
| FCA-03 | P1: Cadastro (RF-ING-03) | Execute | Implementing |
| FCA-04 | P1: Cadastro (RF-ING-03) | Execute | Implementing |
| FCA-05 | P1: Cadastro (ADR-0001 §4) | Execute | Implementing |
| FCA-06 | P1: Cadastro (Verifier E1) | Execute | Implementing |
| COT-01 | P1: Cotações (RF-ING-04 CA1) | Execute | Implementing |
| COT-02 | P1: Cotações (RF-ING-04) | Execute | Implementing |
| COT-03 | P1: Cotações (RF-ING-04) | Execute | Implementing |
| COT-04 | P1: Cotações (RF-ING-04) | Execute | Implementing |
| COT-05 | P1: Cotações (RF-ING-04) | Execute | Implementing |
| COT-06 | P1: Cotações (RF-ING-04 CA3) | Execute | Implementing |
| COT-07 | P1: Cotações (RF-ING-04 CA2) | Execute | Implementing |
| COT-08 | P1: Cotações (RF-ING-04 CA2) | Execute | Implementing |
| COT-09 | P1: Cotações (RF-ING-04 CA2) | Execute | Implementing |
| BEN-01 | P1: Benchmarks (RF-ING-05) | Execute | Implementing |
| BEN-02 | P1: Benchmarks (RF-ING-05) | Execute | Implementing |
| BEN-03 | P1: Benchmarks (RF-ING-05 CA1) | Execute | Implementing |
| BEN-04 | P1: Benchmarks (RF-ING-06 CA1) | Execute | Implementing |
| BEN-05 | P1: Benchmarks (RF-ING-06) | Execute | Implementing |
| BEN-06 | P1: Benchmarks (RNF-CON-03) | Execute | Implementing |
| BEN-07 | P1: Benchmarks (RNF-CON-02) | Execute | Implementing |
| SET-01 | P1: Setorial (RF-ING-07) | Execute | Implementing |
| SET-02 | P1: Setorial (RF-ING-07) | Execute | Implementing |
| SET-03 | P1: Setorial (RF-ING-07) | Execute | Implementing |
| SET-04 | P1: Setorial (RF-ING-07) | Execute | Implementing |
| SET-05 | P1: Setorial (Verifier E1) | Execute | Implementing |
| REL-01 | P1: Confiável (RNF-CON-01) | Execute | Implementing |
| REL-02 | P1: Confiável (RNF-CON-02) | Execute | Implementing |
| REL-03 | P1: Confiável (RNF-CON-02) | Execute | Implementing |
| REL-04 | P1: Confiável (RNF-CON-03) | Execute | Implementing |
| REL-05 | P1: Confiável (RNF-CON-03) | Execute | Implementing |
| REL-06 | P1: Confiável (RNF-POR-02) | Execute | Implementing |
| REL-07 | P1: Confiável (RNF-DES-02) | Execute | Implementing |
| REL-08 | P1: Confiável (RNF-MAN-04) | Execute | Implementing |
| DL-01 | P1: Download (RF-ING-01 CA1) | Execute | Implementing |
| DL-02 | P1: Download | Execute | Implementing |
| DL-03 | P1: Download (RF-ING-01 CA2) | Execute | Implementing |
| DL-04 | P1: Download (RF-ING-01 CA2) | Execute | Implementing |
| DL-05 | P1: Download (RNF-LEG-03) | Execute | Implementing |
| DL-06 | P1: Download (RNF-LEG-03) | Execute | Implementing |
| DL-07 | P1: Download (RNF-CON-04) | Execute | Implementing |
| DL-08 | P1: Download (RNF-CON-04) | Execute | Implementing |
| DL-09 | P1: Download (RF-ING-01 CA4) | Execute | Implementing |
| DL-10 | P1: Download (RNF-CUS-01) | Execute | Implementing |
| DL-11 | P1: Download | Execute | Implementing |
| DL-12 | P1: Download (Verifier E1) | Execute | Implementing |
| DL-13 | P1: Download (Verifier E1) | Execute | Implementing |
| DL-14 | P1: Download (Verifier E1) | Execute | Implementing |
| UPL-01 | P1: Upload (RF-ING-07 CA1) | Execute | Implementing |
| UPL-02 | P1: Upload (RF-ING-07) | Execute | Implementing |
| UPL-03 | P1: Upload (RF-ING-07 CA2) | Execute | Implementing |
| UPL-04 | P1: Upload (RF-ING-07) | Execute | Implementing |
| UPL-05 | P1: Upload (RF-ING-07) | Execute | Implementing |
| UPL-06 | P1: Upload (RF-ING-07) | Execute | Implementing |
| UPL-07 | P1: Upload (RF-ING-07 CA3) | Execute | Implementing |
| UPL-08 | P1: Upload (RNF-SEG-03) | Execute | Implementing |
| UPL-09 | P1: Upload (RNF-SEG-03) | Execute | Implementing |
| UPL-10 | P1: Upload (RNF-SEG-03) | Execute | Implementing |
| UPL-11 | P1: Upload (RF-ING-07 CA4) | Execute | Implementing |
| UPL-12 | P1: Upload | Execute | Implementing |
| UPL-13 | P1: Upload | Execute | Implementing |
| UPL-14 | P1: Upload (Verifier E1) | Execute | Implementing |
| REG-01 | P1: Tela Dados (RF-ING-09) | Execute | Implementing |
| REG-02 | P1: Tela Dados (RF-ING-09 CA1) | Execute | Implementing |
| REG-03 | P1: Tela Dados (RF-ING-09 CA1) | Execute | Implementing |
| REG-04 | P1: Tela Dados (RF-ING-09 CA1) | Execute | Implementing |
| REG-05 | P1: Tela Dados | Execute | Implementing |
| REG-06 | P1: Tela Dados | Execute | Implementing |
| REG-07 | P1: Tela Dados | Execute | Implementing |
| REG-08 | P1: Tela Dados (RF-ING-01 CA1) | Execute | Implementing |
| REG-09 | P1: Tela Dados (RF-ING-01 CA4) | Execute | Implementing |
| REG-10 | P1: Tela Dados (RF-ING-09) | Execute | Implementing |
| REG-11 | P1: Tela Dados | Execute | Implementing |
| REG-12 | P1: Tela Dados | Execute | Implementing |
| SCH-01 | P2: Agendamento (RF-ING-10) | Execute | Implementing |
| SCH-02 | P2: Agendamento (RF-ING-10) | Execute | Implementing |
| SCH-03 | P2: Agendamento (RF-ING-10 CA1) | Execute | Implementing |
| SCH-04 | P2: Agendamento (RF-ING-10 CA1) | Execute | Implementing |
| SCH-05 | P2: Agendamento (RF-ING-10 CA1) | Execute | Implementing |
| SCH-06 | P2: Agendamento | Execute | Implementing |
| PERF-01 | P2: Desempenho (RNF-DES-02) | Execute | Implementing |
| END-01 | P1: Fechamento (RNF-QUA-03) | Execute | Implementing |
| END-02 | P1: Fechamento (DoD) | Execute | Implementing |
| END-03 | P1: Fechamento (RNF-MAN-05) | Execute | Implementing |
| END-04 | P1: Fechamento | Execute | Implementing |
| END-05 | P1: Fechamento (testing.md) | Execute | Implementing |
| END-06 | P1: Fechamento (RNF-MAN-03) | Execute | Implementing |

**ID format:** `[CATEGORY]-[NUMBER]`

**Status values:** Pending → In Design → In Tasks → Implementing → Verified

**Coverage:** 101 total, 101 mapped to tasks, 0 unmapped

---

## Sources

- `docs/requisitos/06-etapas-de-implementacao.md` §E1 - entregáveis, modelo de dados mínimo e DoD
- `docs/requisitos/04-requisitos-funcionais.md` - RF-ING-01 a 07, 09 e 10
- `docs/requisitos/05-requisitos-nao-funcionais.md` - RNF-CUS-01, LEG-03, DES-02, CON-01 a 04, SEG-03, MAN-04, QUA-03, POR-02
- `docs/requisitos/02-fontes-de-dados.md` - URLs e layouts
- `docs/requisitos/03-especificacao-dos-calculos.md` §2 - contas necessárias e uso de `PENÚLTIMO`
- `docs/adr/0001-stack-tecnologica.md` - bibliotecas
- `.claude/rules/*.md` - estrutura, camadas, ingestão e tela
- `.claude/skills/design-system/DESIGN-coinbase.md` - tokens visuais (sem capturas; layout a critério do builder)
- Arquivos reais baixados em 2026-10-30: cadastro, FCA 2026, ITR 2026, COTAHIST 27/10/2026, SGS 12 e 4391, IBOV 2025 e `ClassifSetorial.zip` de 05/09/2025 - confirmam layouts, cabeçalhos ETag/Last-Modified e as anomalias tratadas acima

---

## Success Criteria

- [ ] DoD da E1 cumprido e registrado em `verification.md`, com a prova sobre as fontes reais.
- [ ] `pnpm verify`, `pnpm --filter api test:int` e `pnpm --filter e2e test` passam.
- [ ] Domínio de `market-data` e `@mf/shared-kernel` com cobertura ≥ 90%.
- [ ] Um usuário sem nada na base chega aos dados completos pelo botão ou pelo upload em `/dados`.
