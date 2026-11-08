// migrate applies schema changes once, separately from API startup.
package main

import (
	"beavermoney.app/cmd/server/database"
	"log/slog"
	"os"
)

func main() {
	url := os.Getenv("POSTGRES_URL")
	if url == "" {
		slog.Error("POSTGRES_URL is required")
		os.Exit(1)
	}
	client, db, err := database.Connect(url)
	if err != nil {
		slog.Error("database connection failed", "error", err)
		os.Exit(1)
	}
	defer client.Close()
	if err := database.Migrate(db, slog.Default()); err != nil {
		os.Exit(1)
	}
}
