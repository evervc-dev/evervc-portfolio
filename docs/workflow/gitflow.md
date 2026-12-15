# Flujo de trabajo · Gitflow

```mermaid
gitGraph
  commit id: "0.1.0" tag: "api-v0.1.0"
  branch develop
  checkout develop
  branch feature/blog-search
  commit id: "feat(blog): búsqueda"
  checkout develop
  merge feature/blog-search
  branch release/all-0.2.0
  commit id: "chore: release 0.2.0"
  checkout main
  merge release/all-0.2.0 tag: "api-v0.2.0 · web-v0.2.0"
  checkout develop
  merge main
  checkout main
  branch hotfix/api-0.2.1
  commit id: "fix(auth)"
  checkout main
  merge hotfix/api-0.2.1 tag: "api-v0.2.1"
  checkout develop
  merge main
```

## Ramas

| Rama | Nace de | Se fusiona en | Despliega |
|---|---|---|---|
| `main` | — | — | **Producción**, solo mediante tags `api-vX.Y.Z` / `web-vX.Y.Z` |
| `develop` | `main` | — | **Staging** (imagen `:develop`) en cada push |
| `feature/<tema>` | `develop` | `develop` | CI |
| `bugfix/<tema>` | `develop` o `release/*` | la misma | CI |
| `docs/<tema>`, `chore/<tema>` | `develop` | `develop` | CI |
| `dependabot/…` (automáticas) | `develop` | `develop` | CI |
| `release/<api\|web\|all>-X.Y.Z` | `develop` | `main` **y** `develop` | CI |
| `hotfix/<api\|web\|all>-X.Y.Z` | `main` | `main` **y** `develop` | CI |

Las reglas las hace cumplir `.github/workflows/gitflow.yml` (origen permitido por destino, nombre SemVer en
release/hotfix y título del PR en Conventional Commits).

## Ciclo de una release

```bash
scripts/bump-version.sh api 0.2.0          # crea release/api-0.2.0 y sube la versión en pom.xml
# editar CHANGELOG.md → commit → PR release/api-0.2.0 → main (squash NO: merge commit)
git switch main && git pull
git tag api-v0.2.0 && git push origin api-v0.2.0   # ← dispara el deploy a producción
gh pr create --base develop --head main --title "chore: sync main → develop"   # devolver la release a develop
```

> **Sube los tags de uno en uno** (o como mucho 3 por `git push`). GitHub no crea eventos cuando se empujan más de
> 3 tags a la vez, y entonces no se construye la imagen ni se despliega. Si pasó, re-empuja el tag:
> `git push origin :refs/tags/api-v0.2.0 && git push origin api-v0.2.0` (apunta al mismo commit).

`scripts/bump-version.sh web 0.1.1 hotfix` hace lo mismo desde `main` para un hotfix.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/es/): `feat(blog): …`, `fix(auth): …`, `docs: …`,
`chore(ci): …`. El *scope* es el módulo (`auth`, `portfolio`, `blog`, `ai`, `media`, `analytics`, `web`, `admin`,
`infra`, `ci`). `feat!:` o `BREAKING CHANGE:` en el cuerpo ⇒ versión mayor.

## Protección de ramas (configurar en GitHub)

- `main`: PR obligatorio, checks `API · CI/CD / test`, `Web · CI/CD / test`, `Gitflow · reglas de PR` en verde; sin push directo.
- `develop`: PR obligatorio con checks en verde.
- Environment `production`: *required reviewers* = tú (aprobación manual del deploy).

## CI/CD

| Workflow | Disparo | Trabajos |
|---|---|---|
| `api.yml` | cambios en `apps/api/**` | `test` (SemVer, `mvnw verify` con Testcontainers, artefactos con reportes y diagramas) → `image` (GHCR) → `deploy` (webhook Coolify) |
| `web.yml` | cambios en `apps/web/**` | `test` (SemVer, lint, typecheck, vitest, build) → `image` → `deploy` |
| `gitflow.yml` | PR | reglas de ramas y título |
| Dependabot | semanal | PRs a `develop` agrupados (Spring, Next/React, Actions). Ignora las versiones mayores de TypeScript hasta que `typescript-eslint` las soporte |

`image` y `deploy` solo corren en push a `develop` (staging) o en tags de versión (producción); en ramas `feature/*`
y PRs solo hay CI. Si Coolify no está configurado en un environment, el deploy se omite con un aviso, no falla.
