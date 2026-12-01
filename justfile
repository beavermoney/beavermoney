[working-directory: 'apps/api']
codegen: oapi
  go generate .

[working-directory: 'apps/api']
oapi:
  go run -mod=mod github.com/oapi-codegen/oapi-codegen/v2/cmd/oapi-codegen@v2.6.0 -config internal/frankfurter/oapi-codegen.yaml internal/frankfurter/openapi.json
  go run -mod=mod github.com/oapi-codegen/oapi-codegen/v2/cmd/oapi-codegen@v2.6.0 -config internal/marketstack/oapi-codegen.yaml internal/marketstack/openapi.json

[working-directory: 'apps/web']
web:
  pnpm dev

[working-directory: 'apps/api']
server:
  air

merge-graphql:
  watchexec -w ./apps/api/gql -e graphql --shell=bash 'node ./scripts/merge-graphql.js'

relay-watch:
  watchexec --exts tsx,ts -w apps/web 'just relay'

[working-directory: 'apps/web']
relay:
  pnpm relay-compiler

compose *args:
  docker-compose --project-name corgimoney -f docker-compose.dev.yml {{args}}

# Start shared infrastructure plus this worktree's app on dedicated ports.
worktree-dev:
  @./scripts/dev-worktree.sh dev

# Print this worktree's frontend URL.
worktree-url:
  @./scripts/dev-worktree.sh url

# Wait until this worktree's frontend and backend are accepting requests.
worktree-ready:
  @./scripts/dev-worktree.sh ready

[working-directory: 'apps/api']
migrate-hash:
  atlas migrate hash --dir file://ent/migrate/migrations --dir-format=golang-migrate

[working-directory: 'apps/api']
migrate name:
  go run -mod=mod ent/migrate/main.go {{name}}

[parallel]
dev: merge-graphql relay-watch

install-web:
  pnpm install

[working-directory: 'apps/marketing']
marketing:
  pnpm dev

# Generate in dependency order.
generate:
  just codegen
  node scripts/merge-graphql.js
  just relay
