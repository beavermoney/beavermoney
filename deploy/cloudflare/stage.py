"""Prepare and deploy only to the authenticated CorgiMoney account."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
from urllib.parse import urlsplit

here = Path(__file__).resolve().parent
args = argparse.ArgumentParser()
args.add_argument("--hyperdrive-id", required=True)
args.add_argument("--web-url", required=True)
args.add_argument("--google-redirect-url", required=True)
args.add_argument("--frankfurter-url", required=True)
args.add_argument("--secrets-file", required=True, type=Path)
args.add_argument("--dry-run", action="store_true")
options = args.parse_args()
if not re.fullmatch(r"[0-9a-f]{32}", options.hyperdrive_id):
    args.error("expected the staging Hyperdrive configuration ID")
for url in (options.web_url, options.google_redirect_url, options.frankfurter_url):
    parsed = urlsplit(url)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        args.error("staging endpoints require HTTPS URLs without credentials")
secrets = options.secrets_file.resolve()
required = {"JWT_SECRET", "SESSION_SECRET", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "SENTRY_DSN"}
values = json.loads(secrets.read_text())
if set(values) != required or not all(isinstance(v, str) and v for v in values.values()):
    args.error("provide a staging JSON secrets file with these keys: " + ", ".join(sorted(required)))

wrangler = os.environ.get("WRANGLER", "wrangler")
info = json.loads(subprocess.check_output([wrangler, "whoami", "--json"]))
matches = [a for a in info["accounts"] if a["name"].casefold() == "corgimoney"]
if len(matches) != 1:
    raise SystemExit("expected one authenticated Cloudflare account named CorgiMoney")
account_id = matches[0]["id"]
config = json.loads((here / "wrangler.jsonc").read_text())
config.update(account_id=account_id,
              hyperdrive=[{"binding":"HYPERDRIVE","id":options.hyperdrive_id}],
              vars={"WEB_URL":options.web_url,"GOOGLE_REDIRECT_URL":options.google_redirect_url,
                    "FRANKFURTER_BASE_URL":options.frankfurter_url})
path = here / "wrangler.generated.json"
path.write_text(json.dumps(config, indent=2))
env = {**os.environ, "CLOUDFLARE_ACCOUNT_ID":account_id}
subprocess.run([wrangler,"deploy","--config",str(path),"--secrets-file",str(secrets),
                *(["--dry-run"] if options.dry_run else [])],env=env,check=True)
