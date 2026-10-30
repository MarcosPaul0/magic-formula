# QUAL-07/QUAL-08: imagem de produção local; a API serve a web compilada e o SQLite fica em /app/data.
# Debian slim (glibc): o better-sqlite3 usa binário pré-compilado.

FROM node:24-bookworm-slim AS base
# O Prisma (migrate deploy) precisa detectar a libssl; a imagem slim não traz o openssl.
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

FROM base AS build
ENV CI=true HUSKY=0
RUN corepack enable && corepack prepare pnpm@10.29.2 --activate
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm turbo run build --filter api --filter web
# inject-workspace-packages (.npmrc) faz o deploy copiar @mf/* já compilados.
RUN pnpm deploy --filter api --prod /out

FROM base AS runtime
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    DATABASE_URL=file:/app/data/app.db \
    RAW_DATA_DIR=/app/data/raw \
    WEB_DIST_DIR=/app/web \
    PATH=/app/api/node_modules/.bin:$PATH
WORKDIR /app/api
COPY --from=build /out ./
COPY --from=build /repo/apps/api/dist ./dist
COPY --from=build /repo/apps/api/prisma ./prisma
COPY --from=build /repo/apps/api/prisma.config.ts ./prisma.config.ts
COPY --from=build /repo/apps/web/dist /app/web
# Só o diretório de dados é gravável pelo usuário da aplicação.
RUN mkdir -p /app/data && chown node:node /app/data
USER node
EXPOSE 3000
CMD ["sh", "-c", "prisma migrate deploy && exec node dist/main.js"]
