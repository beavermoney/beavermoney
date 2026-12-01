FROM golang:1.26.8-bookworm AS build
WORKDIR /src
COPY apps/api/go.mod apps/api/go.sum ./
RUN go mod download
COPY apps/api .
RUN CGO_ENABLED=0 go build -o /server ./cmd/server

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /server ./server
COPY apps/api/ent/migrate/migrations ./ent/migrate/migrations
ENV PORT=8080
EXPOSE 8080
CMD ["./server"]
