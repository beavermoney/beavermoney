package seed

import (
	"context"
	"net/url"
	"os"
	"testing"

	"corgimoney.com/ent"
	_ "corgimoney.com/ent/runtime"
	"corgimoney.com/internal/contextkeys"
	_ "github.com/lib/pq"
)

func TestLocalIdentityMigrationPreservesID(t *testing.T) {
	dsn := os.Getenv("REVIEW_TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("requires disposable PostgreSQL fixture")
	}
	u, err := url.Parse(dsn)
	if err != nil || u.Path != "/corgi_review_compat_test" {
		t.Fatal("requires corgi_review_compat_test")
	}
	client, err := ent.Open("postgres", dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer func() {
		if err := client.Close(); err != nil {
			t.Error(err)
		}
	}()
	ctx := contextkeys.NewPrivacyBypassContext(context.Background())
	tx, err := client.Tx(ctx)
	if err != nil {
		t.Fatal(err)
	}
	defer func() {
		if err := tx.Rollback(); err != nil {
			t.Error(err)
		}
	}()
	local := tx.Client()
	before, err := local.User.Create().SetEmail("joey@beavermoney.app").SetName("Local rename test").Save(ctx)
	if err != nil {
		t.Fatal(err)
	}
	for range 2 {
		if err := migrateLocalIdentity(ctx, local); err != nil {
			t.Fatal(err)
		}
	}
	after, err := local.User.Get(ctx, before.ID)
	if err != nil {
		t.Fatal(err)
	}
	if after.Email == nil || *after.Email != "joey@corgimoney.com" || after.Name != before.Name {
		t.Fatalf("identity not preserved: id=%d email=%v", after.ID, after.Email)
	}
}
