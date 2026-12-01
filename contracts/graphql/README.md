# GraphQL contract

`schema.graphql` is generated from `apps/api/gql/*.graphql` by `pnpm schema`.
Do not edit it manually. Run `just generate` after backend schema changes.
Web Relay operations stay beside their consuming components. A future Swift
client will consume this schema with its own operations and generated types.
