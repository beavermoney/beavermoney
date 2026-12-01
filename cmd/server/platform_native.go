//go:build !js || !wasm

package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"

	"corgimoney.com/cmd/server/config"
	"corgimoney.com/cmd/server/database"
	"corgimoney.com/ent"
	"corgimoney.com/internal/frankfurter"
	"corgimoney.com/internal/market/stock"
	"corgimoney.com/internal/seed"
	"github.com/99designs/gqlgen/graphql/playground"
	sdktrace "go.opentelemetry.io/otel/sdk/trace"
)

func main() {
	if len(os.Args) == 2 && os.Args[1] == "prepare-db" {
		if err := prepareReleaseDatabase(); err != nil {
			slog.Error("database release failed", "error", err)
			os.Exit(1)
		}
		return
	}
	cfg, err := config.Load()
	if err == nil {
		err = run(cfg)
	}
	if err != nil {
		slog.Error("server stopped", "error", err)
		os.Exit(1)
	}
}

func openDatabase(cfg *config.Config) (*ent.Client, error) {
	client, db, err := database.Connect(cfg.PostgresURL)
	if err != nil {
		return nil, err
	}
	if err = database.Migrate(db, slog.Default()); err != nil {
		client.Close()
		return nil, err
	}
	return client, nil
}

func prepareData(ctx context.Context, cfg *config.Config, c *ent.Client, fx *frankfurter.ClientWithResponses, stocks *stock.Client, l *slog.Logger) error {
	if err := seed.Setup(ctx, c, fx, l); err != nil {
		return err
	}
	if !cfg.IsProd {
		return seed.Seed(ctx, c, fx, stocks)
	}
	return nil
}

func playgroundHandler() http.Handler { return playground.Handler("GraphQL playground", "/query") }
func serve(cfg *config.Config, r http.Handler, _ *sdktrace.TracerProvider) error {
	return http.ListenAndServe(":"+cfg.Port, r)
}

func sentryHTTPClient() *http.Client { return nil }

// prepareReleaseDatabase runs once against the selected staging origin using
// the native migration driver and filesystem migration files.
func prepareReleaseDatabase() error {
	url := os.Getenv("POSTGRES_URL")
	if url == "" {
		return errors.New("POSTGRES_URL is required")
	}
	c, err := openDatabase(&config.Config{PostgresURL: url})
	if err != nil {
		return err
	}
	defer c.Close()
	fx, err := frankfurter.NewClientWithResponses(os.Getenv("FRANKFURTER_BASE_URL") + "/v2")
	if err != nil {
		return err
	}
	return seed.Setup(context.Background(), c, fx, slog.Default())
}
