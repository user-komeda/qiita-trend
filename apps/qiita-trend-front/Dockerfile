FROM ghcr.io/user-komeda/docker_node_private:main@sha256:2c5740b2ecaf364fd56e302f77a54469bed81ed2f08bfd4dd59d7f925f401e0d AS base
ENV YARN_IGNORE_PATH=1
RUN node -e 'if (!process.versions.node.startsWith("26.15.")) { throw new Error("Expected Node.js 26.15.x, got " + process.version); }' && \
    test "$(yarn --version)" = "4.19.0"

FROM base AS builder
WORKDIR /app

COPY . .

RUN yarn dlx turbo@2.11.17 prune --scope=qiita-trend-front --docker

FROM base AS installer
WORKDIR /app

RUN mkdir -p -m 0700 ~/.ssh && \
    ssh-keyscan github.com >> ~/.ssh/known_hosts

COPY --from=builder /app/out/json/ ./
COPY --from=builder /app/.yarnrc.yml ./.yarnrc.yml
COPY --from=builder /app/.nvmrc ./.nvmrc
COPY --from=builder /app/.yarn/plugins/ ./.yarn/plugins/

RUN --mount=type=ssh \
    GIT_SSH_COMMAND="ssh -o StrictHostKeyChecking=yes" \
    yarn install --immutable

COPY --from=builder /app/out/full/ ./

RUN yarn build


FROM base AS runner
WORKDIR /app

COPY --from=installer /app/apps/qiita-trend-front/.next/standalone ./
COPY --from=installer /app/apps/qiita-trend-front/.next/static ./apps/qiita-trend-front/.next/static
COPY --from=installer /app/apps/qiita-trend-front/public ./apps/qiita-trend-front/public

COPY --from=installer /app/node_modules/infisicalLauncher/dist/index.cjs /app/infisicalLauncher.cjs


USER 1001:1001

CMD ["node", "/app/infisicalLauncher.cjs", "--path=/qiitaTrend/next", "--", "node", "./apps/qiita-trend-front/server.js"]