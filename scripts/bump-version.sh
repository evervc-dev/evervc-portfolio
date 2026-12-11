#!/usr/bin/env bash
# Sube la versión SemVer de una app y prepara la rama de release de Gitflow.
#   scripts/bump-version.sh api 1.2.0     → release/api-1.2.0
#   scripts/bump-version.sh web 0.4.1 hotfix
set -euo pipefail
APP=${1:?api|web}; VERSION=${2:?X.Y.Z}; KIND=${3:-release}
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "Versión inválida: $VERSION (usa X.Y.Z)"; exit 1; }
ROOT=$(git rev-parse --show-toplevel)
BASE=$([ "$KIND" = hotfix ] && echo main || echo develop)
git -C "$ROOT" switch "$BASE" && git -C "$ROOT" pull --ff-only || true
git -C "$ROOT" switch -c "$KIND/$APP-$VERSION"
case "$APP" in
  api) (cd "$ROOT/apps/api" && ./mvnw -q versions:set -DnewVersion="$VERSION" -DgenerateBackupPoms=false) ;;
  web) (cd "$ROOT/apps/web" && npm version "$VERSION" --no-git-tag-version >/dev/null) ;;
  *) echo "App desconocida: $APP"; exit 1 ;;
esac
echo "✔ $APP → $VERSION en la rama $KIND/$APP-$VERSION"
echo "  1) Actualiza CHANGELOG.md  2) git commit -am \"chore($APP): release $VERSION\"  3) abre PR a main"
echo "  Tras el merge: git tag $APP-v$VERSION && git push origin $APP-v$VERSION  y abre un PR main → develop"
