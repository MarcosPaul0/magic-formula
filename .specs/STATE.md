# State

## Decisions

### AD-001
- **Decision**: Versões fixadas na E0 seguem as majors da ADR-0001, não a tag `latest` do npm: NestJS 11.x (11.2.8), React Router 7.x (7.18.5), ESLint 9.x (9.39.5), TypeScript 6.0.x (6.0.3), Prisma 7.x (7.10.1) com `@prisma/adapter-better-sqlite3`; demais na última estável (Vite 8, Vitest 5, React 19.3, Tailwind 4.3, Zod 4, Turborepo 2).
- **Reason**: Em 2026-10-28 a `latest` é NestJS 12 (nestjs-zod só suporta até 11), TypeScript 7 (typescript-eslint exige `<6.1`), Prisma 8 é RC e React Router 8 / ESLint 10 trocam a major da ADR. Trocar a stack exige ADR (RNF-MAN-02).
- **Trade-off**: Fica uma major atrás em Nest/RR/ESLint/TS; upgrade futuro precisa de ADR.
- **Scope**: monorepo inteiro.
- **Date**: 2026-10-28
- **Status**: active

### AD-002
- **Decision**: Monorepo 100% ESM (`"type": "module"`, `module`/`moduleResolution` `NodeNext` na API e nos pacotes, `Bundler` na web). Os pacotes `@mf/*` compilam com `tsc` para `dist/` e exportam `dist` via `exports`; o Turborepo builda dependências antes (`dependsOn: ["^build"]`).
- **Reason**: O client gerado pelo Prisma 7 é ESM, a web (Vite) consome ESM, e pacotes compilados funcionam igual para Nest (`tsc`), Vite e Vitest sem transpilar `node_modules`.
- **Trade-off**: Imports relativos com extensão `.js`; `dev` precisa de `tsc --watch` nos pacotes.
- **Scope**: `apps/*`, `packages/*`.
- **Date**: 2026-10-28
- **Status**: active

### AD-003
- **Decision**: A CI remota fica fora por enquanto (user: "sem ci por hora"). "A CI passa", no DoD da E0, não bloqueia a etapa; vale `pnpm verify` local. `.github/workflows/ci.yml` continua no repositório, sem nunca ter rodado.
- **Reason**: O repositório não tem remote.
- **Trade-off**: Nada garante os gates fora da máquina local, e o workflow segue sem prova de execução real.
- **Scope**: monorepo inteiro.
- **Date**: 2026-10-30
- **Status**: active

### AD-004
- **Decision**: Pendente. Proposta: (a) a prévia avisa quando um COTAHIST diário deixa um buraco entre o último pregão guardado e o dia do arquivo; (b) a E2 trata uma data-base cuja versão vigente naquela data não tem linhas recorrendo à regra que o usuário decidir (por exemplo, a versão seguinte com linhas, ou a empresa fica fora do ranking).
- **Reason**: Dois fatos apontados pelo Verifier da E1, ambos conforme a spec. Enviar um COTAHIST diário recente sobre dados antigos deixa um buraco que a atualização não preenche, porque COT-08 parte do último pregão guardado. E a CVM só publica linhas da maior versão, então as versões anteriores chegam vazias: uma data-base entre `receivedAt` da v1 e da v2 encontra um documento sem linhas.
- **Trade-off**: (a) acrescenta um alerta à prévia, sem bloquear o envio. (b) é escolha entre usar um dado entregue depois da data-base, o que pede cuidado com o ranking point-in-time, e perder a empresa naquela data.
- **Scope**: `market-data` (prévia de upload), `screening` (E2).
- **Date**: 2026-10-30
- **Status**: (b) decidido em AD-006; (a) pendente

### AD-005
- **Decision**: Quantidades de ações sem escala são inferidas: se VM/PL (conta 2.03) < 0,03, a quantidade é multiplicada por 1.000 e a empresa recebe `quantidade_acoes_inferida`; com PL ≤ 0, o teste é quantidade média diária negociada > total de ações. [Adaptação B3], acrescentada à §2.3 do doc 03. User: pergunta "Como tratar?", opção escolhida "Inferir por P/VP (Recomendado)".
- **Reason**: `composicao_capital` não tem coluna de escala. Em 2026-10-30, cerca de 74 de 250 empresas informam em milhares (Ambev 15.763.665, Vale 4.255.763). As suspeitas ficam em VM/PL ≤ 0,019 e as demais em ≥ 0,041.
- **Trade-off**: É inferência, não dado publicado; a marcação fica visível e a conferência da RNF-PRE-04 testa o resultado.
- **Scope**: `screening` (§2.3).
- **Date**: 2026-10-31
- **Status**: active

### AD-006
- **Decision**: Numa data-base em que a versão vigente da demonstração não tem linhas, usa-se a demonstração anterior com linhas e `DT_RECEB ≤ data-base`, com a marcação `versao_vigente_sem_linhas`. User: pergunta "O que fazer nesse caso?", opção escolhida "Usar balanço anterior (Recomendado)".
- **Reason**: A CVM só publica linhas da maior versão. A regra mantém a empresa sem vazar dado futuro (RNF-PRE-03).
- **Trade-off**: A empresa pode ser avaliada com balanço um trimestre mais velho; U5 continua limitando a idade.
- **Scope**: `market-data` (fundamentos point-in-time), `screening`.
- **Date**: 2026-10-31
- **Status**: active

### AD-007
- **Decision**: Tickers do FCA são corrigidos por uma tabela versionada CNPJ → código do emissor para os casos líquidos conhecidos, e as classes ON/PN/UNIT são completadas pelo prefixo e pelo `ESPECI` do COTAHIST. [Adaptação B3]. User: pergunta "Como resolver?", opção escolhida "Correções + prefixo (Recomendado)".
- **Reason**: O FCA traz códigos inválidos (CSN `4030`, BTG `000000`, Marfrig `ADR`), data de fim errada (CEAB3 em 2019) e classes faltando (Klabin só com KLBN11). Sem correção, essas empresas saem do universo.
- **Trade-off**: A tabela precisa de manutenção manual quando surgir caso novo.
- **Scope**: `market-data` (ACL).
- **Date**: 2026-10-31
- **Status**: active

### AD-008
- **Decision**: RNF-PRE-04 é provada em duas partes: um script independente recalcula 10 empresas a partir dos arquivos oficiais em `data/raw`, e o usuário preenche o valor de mercado publicado pela B3 e confere 2 ou 3 documentos no ENET. A E2 só fecha com esse preenchimento. User: pergunta "Como fazer essa conferência?", opção escolhida "Script + você na B3 (Recomendado)".
- **Reason**: O projeto proíbe scraping, e a RNF-PRE-04 pede comparação com número publicado.
- **Trade-off**: O fechamento da E2 depende de uma ação manual do usuário.
- **Scope**: E2.
- **Date**: 2026-10-31
- **Status**: active

### AD-009
- **Decision**: O importador guarda também as empresas `ATIVO` com `TP_MERC` diferente de `BOLSA`, com o mercado numa coluna nova. U1 aceita `TP_MERC = BOLSA` ou ação ativa em Bolsa no FCA. Empresa sem nenhum dos dois fica fora da lista de excluídas. [Adaptação B3] nos docs 02 e 03. User: pergunta "O que fazer?", opção escolhida "Aceitar FCA como prova (Recomendado)".
- **Reason**: 31 empresas com ação ativa em Bolsa no FCA têm `TP_MERC` vazio ou de balcão no cadastro, 11 delas líquidas, como GGPS3 (R$ 103 mi/dia).
- **Trade-off**: Altera o parser da E1 e exige reimportar o cadastro.
- **Scope**: `market-data` (cadastro), `screening` (U1).
- **Date**: 2026-10-31
- **Status**: active

### AD-010
- **Decision**: Se o total de ações informado mudar 3 vezes ou mais em relação à demonstração anterior, a empresa recebe `quantidade_acoes_suspeita`, visível em `/universo`, e continua elegível com os números informados. [Adaptação B3]. User: pergunta "O que fazer na E2?", opção escolhida "Marcar e manter (Recomendado)".
- **Reason**: Lavvi e Jalles informam ×10 sem queda de preço correspondente, e Bradsaúde ×5,4; pode ser erro de digitação ou evento societário real.
- **Trade-off**: A empresa marcada ainda pode entrar no ranking da E3 com valor errado.
- **Scope**: `screening`, web.
- **Date**: 2026-10-31
- **Status**: active

### AD-011
- **Decision**: Na E2, cadastro, FCA e classificação setorial valem como estão hoje em qualquer data-base; só demonstrações e cotações são point-in-time. Limitação registrada no doc 03, a resolver na E6 antes do backtest. Decisão do agente, que o usuário pode rever.
- **Reason**: O Verifier mostrou que U1, U2, U4 e U9 usam o estado atual em data-base passada. Esses dados não têm `DT_RECEB`, e a E2 só usa a data atual como data-base de trabalho.
- **Trade-off**: Consulta a data passada pode divergir do universo real da época.
- **Scope**: `screening`, `market-data`, E6.
- **Date**: 2026-10-31
- **Status**: active

### AD-012
- **Decision**: E4 é dividida em dois specs: `e4a-plano-lotes` (RF-CAR-01 a 04, RF-CAR-07, RF-EDU-02, RF-EXP-02) e `e4b-revisao-calendario` (RF-CAR-05, RF-CAR-06, RF-REV-01 a 06, RF-CFG-02, RF-EXP-03, simulação de 24 meses e E2E do DoD). As notificações da E4 ficam só no aplicativo, com exportação `.ics`; o e-mail por SMTP é adiado. O PDF da RF-EXP-02 é gerado na API com `pdfkit`, nova dependência de runtime. A E4 só começa depois de fechar a verificação da E3. User: perguntas "One spec or two?", "What goes into E4?" (e-mail), "How should the PDF be made?" e "How do we proceed?" (E3); opções escolhidas "Two specs (Recommended)", "In-app + .ics only (Recommended)", "pdfkit on the API (Recommended)" e "Close E3 first (Recommended)".
- **Reason**: A E4 inteira passaria de 50 tarefas; a divisão dá duas aprovações e dois Verifiers menores. RF-REV-04 é prioridade S e o e-mail é opcional nele.
- **Trade-off**: O e-mail fica para depois; `pdfkit` entra como dependência.
- **Scope**: E4 (`portfolio`, `review-calendar`, `notifications`, web).
- **Date**: 2026-11-16
- **Status**: active

### AD-013
- **Decision**: RF-CFG-02 (feriados B3) sai da E4b e entra na E4a, porque as datas dos lotes já precisam pular feriados. User: pergunta "Tranche dates must be 'adjusted to the next business day' (03 §4.2), but the B3 holiday calendar (RF-CFG-02) is in E4b under AD-012. What should E4a do?", opção escolhida "Move RF-CFG-02 to E4a (Recommended)".
- **Reason**: Sem feriados, uma data de lote poderia cair num dia sem pregão.
- **Trade-off**: A E4a cresce; a E4b usa o calendário pronto.
- **Scope**: E4a, E4b (altera AD-012).
- **Date**: 2026-11-16
- **Status**: active

### AD-014
- **Decision**: O calendário de feriados da B3 (RF-CFG-02) pertence ao `market-data`, não ao `review-calendar`. `portfolio` (E4a) e `review-calendar` (E4b) leem dias úteis pela facade do `market-data`. Registrado no ADR-0002, com `ddd.md` e `AGENTS.md` atualizados. User: pergunta "Where should the B3 holiday calendar live?", opção escolhida "market-data owns it (Recommended)".
- **Reason**: Com os feriados no `review-calendar`, o `portfolio` dependeria dele e o `review-calendar` reagiria a eventos do `portfolio`, o que `ddd.md` proíbe. O `market-data` já é upstream de todos.
- **Trade-off**: Diverge do mapa de contextos original; o `review-calendar` fica só com eventos, próxima ação e janelas.
- **Scope**: `market-data`, `portfolio`, `review-calendar`, docs de arquitetura.
- **Date**: 2026-11-16
- **Status**: active

### AD-015
- **Decision**: O WEB-07 da E4a fica como está (6 posições ativas no E2E). As fixtures do E2E crescem com um recorte real reduzido de `data/raw` (pelo menos 6 empresas aptas com os parâmetros padrão), em vez de emendar o critério. User: pergunta sobre como fechar o WEB-07, opção escolhida "Richer E2E fixtures (Recommended)".
- **Reason**: O Verifier da E4a apontou que o E2E prova 1 posição (só WEGE3 no universo, com `blockRecentResults` desligado). O E2E da E4b (card da home → lote 2 → confirmar) precisa dos mesmos dados.
- **Trade-off**: Fixtures maiores no repositório e um E2E mais lento; o recorte tem de continuar pequeno (RNF-QUA-03).
- **Scope**: `apps/api/test/fixtures`, `apps/e2e`.
- **Date**: 2026-11-16
- **Status**: active

## Handoff

- **E3** (`e3-ranking`, branch `feat/screening-ranking`): fechada em 2026-11-16. Proofs 91/91 e 7 mutações mortas em 04ba1c3; `validate_verification.py e3-ranking` com 0 erros.
- **E2** (`e2-universo-indicadores`): ainda depende do usuário preencher `.specs/features/e2-universo-indicadores/conferencia-10-empresas.md` (C88) e reenviar `cad_cia_aberta.csv` em `/dados`; depois rodar `conferencia/calcula-diferencas.py`, `check_proofs.py ... --mutations`, `validate_verification.py` e marcar RNF-PRE-04.
- **E4a** (`e4a-plano-lotes`, branch `feat/portfolio-plano-lotes`): fechada em 2026-11-16. 46 tarefas em 7 lotes de subagentes; Verifier rodada 1 FAIL com 4 achados (3 de 5 mutações vivas e WEB-07 com 1 posição), todos fechados na rodada 2: proofs 80/80 e 5 mutações mortas em be96c71; `validate_verification.py e4a-plano-lotes` com 0 erros. Fixtures do E2E da carteira em `apps/api/test/fixtures/e2e/` (AD-015); `portfolio.e2e.ts` roda num projeto Playwright próprio, por último, porque a data-base 30/10/2026 conflita com os E2E de universo e ranking.
- **Próximo passo**: push e PR da E4a só com o ok do usuário; depois a spec `e4b-revisao-calendario`.
- **Stash**: `stash@{0}` guarda linhas em branco do usuário em dois use cases de `market-data` (fora da E3).
- **Em aberto**: a chave única (planId, cnpj) em `portfolio_position` (E4a) precisa considerar posições vendidas na E4b, quando uma empresa pode ser recomprada; AD-004(a) pendente; intermitências `WEB-05 renders Inter` no E2E e em `data-import` da web sob carga.
