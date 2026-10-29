# 05 — Requisitos Não Funcionais

Formato: **RNF-CAT-NN — Título** · Prioridade · Etapa, seguido do requisito e da **forma de verificação**.

---

## CUS — Custo e licenciamento

**RNF-CUS-01 — Somente fontes gratuitas** · M · E1
Todas as fontes de dados obrigatórias devem ser públicas, gratuitas e sem chave de API (CVM Dados Abertos, B3 COTAHIST, BCB SGS). Nenhuma funcionalidade obrigatória pode depender de serviço pago.
*Verificação:* revisão das dependências de rede e lista de URLs no código igual à de [02](02-fontes-de-dados.md).

**RNF-CUS-02 — Infraestrutura de custo zero** · M · E0
O sistema deve rodar localmente (desktop ou servidor doméstico) com SQLite, sem serviços em nuvem obrigatórios. A opção de PostgreSQL é para quem quiser hospedar.
*Verificação:* `docker compose up` ou o comando de execução local sobe o sistema completo sem credenciais externas.

**RNF-CUS-03 — Licenças de dependências** · M · E0
As dependências devem ter licença permissiva (MIT, BSD, Apache-2.0 ou equivalente).

## LEG — Aspectos legais

**RNF-LEG-01 — Aviso de não recomendação** · M · E3
Toda tela ou exportação com ranking ou recomendação deve exibir: *"Ferramenta educacional que aplica de forma automatizada a metodologia publicada no livro 'A Fórmula Mágica' (Joel Greenblatt). Não constitui recomendação de investimento, análise de valores mobiliários ou consultoria nos termos das Resoluções CVM 19 e 20. Rentabilidade passada não garante rentabilidade futura. Decisões de investimento são de responsabilidade exclusiva do usuário."*
*Verificação:* teste de interface em cada tela e exportação.

**RNF-LEG-02 — Uso pessoal** · M · E0
O sistema é projetado para uso do próprio investidor. Distribuir as recomendações a terceiros (por exemplo, publicar o ranking como serviço) está fora do escopo e deve vir acompanhado de alerta na documentação.

**RNF-LEG-03 — Respeito às fontes** · M · E1
Os downloads automáticos devem identificar o sistema (`User-Agent` com nome e versão), respeitar intervalo mínimo de 1 s entre requisições ao mesmo host e não fazer *scraping* de sites sem API ou arquivo de dados aberto.

**RNF-LEG-04 — Direitos autorais do livro** · M · E0
O sistema pode citar páginas e trechos curtos do livro para fins de referência, mas **não** deve embutir o PDF nem reproduzir trechos extensos. O arquivo `docs/magic-formula.pdf` não deve ser publicado em repositório público.

## PRE — Precisão e correção

**RNF-PRE-01 — Aritmética decimal** · M · E2
Os cálculos monetários e os indicadores devem usar aritmética decimal: os VOs `Decimal`, `Money` e `Percentage` de `@mf/shared-kernel`, sobre decimal.js. No banco, os valores são persistidos como `TEXT` canônico, e no JSON trafegam como `string`. `number` só é permitido em estatísticas de backtest e gráficos.

**RNF-PRE-02 — Determinismo** · M · E3
Os mesmos dados de entrada, parâmetros e versão do algoritmo devem produzir exatamente o mesmo ranking e a mesma recomendação.
*Verificação:* teste que executa o ranking duas vezes e compara os *hashes*.

**RNF-PRE-03 — Point-in-time** · M · E2
Todo cálculo para uma `data_base` deve usar apenas dados com `DT_RECEB ≤ data_base` e cotações `≤ data_base`.
*Verificação:* teste de vazamento com documento entregue depois da data-base.

**RNF-PRE-04 — Conferência com fonte oficial** · M · E2
Para uma amostra de pelo menos 10 empresas, os valores de EBIT LTM, imobilizado e dívida devem bater com os documentos da CVM (RAD/ENET) com diferença de 0 (são as mesmas contas). O valor de mercado deve ter diferença menor que 1% em relação à B3, numa data fixa.

**RNF-PRE-05 — Versionamento do algoritmo** · M · E3
Cada snapshot de ranking ou recomendação deve guardar `versao_algoritmo` (semver). Toda mudança de fórmula exige incremento e nota no changelog.

## DES — Desempenho

**RNF-DES-01 — Tempo de cálculo do ranking** · M · E3
Com os dados já importados, calcular universo, indicadores e ranking para uma data-base deve levar **≤ 5 s** numa máquina com 4 núcleos e 8 GB de RAM.

**RNF-DES-02 — Importação** · S · E1
A importação de um ZIP anual de ITR (cerca de 500 MB descompactado) deveria terminar em **≤ 3 min** e com uso de memória **≤ 1,5 GB**. Para isso, os CSVs devem ser lidos em *streaming* ou em blocos, filtrando só as contas necessárias (`3.05`, `3.11`, `3.11.01`, `1`, `1.01`, `1.01.01`, `1.01.02`, `1.02.03`, `1.02.04`, `2.01`, `2.01.04`, `2.02.01`, `2.03`, `2.03.09` e as subcontas de arrendamento).

**RNF-DES-03 — Backtest** · S · E6
Um backtest mensal de 10 anos deveria terminar em **≤ 2 min**.

**RNF-DES-04 — Interface** · S · E3
As telas deveriam carregar em ≤ 1 s com dados locais. A tabela de ranking deve suportar mais de 400 linhas sem travar (virtualização ou paginação).

## CON — Confiabilidade

**RNF-CON-01 — Importação atômica** · M · E1
Cada importação deve ser transacional: ou tudo é gravado, ou nada. Uma falha não pode deixar a base em estado parcial.

**RNF-CON-02 — Idempotência** · M · E1
Reimportar o mesmo arquivo não pode duplicar registros nem alterar resultados.

**RNF-CON-03 — Resiliência a mudanças de layout** · M · E1
Os parsers devem validar o cabeçalho (CSV) ou o tamanho e os campos-chave (COTAHIST). Se o layout mudar, a importação falha com a mensagem "Layout do arquivo X mudou: coluna Y ausente" e nada é gravado.

**RNF-CON-04 — Retentativas** · S · E1
Downloads com falha transitória (timeout, 5xx) deveriam ter até 3 retentativas com *backoff* exponencial.

**RNF-CON-05 — Backup automático** · S · E5
O banco do usuário deveria ter backup automático antes de cada importação e de cada migração de esquema, mantendo os 10 mais recentes.

## SEG — Segurança e privacidade

**RNF-SEG-01 — Dados locais** · M · E0
Os dados da carteira do usuário (operações, valores) devem ficar apenas no banco local e nunca ser enviados a terceiros.

**RNF-SEG-02 — Autenticação quando exposto em rede** · M · E5
Se o servidor for acessível fora de `localhost`, o acesso deve exigir autenticação (usuário e senha com hash Argon2 ou bcrypt) e HTTPS. Por padrão, o servidor escuta somente em `127.0.0.1`.

**RNF-SEG-03 — Validação de uploads** · M · E1
Os uploads devem ter limite de tamanho (padrão de 600 MB por arquivo), validação de tipo pelo conteúdo, extração de ZIP protegida contra *zip-slip* e *zip-bomb* (limite de taxa de compressão e de tamanho total), e nenhum conteúdo enviado deve ser executado.

**RNF-SEG-04 — Segredos** · M · E4
Credenciais SMTP e semelhantes devem ser guardadas fora do código (variáveis de ambiente ou arquivo `.env` ignorado pelo git).

## USA — Usabilidade e acessibilidade

**RNF-USA-01 — Idioma e formatos** · M · E3
A interface deve estar em português do Brasil, com números no formato `1.234,56`, datas `DD/MM/AAAA` e moeda `R$`.

**RNF-USA-02 — Design system** · M · E3
O front-end deve seguir o design system definido em `.claude/skills/design-system/DESIGN-coinbase.md` (cores, tipografia, componentes).

**RNF-USA-03 — Acessibilidade** · S · E3
A interface deveria atender ao WCAG 2.1 AA: contraste, navegação por teclado, rótulos em formulários e tabelas com cabeçalhos semânticos.

**RNF-USA-04 — Responsividade** · S · E3
As telas de calendário, próxima ação e recomendação de lote deveriam funcionar em telas a partir de 360 px de largura.

**RNF-USA-05 — Simplicidade** · M · E4 · p. 120
O fluxo principal (ver a próxima ação → gerar a recomendação → confirmar as compras) deve ser concluído em até 3 telas. O livro destaca que a dificuldade prática é lembrar e registrar (p. 120).

## MAN — Manutenibilidade

**RNF-MAN-01 — Arquitetura em camadas** · M · E0
O back-end deve seguir **Clean Architecture** e **DDD**. Cada bounded context (`market-data`, `screening`, `portfolio`, `review-calendar`, `performance`, `backtesting`, `notifications`, `identity`) tem as camadas `domain`, `application`, `infrastructure` e `presentation`, com dependências sempre apontando para dentro. `domain` e `application` não podem depender de NestJS, Prisma, Zod nem de I/O. Os contextos só se comunicam pela API pública (`index.ts`) ou por eventos de domínio. Regras detalhadas em [`.claude/rules/architecture.md`](../../.claude/rules/architecture.md) e [`.claude/rules/ddd.md`](../../.claude/rules/ddd.md).
*Verificação:* `pnpm depcruise` (dependency-cruiser) na CI, sem violações.

**RNF-MAN-02 — Stack de referência** · S · E0
A stack está especificada em [ADR-0001](../adr/0001-stack-tecnologica.md): TypeScript ponta a ponta. O back-end usa **NestJS 11** + Prisma + SQLite, e o front-end usa **Vite + React 19 + shadcn/ui** (Tailwind CSS v4). Os testes usam Vitest e Playwright. Uma troca de stack exige um novo ADR (`docs/adr/`).

**RNF-MAN-03 — Migrações de banco** · M · E0
Toda alteração de esquema deve ser feita por migração versionada (Prisma Migrate), com um arquivo `.prisma` por bounded context.

**RNF-MAN-06 — Monorepo** · M · E0
O código deve estar num monorepo **pnpm workspaces + Turborepo** com `apps/api`, `apps/web`, `apps/e2e` e `packages/` (`shared-kernel`, `contracts`, `tsconfig`, `eslint-config`), conforme [`.claude/rules/folder-structure.md`](../../.claude/rules/folder-structure.md). `apps/web` e `apps/api` não importam um do outro. O que for compartilhado deve ir para `packages/`.

**RNF-MAN-07 — Clean Code** · M · todas
O código deve seguir [`.claude/rules/clean-code.md`](../../.claude/rules/clean-code.md) e [`.claude/rules/patterns.md`](../../.claude/rules/patterns.md): TypeScript `strict` sem `any`, erros esperados como `Result`, VOs para grandezas de negócio e ESLint sem warnings.

**RNF-MAN-04 — Logs** · M · E1
Os logs devem ser estruturados (JSON), com nível configurável, e registrar importações, cálculos (duração e nº de empresas) e erros, sem dados financeiros do usuário em nível INFO.

**RNF-MAN-05 — Documentação** · M · todas
Cada etapa entregue deve atualizar o README (como rodar, como importar dados) e a rastreabilidade ([07](07-rastreabilidade.md)) com o status dos requisitos.

## QUA — Qualidade e testes

**RNF-QUA-01 — Cobertura** · M · E2
A camada `domain` de cada bounded context e o `@mf/shared-kernel` devem ter cobertura de testes ≥ 90% de linhas. O projeto como um todo deve ter ≥ 75%.

**RNF-QUA-02 — Testes de referência** · M · E2
Devem existir testes com valores fixos para: os casos de ranking de [03 §3](03-especificacao-dos-calculos.md#3-ranking-fórmula-mágica), o exemplo A/B da p. 126, os quatro casos de EBIT LTM, as combinações de lotes de [03 §4.2](03-especificacao-dos-calculos.md#42-número-e-tamanho-dos-lotes) e o parser COTAHIST com uma linha real.

**RNF-QUA-03 — Fixtures reais reduzidas** · M · E1
O repositório deve conter amostras reduzidas (poucas empresas) dos arquivos CVM e COTAHIST para os testes, sem depender de rede.

**RNF-QUA-04 — Integração contínua** · S · E0
Cada *push* deveria executar `pnpm turbo lint typecheck test build`, `pnpm depcruise` e os testes E2E (Playwright).

## POR — Portabilidade

**RNF-POR-01 — Sistemas operacionais** · M · E0
O sistema deve rodar em Linux, macOS e Windows, nativamente ou via Docker.

**RNF-POR-02 — Codificação** · M · E1
Os parsers devem tratar Latin-1 (CVM e B3) e gravar internamente em UTF-8.
