.PHONY: install check test-e2e test-e2e-api test-e2e-ui dev-backend dev-frontend dev-landing

install:
	npm ci
	npx simple-git-hooks

check:
	npm run check
	npm run test:unit -w backend
	npm run test:unit -w frontend
	npm run i18n:check -w backend
	npm run openapi:check -w backend
	npm run i18n:check -w frontend
	npm run api:check -w frontend
	@if [ -f .agents/skills/prove-it-works/scripts/check-guards.sh ]; then bash .agents/skills/prove-it-works/scripts/check-guards.sh .; fi

test-e2e:
	npm test -w e2e

test-e2e-api:
	npm run test:api -w e2e

test-e2e-ui:
	npm run test:ui -w e2e

dev-backend:
	npm run start:dev -w backend

dev-frontend:
	npm run dev -w frontend

dev-landing:
	npm run dev -w landing
