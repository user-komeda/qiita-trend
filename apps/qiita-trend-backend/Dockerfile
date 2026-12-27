FROM ghcr.io/user-komeda/docker_node:sha-b79b8f3@sha256:c7dab7feda9e951d97591be390ad56d8b27ac0ca90450227805ba110a08e29c3 AS base

FROM base AS builder
WORKDIR /app
COPY . .
RUN yarn dlx turbo@2.11.14 prune --scope=qiita-trend-backend --docker

FROM base AS installer
WORKDIR /app

RUN microdnf install -y git openssh-clients && \
    microdnf clean all && \
    mkdir -p -m 0700 ~/.ssh && \
    ssh-keyscan github.com >> ~/.ssh/known_hosts

COPY --from=builder /app/out/json/ ./
COPY --from=builder /app/.yarnrc.yml ./.yarnrc.yml
COPY --from=builder /app/.yarn/releases/ ./.yarn/releases/

RUN --mount=type=ssh \
    GIT_SSH_COMMAND="ssh -o StrictHostKeyChecking=yes" \
    yarn install --immutable

COPY --from=builder /app/out/full/ ./

RUN yarn build


FROM base AS runner
WORKDIR /app


COPY --from=installer /app/apps/qiita-trend-backend/package.json /app/package.json
COPY --from=installer /app/node_modules/ /app/node_modules/
COPY --from=installer /app/apps/qiita-trend-backend/dist/ /app/dist/
COPY --from=installer /app/apps/qiita-trend-backend/script/ /app/script/
COPY --from=installer /app/apps/qiita-trend-backend/tsconfig.json /app/tsconfig.json

COPY .env* ./

USER 1001:1001



CMD ["node", "script/with-infisical.cjs", "--path=/qiitaTrend/nest", "--", "node", "script/start.cjs"]