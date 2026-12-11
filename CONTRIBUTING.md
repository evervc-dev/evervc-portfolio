# Contribuir

Proyecto personal, pero con el rigor de un equipo: cada cambio sigue el mismo camino.

1. **Rama** desde `develop`: `feature/<tema>`, `bugfix/<tema>`, `docs/<tema>` ([Gitflow](docs/workflow/gitflow.md)).
2. **Requisito primero**: si cambia comportamiento, actualiza el documento del módulo (`docs/modules/*.md`) con su ID.
3. **Código + test** que lo verifique. Un bug corregido llega con el test que lo habría detectado.
4. **Esquema**: migración Flyway nueva `V<n>__descripcion.sql`; nunca edites una aplicada.
5. **Decisión importante** (tecnología, patrón, trade-off): añade un ADR en `docs/architecture/adr/`.
6. **Commits** en [Conventional Commits](https://www.conventionalcommits.org/es/) con el módulo como scope.
7. **PR** a `develop` rellenando la plantilla; CI debe pasar.

## Reglas de código

- **API**: package-by-feature; otros módulos solo ven el paquete raíz del módulo (eventos, interfaces). Si necesitas
  algo de otro módulo, publica/escucha un evento o expón una interfaz en su raíz. DTOs como `record`.
- **Web**: lógica en `features/<feature>`, primitivas en `components/ui`, colores solo desde tokens de `globals.css`,
  textos solo desde `messages/*.json`.
- Sin secretos en el código, ni en `.env` versionados.

## Comprobaciones locales

```bash
cd apps/api && ./mvnw verify
cd apps/web && npm run lint && npm run typecheck && npm test
```
