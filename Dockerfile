FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Node 24/26 traen su propio localStorage y tapan el de jsdom en las pruebas.
RUN npm run build && NODE_OPTIONS=--no-experimental-webstorage npm test

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8789 POS_DIR=/app/dist
COPY servidor/index.mjs servidor/
COPY --from=build /app/dist dist
USER node
EXPOSE 8789
ARG POS_VERSION=desconocida
ENV POS_VERSION=$POS_VERSION
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:8789/salud').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "servidor/index.mjs"]
