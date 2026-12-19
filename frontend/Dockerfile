FROM node:26-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/contracts/package.json ./packages/contracts/
COPY backend/package.json ./backend/
COPY frontend/package.json ./frontend/
COPY landing/package.json ./landing/
COPY e2e/package.json ./e2e/

RUN npm ci --workspace=@teamloop/contracts --workspace=frontend --workspace=landing --include-workspace-root=true

COPY packages/contracts ./packages/contracts
COPY frontend ./frontend
COPY landing ./landing

RUN npm run build -w @teamloop/contracts && npm run build -w frontend && npm run build -w landing

FROM nginx:1.29-alpine AS runtime
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html/frontend
COPY --from=build /app/landing/dist /usr/share/nginx/html/landing
EXPOSE 80
