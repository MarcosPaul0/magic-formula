# ADR-0001 — Stack tecnológica e arquitetura

- **Status:** Aceito
- **Data:** 28/10/2026 (revisão 2: substitui a proposta inicial em Python/FastAPI)
- **Requisitos relacionados:** RNF-MAN-01 a RNF-MAN-07, RNF-CUS-01/02/03, RNF-PRE-01, RNF-POR-01, RNF-USA-02, RNF-QUA-01 a 04
- **Regras derivadas:** [`.claude/rules/`](../../.claude/rules/) e [`AGENTS.md`](../../AGENTS.md)

## Contexto

O sistema ([requisitos](../requisitos/README.md)) é uma aplicação **pessoal e local** com as seguintes características:
- importa arquivos públicos grandes (ZIPs da CVM de ~500 MB descompactados e o COTAHIST de posições fixas, ambos em Latin-1);
- calcula indicadores com **precisão decimal** e **determinismo**;
- mantém estado temporal (lotes, aniversários, calendário);
- tem uma interface web em português.

Decisão do responsável pelo produto: **TypeScript ponta a ponta**, com **NestJS** no back-end e **Vite + React + shadcn/ui** no front-end, num **monorepo** organizado com **Clean Architecture**, **DDD** e **Clean Code**.

## Decisão

### 1. Monorepo

| Item | Escolha | Por quê |
|---|---|---|
| Runtime | **Node.js 24 LTS** | LTS ativo e `fetch` e streams nativos |
| Gerenciador de pacotes | **pnpm 10** (workspaces) | Instalação rápida, `node_modules` estrito (evita dependências fantasmas) |
| Orquestração de tarefas | **Turborepo 2** | Cache de `build`/`lint`/`test` e execução por grafo de dependências |
| Linguagem | **TypeScript** (versão estável mais recente, `strict: true`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) | Tipagem ponta a ponta |
| Pacotes compartilhados | `@mf/shared-kernel`, `@mf/contracts`, `@mf/tsconfig`, `@mf/eslint-config` | Veja a seção 4 |

```
magic-formula/
├── apps/
│   ├── api/            # NestJS — back-end (Clean Architecture + DDD)
│   ├── web/            # Vite + React + shadcn/ui — front-end
│   └── e2e/            # Playwright — testes ponta a ponta
├── packages/
│   ├── shared-kernel/  # blocos de DDD e Value Objects comuns, sem framework
│   ├── contracts/      # schemas Zod dos DTOs HTTP, compartilhados entre api e web
│   ├── tsconfig/       # tsconfig base
│   └── eslint-config/  # configuração ESLint compartilhada
└── docs/  .claude/  docker/  turbo.json  pnpm-workspace.yaml
```

A árvore completa e as regras de cada pasta estão em [`.claude/rules/folder-structure.md`](../../.claude/rules/folder-structure.md).

### 2. Back-end — `apps/api`

| Necessidade | Escolha | Licença | Observação |
|---|---|---|---|
| Framework | **NestJS 11** | MIT | Usado **apenas** nas camadas `presentation`, `infrastructure` e no módulo de composição. `domain` e `application` não importam `@nestjs/*` |
| ORM / migrações | **Prisma** (schema multiarquivo, um `.prisma` por bounded context) + **Prisma Migrate** | Apache-2.0 | Fica confinado a `infrastructure/persistence`. Repositórios mapeiam modelos Prisma para agregados via *mappers* |
| Banco | **SQLite** (arquivo `data/app.db`, modo WAL) | Domínio público | Custo zero. PostgreSQL é uma evolução futura, trocando o `provider` e gerando migrações próprias |
| Decimais | **decimal.js** encapsulado no VO `Decimal` / `Money` / `Percentage` do `@mf/shared-kernel` | MIT | **Persistidos como `TEXT`** em formato canônico (o SQLite não tem decimal exato). **Serializados como `string` no JSON** |
| Validação de entrada | **Zod** (schemas em `@mf/contracts`) + **nestjs-zod** (pipe e geração de OpenAPI) | MIT | O mesmo schema valida a API e o formulário do front-end |
| Documentação da API | **@nestjs/swagger** (OpenAPI 3.1 gerado dos schemas Zod) | MIT | Disponível em `/api/docs` |
| CSV (CVM) | **csv-parse** (streaming) + **iconv-lite** (Latin-1 → UTF-8) | MIT | Leitura linha a linha, filtrando contas já no stream (RNF-DES-02) |
| ZIP | **yauzl** | MIT | Leitura em streaming, com limites contra zip-bomb e zip-slip (RNF-SEG-03) |
| COTAHIST | Parser próprio (fatiamento por posição sobre `readline`) | — | Layout fixo de 245 colunas |
| HTTP de saída | `fetch` nativo + **p-retry** | MIT | Download condicional (ETag/Last-Modified), RNF-CON-04 |
| Agendamento | **@nestjs/schedule** | MIT | Os jobs ficam em `presentation/jobs` e chamam casos de uso |
| Eventos de domínio (in-process) | **@nestjs/event-emitter** atrás da porta `DomainEventPublisher` | MIT | Integração entre bounded contexts |
| Configuração | **@nestjs/config** + schema Zod do ambiente | MIT | Falha no boot se o `.env` for inválido |
| Logs | **pino** via **nestjs-pino** | MIT | JSON estruturado (RNF-MAN-04) |
| XLSX / PDF / ICS | **exceljs** / **pdfmake** / **ics** | MIT / MIT / ISC | Adaptadores de exportação em `infrastructure/exporters` |
| E-mail | **nodemailer** | MIT-0 | RF-REV-04 |
| Hash de senha | **@node-rs/argon2** | MIT | RNF-SEG-02 |
| Datas | VO `LocalDate` próprio (ISO `YYYY-MM-DD`) + porta `Clock`. Fuso `America/Sao_Paulo` | — | Sem `Date` solto no domínio, o que mantém os testes determinísticos |

### 3. Front-end — `apps/web`

| Necessidade | Escolha | Licença | Observação |
|---|---|---|---|
| Build | **Vite** | MIT | Dev server com proxy `/api` → `localhost:3000` |
| UI | **React 19** + TypeScript | MIT | — |
| Componentes | **shadcn/ui** (Radix UI + **Tailwind CSS v4**) | MIT | Os componentes ficam em `src/components/ui` e são gerados pela CLI `shadcn` |
| Tema | Tokens de [`DESIGN-coinbase.md`](../../.claude/skills/design-system/DESIGN-coinbase.md) mapeados para as variáveis CSS do shadcn (`--primary`, `--background`, `--border`…) em `src/styles/globals.css` | — | RNF-USA-02. Mapeamento em [`.claude/rules/frontend-react.md`](../../.claude/rules/frontend-react.md) |
| Rotas | **React Router 7** (modo *data*) | MIT | Rotas com *lazy loading* por feature |
| Estado do servidor | **TanStack Query** | MIT | Um hook por caso de uso da API |
| Tabelas | **TanStack Table** + **TanStack Virtual** (padrão *data-table* do shadcn) | MIT | Ranking com mais de 400 linhas (RNF-DES-04) |
| Formulários | **React Hook Form** + **Zod** (`@mf/contracts`) + `Form` do shadcn | MIT | — |
| Gráficos | **Charts** do shadcn (Recharts) | MIT | — |
| Notificações / ícones | **sonner** / **lucide-react** | MIT / ISC | — |
| Datas e números | **date-fns** (`ptBR`) + `Intl.NumberFormat('pt-BR')` | MIT | RNF-USA-01 |
| Fontes | As fontes Coinbase são proprietárias. Usar **Inter** (OFL) como substituta, com o fallback de sistema do design system | — | — |

### 4. Pacotes compartilhados

| Pacote | Conteúdo | Pode depender de |
|---|---|---|
| `@mf/shared-kernel` | `Entity`, `AggregateRoot`, `ValueObject`, `DomainEvent`, `Result`, `DomainError`, `Decimal`, `Money`, `Percentage`, `LocalDate`, `Cnpj`, `Ticker`, `Clock` (interface) | Só `decimal.js` |
| `@mf/contracts` | Schemas Zod e tipos inferidos dos **DTOs HTTP** (requisição e resposta), enums públicos e rotas | Só `zod` |
| `@mf/tsconfig` | `base.json`, `nest.json`, `react.json` | — |
| `@mf/eslint-config` | Configuração *flat* com typescript-eslint (`strictTypeChecked`), import e regras de clean code | — |

> `@mf/contracts` contém **apenas contratos de transporte**. Entidades e regras de domínio **nunca** vão para pacotes consumidos pelo front-end.

### 5. Arquitetura

- **Clean Architecture**, com as camadas `domain` ← `application` ← `infrastructure` / `presentation` em cada bounded context. As dependências apontam sempre para dentro. Detalhes em [`architecture.md`](../../.claude/rules/architecture.md).
- **DDD**: bounded contexts `market-data`, `screening`, `portfolio`, `review-calendar`, `performance`, `backtesting`, `notifications` e `identity`. Os contextos se integram apenas por **API pública** (facade) e **eventos de domínio**, com camada anticorrupção nos adaptadores. Detalhes em [`ddd.md`](../../.claude/rules/ddd.md).
- **Regras de dependência verificadas na CI** com **dependency-cruiser** (`.dependency-cruiser.cjs`). Um PR que viola a regra não passa.

### 6. Qualidade

| Área | Ferramenta |
|---|---|
| Lint / formatação | **ESLint 9** (flat config) + **typescript-eslint** + **Prettier** |
| Regras de arquitetura | **dependency-cruiser** |
| Testes unitários e de integração | **Vitest** em todo o monorepo (NestJS com `unplugin-swc` para decorators), **@nestjs/testing** + **supertest** na integração HTTP |
| Mocks de API no front-end | **MSW** |
| Testes de componentes | **Testing Library** |
| E2E | **Playwright** (`apps/e2e`) |
| Hooks de git | **husky** + **lint-staged** + **commitlint** (Conventional Commits) |
| CI | **GitHub Actions**: `pnpm turbo lint typecheck test build` + `depcruise` + Playwright |

### 7. Execução

- **Desenvolvimento:** `pnpm install && pnpm dev`. O Turborepo sobe a `api` (:3000) e a `web` (:5173).
- **Produção local:** `docker compose up`. Um `docker/Dockerfile` multi-stage gera o build da web, e a `api` serve os estáticos via `@nestjs/serve-static`, num único container e processo. O volume `./data` guarda o banco e os arquivos baixados, e o bind padrão é `127.0.0.1:3000`.

## Alternativas consideradas

| Alternativa | Por que não |
|---|---|
| Python/FastAPI (proposta anterior) | Substituída por decisão do produto: uma só linguagem no monorepo, com contratos e VOs compartilhados |
| **TypeORM** | Decorators de persistência tendem a vazar para as entidades de domínio. O Prisma fica isolado na infraestrutura com mappers explícitos |
| **MikroORM** | Bom encaixe com DDD (Unit of Work), mas a comunidade é menor. Pode ser reavaliado se surgirem agregados grandes |
| **Drizzle** | Os schemas são específicos por dialeto (`sqliteTable`/`pgTable`), o que dificulta a futura migração para PostgreSQL |
| **Nx** | Mais poderoso, mas mais complexo. Turborepo + pnpm bastam para 2 apps e 4 pacotes |
| **@nestjs/cqrs** | Acoplaria a camada `application` ao Nest. Usamos CQRS leve (casos de uso de comando e consulta separados) com classes puras |
| **Jest** | Vitest é mais rápido, tem configuração única para api e web e é compatível com a API do Jest |
| **Next.js** | SSR desnecessário para um app local. Vite gera estáticos servidos pela própria API |

## Consequências

- **Positivas:**
  - Uma só linguagem.
  - Contratos Zod compartilhados, o que elimina a geração de tipos.
  - Domínio testável sem Nest, banco ou rede.
  - Arquitetura verificada automaticamente.
- **Negativas:**
  - Mais *boilerplate*: mappers, portas e providers com `useFactory`.
  - Decimais armazenados como `TEXT` impedem agregações numéricas direto no SQL. Os cálculos ficam no domínio, o que já é a intenção.
- **Pendências para a E0:**
  - Fixar as versões exatas no `pnpm-lock.yaml`.
  - Gerar o tema shadcn a partir do design system.
  - Criar `.dependency-cruiser.cjs` com as regras de [`architecture.md`](../../.claude/rules/architecture.md).
  - Carregar os feriados da B3 (tabela inicial editável).
