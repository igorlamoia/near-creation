#!/usr/bin/env bash
set -Eeuo pipefail

stage=preflight
project_dir=/home/igorlamoia/apps/near-creation
project=near-creation
sha=${1:-}

fail() { printf 'Deploy falhou em %s: %s\n' "$stage" "$*" >&2; exit 1; }

# Called by the EXIT trap.
# shellcheck disable=SC2329
diagnose() {
  local code=$?
  if (( code == 0 )); then return; fi
  printf 'Deploy falhou na etapa: %s (código %s)\n' "$stage" "$code" >&2
  if [[ -d $project_dir/.git && -f $project_dir/.env && -f $project_dir/compose.yaml ]] && command -v docker >/dev/null 2>&1; then
    cd "$project_dir"
    docker compose --env-file .env -f compose.yaml -p "$project" ps --all >&2 || true
    docker compose --env-file .env -f compose.yaml -p "$project" logs --tail=30 --no-color db migrate app 2>&1 |
      sed -E 's#postgres(ql)?://[^[:space:]]+#postgresql://[REDACTED]#g; s#(password|secret|token|key)[=: ][^[:space:]]+#\1=[REDACTED]#Ig' >&2 || true
  fi
}
trap diagnose EXIT

[[ $sha =~ ^[0-9a-f]{40}$ ]] || fail 'SHA inválido'
[[ $(id -un) == igorlamoia ]] || fail 'usuário inesperado'
for tool in git docker flock curl df free stat grep awk sed head tr; do command -v "$tool" >/dev/null 2>&1 || fail "falta $tool"; done
docker info >/dev/null 2>&1 || fail 'sem acesso ao Docker'
docker compose version >/dev/null 2>&1 || fail 'Docker Compose indisponível'
[[ -d $project_dir/.git && -f $project_dir/.env ]] || fail 'repositório Git ou .env ausente'
[[ $(stat -c %a "$project_dir/.env") == 600 ]] || fail '.env deve ter permissão 600'
[[ $(stat -c %U "$project_dir/.env") == igorlamoia ]] || fail '.env deve pertencer a igorlamoia'
grep -Eq '^APP_PORT=3500$' "$project_dir/.env" || fail 'APP_PORT deve ser 3500'
grep -Eq '^DB_PORT=3502$' "$project_dir/.env" || fail 'DB_PORT deve ser 3502'
[[ $(df -Pk "$project_dir" | awk 'NR==2 {print $4}') -ge 5242880 ]] || fail 'menos de 5 GiB livres'
[[ $(free -m | awk '/Mem:/ {print $7}') -ge 1024 ]] || fail 'menos de 1 GiB de memória disponível'
[[ $(git -C "$project_dir" rev-parse --show-toplevel) == "$project_dir" ]] || fail 'diretório não é a raiz do repositório'
origin=$(git -C "$project_dir" remote get-url origin)
[[ $origin == 'git@github-near-creation:igorlamoia/near-creation.git' ]] || fail 'origin não corresponde à Deploy Key esperada'
if git -C "$project_dir" ls-files --error-unmatch .env >/dev/null 2>&1; then fail '.env está versionado; preservação não garantida'; fi

exec 9>"$project_dir/.deploy.lock"
flock -w 1800 9 || fail 'outro deploy continua ativo'
cd "$project_dir"
[[ -z $(git status --porcelain --untracked-files=no) ]] || fail 'checkout contém alterações locais'

stage=fetch
git fetch --no-tags origin main
git cat-file -e "$sha^{commit}" || fail 'SHA solicitado não é um commit disponível na main'
git merge-base --is-ancestor "$sha" FETCH_HEAD || fail 'SHA solicitado não pertence à main remota'
if git cat-file -e "$sha:.env" 2>/dev/null; then fail 'commit solicitado versiona .env'; fi
stage=checkout
git checkout --detach "$sha"

stage=files
for file in compose.yaml Dockerfile package.json package-lock.json drizzle.config.ts drizzle/meta/_journal.json; do
  [[ -f $file ]] || fail "arquivo versionado ausente: $file"
done
[[ -d src && -d drizzle ]] || fail 'código-fonte ou migrations ausentes'
[[ -f .env ]] || fail '.env desapareceu após checkout'

export APP_IMAGE="near-creation-app:$sha" MIGRATE_IMAGE="near-creation-migrate:$sha"
compose=(docker compose --env-file .env -f compose.yaml -p "$project")
stage=config
"${compose[@]}" config --quiet

stage=build
"${compose[@]}" build migrate app

stage=database
"${compose[@]}" up -d --wait db

stage=migration
"${compose[@]}" run --rm --no-deps migrate

stage=app
"${compose[@]}" up -d --no-deps app

stage=health
for ((attempt=1; attempt<=30; attempt++)); do
  if [[ $("${compose[@]}" ps --format json app | head -n 1 | tr -d '\r') == *'"Health":"healthy"'* ]] &&
    curl --fail --silent --max-time 5 http://127.0.0.1:3500/api/health/ready >/dev/null; then
    printf 'Deploy concluído: %s\n' "$sha"
    exit 0
  fi
  sleep 5
done
fail '/api/health/ready indisponível'
