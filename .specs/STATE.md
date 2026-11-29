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
- **Status**: pending user decision

## Handoff

_vazio_
