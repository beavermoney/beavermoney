package seed

import (
	"context"
	"log/slog"

	"corgimoney.com/ent"
	"corgimoney.com/internal/frankfurter"
)

func Setup(
	ctx context.Context,
	client *ent.Client,
	frankfurterClient *frankfurter.ClientWithResponses,
	logger *slog.Logger,
) error {
	logger.Info("Running database setup")

	logger.Info("Database setup completed successfully")
	return nil
}
