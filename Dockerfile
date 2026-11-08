FROM golang:1.26.8-bookworm AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -o /out/server ./cmd/server && \
    CGO_ENABLED=0 GOOS=linux go build -trimpath -o /out/migrate ./cmd/migrate

FROM gcr.io/distroless/static-debian12:nonroot
WORKDIR /app
COPY --from=build /out/server /out/migrate /app/
COPY ent/migrate/migrations /app/ent/migrate/migrations
ENV APP_ENV=production PORT=3000 RUN_MIGRATIONS=false
EXPOSE 3000
ENTRYPOINT ["/app/server"]
