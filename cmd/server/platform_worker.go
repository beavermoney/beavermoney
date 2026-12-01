//go:build js && wasm

package main

import (
	"context"
	"errors"
	"io"
	"log/slog"
	"net"
	"net/http"

	"time"

	"corgimoney.com/cmd/server/config"
	"corgimoney.com/ent"
	"corgimoney.com/internal/frankfurter"
	"corgimoney.com/internal/market/stock"
	"entgo.io/ent/dialect"
	entsql "entgo.io/ent/dialect/sql"
	"github.com/getsentry/sentry-go"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/stdlib"
	"github.com/syumai/workers-go"
	"github.com/syumai/workers-go/cloudflare"
	"github.com/syumai/workers-go/exp/cloudflare/hyperdrive"
	sdktrace "go.opentelemetry.io/otel/sdk/trace"
)

func main() {
	// A Worker always uses hosted auth and secure cookies, including staging.
	cfg := &config.Config{
		IsProd:             true,
		WebURL:             cloudflare.Getenv("WEB_URL"),
		JWTSecret:          cloudflare.Getenv("JWT_SECRET"),
		SessionSecret:      cloudflare.Getenv("SESSION_SECRET"),
		GoogleClientID:     cloudflare.Getenv("GOOGLE_CLIENT_ID"),
		GoogleClientSecret: cloudflare.Getenv("GOOGLE_CLIENT_SECRET"),
		GoogleRedirectURL:  cloudflare.Getenv("GOOGLE_REDIRECT_URL"),
		AuthProxyURL:       cloudflare.Getenv("AUTH_PROXY_URL"),
		SentryDSN:          cloudflare.Getenv("SENTRY_DSN"),
		FrankfurterBaseURL: cloudflare.Getenv("FRANKFURTER_BASE_URL"),
	}
	var err error
	if cfg.WebURL == "" || cfg.JWTSecret == "" || cfg.SessionSecret == "" {
		err = errors.New("missing WEB_URL, JWT_SECRET or SESSION_SECRET")
	} else {
		http.DefaultTransport = &http.Transport{}
		err = run(cfg)
	}
	if err != nil {
		slog.Error("Worker initialization failed", "error", err)
		workers.Serve(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
			http.Error(w, "Service unavailable", http.StatusServiceUnavailable)
		}))
	}
}

func openDatabase(_ *config.Config) (*ent.Client, error) {
	h, err := hyperdrive.NewHyperdrive("HYPERDRIVE")
	if err != nil {
		return nil, err
	}
	c, err := pgx.ParseConfig(h.ConnectionString())
	if err != nil {
		return nil, errors.New("invalid Hyperdrive connection settings")
	}
	c.LookupFunc = func(_ context.Context, host string) ([]string, error) { return []string{host}, nil }
	c.DialFunc = func(ctx context.Context, network, addr string) (net.Conn, error) {
		if err := ctx.Err(); err != nil {
			return nil, err
		}
		// pgx cancels the dial context after connecting. Socket lifetime is
		// bounded by db.Close at the end of this Worker invocation.
		socket, err := h.Connect(context.WithoutCancel(ctx))
		if err != nil {
			return nil, err
		}
		return bridgeSocket(socket, addr), nil
	}
	db := stdlib.OpenDB(*c)
	db.SetMaxIdleConns(0)
	return ent.NewClient(ent.Driver(entsql.OpenDB(dialect.Postgres, db))), nil
}

// net.Pipe implements cancelable reads and resettable deadlines. Keep the JS
// socket pumps on their original deadlines and close both ends on disconnect.
func bridgeSocket(socket net.Conn, addr string) net.Conn {
	app, pump := net.Pipe()
	go func() {
		defer pump.Close()
		defer socket.Close()
		_, _ = io.Copy(socket, pump)
	}()
	go func() {
		defer pump.Close()
		_, _ = io.Copy(pump, socket)
	}()
	return remoteConn{Conn: app, addr: workerAddr(addr)}
}

type workerAddr string

func (a workerAddr) Network() string { return "tcp" }
func (a workerAddr) String() string  { return string(a) }

type remoteConn struct {
	net.Conn
	addr workerAddr
}

func (c remoteConn) RemoteAddr() net.Addr { return c.addr }

// The native release command performs migrations and setup once per release.
func prepareData(context.Context, *config.Config, *ent.Client, *frankfurter.ClientWithResponses, *stock.Client, *slog.Logger) error {
	return nil
}

func serve(cfg *config.Config, r http.Handler, tp *sdktrace.TracerProvider) error {
	workers.Serve(http.HandlerFunc(func(w http.ResponseWriter, req *http.Request) {
		req.Host = req.URL.Host
		req.RequestURI = req.URL.RequestURI()
		req.Header.Set("X-Forwarded-Proto", req.URL.Scheme)
		r.ServeHTTP(w, req)
		if cfg.SentryDSN != "" {
			cloudflare.WaitUntil(func() {
				ctx, cancel := context.WithTimeout(context.Background(), 4*time.Second)
				defer cancel()
				if err := tp.ForceFlush(ctx); err != nil {
					slog.Error("trace flush", "error", err)
				}
				sentry.FlushWithContext(ctx)
			})
		}
	}))
	return nil
}

func playgroundHandler() http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=UTF-8")
		_, _ = io.WriteString(w, playgroundHTML)
	})
}

func sentryHTTPClient() *http.Client { return http.DefaultClient }
