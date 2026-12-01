//go:build ignore

package main

import (
	"github.com/99designs/gqlgen/graphql/playground"
	"net/http/httptest"
	"os"
)

func main() {
	w := httptest.NewRecorder()
	playground.Handler("GraphQL playground", "/query")(w, httptest.NewRequest("GET", "/", nil))
	if _, err := os.Stdout.Write(w.Body.Bytes()); err != nil {
		panic(err)
	}
}
