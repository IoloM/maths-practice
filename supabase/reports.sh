#!/usr/bin/env bash
# Problem reports sent from the app: list them, see one re-marked with the current code, answer them.
#   supabase/reports.sh list [--all] · show <id> · recheck · reply <id> <status> "<text>" · json [--all]
# (details in scripts/reports.ts). Gets the secret key the way supabase/backup.sh does, without showing it.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/bin:$PATH"
REF="$(npx --no-install supabase projects list -o json 2>/dev/null | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{process.stdout.write((JSON.parse(s).find(p=>p.name==='maths-practice')||{}).id||'')}catch{}})")"
[ -n "$REF" ] || { echo "Not signed in to Supabase — run supabase/setup.sh first."; exit 1; }
SECRET="$(npx --no-install supabase projects api-keys --project-ref "$REF" --reveal -o json 2>/dev/null | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const x=JSON.parse(s);process.stdout.write(((x.find(k=>String(k.api_key).startsWith('sb_secret_'))||x.find(k=>k.name==='service_role'))||{}).api_key||'')})")"
[ -n "$SECRET" ] || { echo "Couldn't get the project's secret key."; exit 1; }
export SUPABASE_URL="https://$REF.supabase.co" SECRET_KEY="$SECRET"
exec npx --no-install tsx scripts/reports.ts "$@"
