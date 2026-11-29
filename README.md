# Fórmula Mágica B3

Sistema pessoal que aplica a metodologia do livro **_A Fórmula Mágica_** (Joel Greenblatt; _The Little Book That Beats the Market_) às empresas listadas na **B3**. Ele importa dados públicos e gratuitos (CVM, B3 e Banco Central), calcula o retorno sobre o capital e o rendimento de resultado, ordena as empresas, recomenda uma carteira em lotes e acompanha o calendário de revisões.

É uma **ferramenta educacional** de apoio às decisões do próprio usuário. Os requisitos completos estão em [`docs/requisitos/`](docs/requisitos/README.md).

## Pré-requisitos

- **Node.js 24** (LTS). Com o nvm: `nvm install 24 && nvm use 24`. A instalação falha em outra versão (`engine-strict`).
- **pnpm 10**: `corepack enable` ativa a versão fixada no `package.json`.
- **Docker** com Compose, só para a produção local.

## Como rodar em desenvolvimento

```bash
pnpm install
pnpm dev
```

`pnpm dev` aplica as migrações e sobe a API em `http://127.0.0.1:3000` e a web em `http://localhost:5173`. A web repassa `/api` para a API, então `http://localhost:5173/api/health` responde pelo proxy. O banco SQLite fica em `data/app.db`, criado na primeira execução.

## Como importar dados

Abra `/dados` (item **Dados** no menu). A tela mostra o último pregão, o último ITR/DFP recebido, a última importação do cadastro e o histórico de importações.

- **Atualizar dados:** baixa das fontes oficiais o cadastro, o FCA, os ITR e DFP do ano corrente e dos 2 anteriores, o COTAHIST e o CDI. A tela mostra o andamento por fonte. Uma fonte com falha não impede as outras, e a mensagem aponta o envio manual. A primeira carga baixa centenas de MB e leva alguns minutos.
- **Envio manual:** siga o passo a passo da tela, arraste os arquivos ou use **Selecionar arquivos**, confira a prévia e use **Confirmar importação**. É o único caminho para o Ibovespa e a classificação setorial da B3. Prévias não confirmadas expiram em 24 horas.
- **Agendamento:** com a API no ar, as atualizações rodam sozinhas nos horários da tabela de variáveis de ambiente, salvo com `MARKET_DATA_SCHEDULE_ENABLED=false`.

Importar o mesmo arquivo de novo não muda nada: ele fica registrado no histórico como "Já importado". Os arquivos brutos ficam em `data/raw/`.

Para repetir a prova com as fontes reais, num banco temporário e sem tocar em `data/`: `pnpm --filter api proof:real`.

## Scripts

| Comando                            | O que faz                                                               |
| ---------------------------------- | ----------------------------------------------------------------------- |
| `pnpm dev`                         | API (:3000) e web (:5173) em modo de desenvolvimento                    |
| `pnpm verify`                      | Lint, typecheck, build, testes unitários, Prettier e dependency-cruiser |
| `pnpm test`                        | Testes unitários de todos os pacotes                                    |
| `pnpm --filter api test:int`       | Testes de integração da API (SQLite temporário)                         |
| `pnpm --filter e2e test`           | Testes end-to-end com Playwright (sobe API e web)                       |
| `pnpm depcruise`                   | Valida as regras de arquitetura                                         |
| `pnpm --filter api prisma:migrate` | Cria ou aplica uma migração do Prisma                                   |

Antes do primeiro `pnpm --filter e2e test`, instale o navegador: `pnpm --filter e2e exec playwright install chromium`.

## Produção local com Docker

```bash
docker compose up
```

A aplicação fica em `http://127.0.0.1:3000`, publicada só na interface local. O banco persiste em `./data` no host. O container aplica as migrações ao iniciar e roda sem root (usuário `node`); se `./data` não existir, um passo único do Compose cria a pasta com o dono certo. Não é preciso `.env` nem credenciais externas.

Para conferir a imagem de ponta a ponta: `bash docker/smoke-test.sh`.

## Variáveis de ambiente da API

A API lê as variáveis do ambiente do processo e valida tudo no boot (`apps/api/src/config/env.schema.ts`). Um valor inválido impede a subida com uma mensagem que nomeia a variável.

| Variável                       | Padrão                   | Descrição                                                       |
| ------------------------------ | ------------------------ | --------------------------------------------------------------- |
| `NODE_ENV`                     | `development`            | `development`, `test` ou `production`                           |
| `HOST`                         | `127.0.0.1`              | Interface em que a API escuta                                   |
| `PORT`                         | `3000`                   | Porta HTTP                                                      |
| `DATABASE_URL`                 | `file:../../data/app.db` | Arquivo SQLite, relativo a `apps/api`                           |
| `LOG_LEVEL`                    | `info`                   | `fatal`, `error`, `warn`, `info`, `debug`, `trace` ou `silent`  |
| `RAW_DATA_DIR`                 | `../../data/raw`         | Arquivos brutos baixados ou enviados, relativo a `apps/api`     |
| `WEB_DIST_DIR`                 | `../web/dist`            | Web compilada servida pela API quando `NODE_ENV=production`     |
| `MARKET_DATA_SCHEDULE_ENABLED` | `true`                   | `false` desliga as atualizações agendadas                       |
| `MARKET_DATA_QUOTES_CRON`      | `30 21 * * 1-5`          | Cotações da B3: segunda a sexta, às 21h30                       |
| `MARKET_DATA_CDI_CRON`         | `45 21 * * *`            | CDI do Banco Central: todo dia, às 21h45                        |
| `MARKET_DATA_CVM_CRON`         | `0 6 * * 6`              | Cadastro, FCA, ITR e DFP da CVM: sábado, às 06h                 |
| `MARKET_DATA_CVM_WINDOW_CRON`  | `0 6 * * *`              | Reforço da CVM às 06h; só roda nos 15 dias depois de cada prazo |

Os crons usam o fuso `America/Sao_Paulo`. Um disparo durante outra atualização é ignorado e registrado no log.

## Uso pessoal

Este sistema foi feito para **uso pessoal** do próprio investidor (RNF-LEG-02). **Não distribua** o ranking, as recomendações ou as carteiras geradas a terceiros, por exemplo publicando o ranking como serviço. Isso está fora do escopo do projeto.

> Ferramenta educacional que aplica de forma automatizada a metodologia publicada no livro 'A Fórmula Mágica' (Joel Greenblatt). Não constitui recomendação de investimento, análise de valores mobiliários ou consultoria nos termos das Resoluções CVM 19 e 20. Rentabilidade passada não garante rentabilidade futura. Decisões de investimento são de responsabilidade exclusiva do usuário.
