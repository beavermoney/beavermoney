package seed

import (
	"context"
	"fmt"

	"corgimoney.com/ent"
	"corgimoney.com/ent/user"
	"corgimoney.com/internal/contextkeys"
)

// migrateLocalIdentity preserves the seeded user's ID and all household links.
// This runs only through the development seed path, never in production.
func migrateLocalIdentity(ctx context.Context, client *ent.Client) error {
	ctx = contextkeys.NewPrivacyBypassContext(ctx)
	_, err := client.User.Update().
		Where(user.EmailEQ("joey@beavermoney.app")).
		SetEmail("joey@corgimoney.com").Save(ctx)
	if err != nil {
		return fmt.Errorf("migrate local login identity without merging accounts: %w", err)
	}
	return nil
}
