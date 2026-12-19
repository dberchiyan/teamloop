FROM node:26-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/contracts/package.json ./packages/contracts/
COPY backend/package.json ./backend/
COPY frontend/package.json ./frontend/
COPY landing/package.json ./landing/
COPY e2e/package.json ./e2e/

RUN npm ci --workspace=@teamloop/contracts --workspace=backend --include-workspace-root=true

COPY packages/contracts ./packages/contracts
COPY backend ./backend

RUN npm run build -w @teamloop/contracts && npm run build -w backend

FROM node:26-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV TZ=UTC

COPY package.json package-lock.json ./
COPY packages/contracts/package.json ./packages/contracts/
COPY backend/package.json ./backend/
COPY frontend/package.json ./frontend/
COPY landing/package.json ./landing/
COPY e2e/package.json ./e2e/

RUN npm ci --omit=dev --workspace=@teamloop/contracts --workspace=backend --include-workspace-root=false \
  && npm cache clean --force

COPY --from=build /app/packages/contracts/dist ./packages/contracts/dist
COPY --from=build /app/backend/dist ./backend/dist

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/health').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "backend/dist/main.js"]
