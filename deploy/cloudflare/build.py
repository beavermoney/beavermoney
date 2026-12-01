#!/usr/bin/env python3
"""Build the staging Wasm with the normal Go compiler and Worker-only dependencies."""
import json
import os
from pathlib import Path
import shutil
import subprocess

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = HERE / "build"
DEPS = OUT / "deps"
FORK = "github.com/corgimoney/ent@v0.0.0-20261201064853-e6f3fea90ab4"
os.chdir(ROOT)
os.environ.pop("GOROOT", None)
os.environ["GOTOOLCHAIN"] = "go1.27.3"


def go(*args, capture=False, env=None):
    return subprocess.run(["go", *map(str, args)], check=True, capture_output=capture,
                          text=True, env=env).stdout


def source(module, expected):
    info = json.loads(go("mod", "download", "-json", module, capture=True))
    if info["Version"] != expected:
        raise ValueError(f"Review the Worker adaptation for {module} {info['Version']}")
    return Path(info["Dir"])


def replace_once(text, before, after):
    if text.count(before) != 1:
        raise ValueError(f"Worker build source changed near {before!r}")
    return text.replace(before, after)


# The upstream generator owns and recreates its output directory.
go("run", "github.com/syumai/workers-go/cmd/workers-assets-gen", "-mode=go", "-o", OUT)
shutil.copyfile(HERE / "runtime.mjs", OUT / "runtime.mjs")
DEPS.mkdir()
mod = DEPS / "worker.mod"
shutil.copyfile(ROOT / "go.mod", mod)
checksums = (ROOT / "go.sum").read_text() + (HERE / "fork.sum").read_text()
mod.with_suffix(".sum").write_text(checksums)
go("mod", "edit", f"-modfile={mod}", f"-replace=entgo.io/ent={FORK}")

# entgql's runtime and generator share one upstream package. Keep the pinned
# runtime files verbatim apart from two generator-only annotation helpers.
contrib = source("entgo.io/contrib", "v0.7.0")
runtime = DEPS / "contrib"
(runtime / "entgql").mkdir(parents=True)
for name in ("go.mod", "LICENSE"):
    shutil.copy(contrib / name, runtime / name)
for name in ("transaction.go", "pagination.go", "error.go"):
    shutil.copy(contrib / "entgql" / name, runtime / "entgql")
annotation = (contrib / "entgql/annotation.go").read_text()
for start, end in [("func (c FieldConfig) fieldName(", "func (c *FieldConfig) merge("),
                   ("// annotation extracts", "var (")]:
    begin = annotation.index(start)
    annotation = annotation[:begin] + annotation[annotation.index(end, begin):]
annotation = replace_once(annotation, '"entgo.io/ent/entc/gen"', "")
(runtime / "entgql/annotation.go").write_text(annotation)
go("mod", "edit", f"-modfile={mod}", f"-replace=entgo.io/contrib={runtime}")

# Supply a Fetch-capable transport to the pinned Sentry OTLP exporter.
sentry = source("github.com/getsentry/sentry-go/otel/otlp", "v0.49.0")
exporter = DEPS / "otlp"
exporter.mkdir()
for name in ("go.mod", "LICENSE"):
    shutil.copy(sentry / name, exporter / name)
code = (sentry / "span_exporter.go").read_text()
code = replace_once(code, 'import (', 'import (\n"net/http"')
code = replace_once(code, 'otlptracehttp.WithEndpoint(otlpURL.Host),',
                    'otlptracehttp.WithHTTPClient(&http.Client{Transport: &http.Transport{}}),\n'
                    'otlptracehttp.WithEndpoint(otlpURL.Host),')
(exporter / "span_exporter.go").write_text(code)
go("mod", "edit", f"-modfile={mod}", f"-replace=github.com/getsentry/sentry-go/otel/otlp={exporter}")

# Overlay only the unused Ent auto-migration handle in this deployment. Native
# migration commands and checked-in generated files retain their normal API.
client = ROOT / "ent/client.go"
code = client.read_text()
for line in ['\t"corgimoney.com/ent/migrate"\n', '\tSchema *migrate.Schema\n',
             '\tc.Schema = migrate.NewSchema(c.driver)\n']:
    code = replace_once(code, line, "")
(DEPS / "client.go").write_text(code)
html = go("run", HERE / "render.go", capture=True)
(DEPS / "playground.go").write_text("package main\nconst playgroundHTML = " + json.dumps(html) + "\n")
overlay = DEPS / "overlay.json"
overlay.write_text(json.dumps({"Replace": {
    str(client): str(DEPS / "client.go"),
    str(ROOT / "cmd/server/playground_worker.go"): str(DEPS / "playground.go"),
}}))
go("build", "-trimpath", "-mod=readonly", f"-modfile={mod}", f"-overlay={overlay}",
   "-tags=grpcnotrace", "-ldflags=-s -w", "-o", OUT / "raw.wasm", "./cmd/server",
   env={**os.environ, "GOOS":"js", "GOARCH":"wasm", "CGO_ENABLED":"0"})
subprocess.run(["wasm-opt", "--enable-bulk-memory", "--enable-nontrapping-float-to-int",
                "-Oz", OUT / "raw.wasm", "-o", OUT / "app.wasm"], check=True)
(OUT / "raw.wasm").unlink()
print(f"Worker Wasm: {(OUT / 'app.wasm').stat().st_size / 2**20:.2f} MiB")
