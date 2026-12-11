# ADR-0004 · Records de Java en lugar de Lombok/MapStruct

**Estado:** Aceptado · 2026-12

## Contexto
`detalles.md` sugería Lombok y MapStruct. Con Java 25 los *records* cubren DTOs, eventos y configuración inmutable.

## Decisión
- DTOs, eventos y `AppProperties` son **records**. Entidades JPA: clases con getters explícitos y métodos de dominio
  (`Post.transitionTo`) en lugar de setters indiscriminados.
- Mapeo con métodos estáticos `from(...)` junto al DTO (`PortfolioViews`), sin generadores.

## Consecuencias
- ✅ Sin procesadores de anotaciones: compilación más rápida, sin sorpresas con nuevas versiones de javac.
- ✅ El mapeo es código legible y depurable.
- ⚠️ Algo más de código en entidades; aceptable con ~10 entidades.
