package config

import "testing"

func TestProductionMode(t *testing.T) {
	for _, tc := range []struct {
		name, appEnv, railway string
		want, wantErr         bool
	}{
		{"cloudflare", "production", "", true, false},
		{"staging security", "staging", "", true, false},
		{"railway compatibility", "", "existing", true, false},
		{"explicit development", "development", "existing", false, false},
		{"local default", "", "", false, false},
		{"reject typo", "prodution", "", false, true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			t.Setenv("APP_ENV", tc.appEnv)
			t.Setenv("RAILWAY_PROJECT_NAME", tc.railway)
			got, err := productionMode()
			if (err != nil) != tc.wantErr || got != tc.want {
				t.Fatalf("got (%v, %v), want (%v, error=%v)", got, err, tc.want, tc.wantErr)
			}
		})
	}
}

func TestStagingStartupSettings(t *testing.T) {
	t.Setenv("APP_ENV", "staging")
	t.Setenv("POSTGRES_URL", "postgres://unused")
	t.Setenv("WEB_URL", "https://staging.example.invalid")
	t.Setenv("PORT", "3000")
	t.Setenv("SESSION_SECRET", "test-session")
	t.Setenv("JWT_SECRET", "test-jwt")
	t.Setenv("RUN_MIGRATIONS", "false")
	t.Setenv("TRUST_CLOUDFLARE_PROXY", "true")
	cfg, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	if !cfg.IsProd || cfg.RunMigrations || !cfg.TrustCloudflareProxy {
		t.Fatalf("unsafe staging configuration")
	}
}
