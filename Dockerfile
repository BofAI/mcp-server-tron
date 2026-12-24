FROM node:24.24.0-trixie-slim@sha256:fc3d17e5f2086c620cceb5410af6a7b1e44e6e3079865fbd991101784c896fe6 AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src/ ./src/
RUN npm run build
RUN npm prune --omit=dev && install -d -m 0750 /image/logs /image/home
RUN dpkg-query -s dash > /image/dash.status

FROM gcr.io/distroless/nodejs24-debian13:nonroot@sha256:5fdb66b60fd1637afb585b529db7d4a3c58df77d6deecae93e6fb918844497fe AS runtime

WORKDIR /app

COPY package.json docker-start.cjs ./
COPY --chmod=0755 docker-start.sh ./
COPY --from=builder /usr/bin/dash /usr/bin/sh
COPY --from=builder /image/dash.status /var/lib/dpkg/status.d/dash
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/build ./build
COPY --from=builder --chown=1000:1000 /image/logs /app/logs
COPY --from=builder --chown=1000:1000 /image/home /home/node

USER 1000:1000

ENV NODE_ENV=production
ENV HOME=/home/node
ENV PATH=/nodejs/bin:$PATH
ENV MCP_HOST=0.0.0.0
ENV MCP_PORT=3001
ENV MCP_LOG_DIR=/app/logs

EXPOSE 3001

ENTRYPOINT ["./docker-start.sh"]
