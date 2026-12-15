# Requisitos

Los requisitos **funcionales** y los no funcionales propios de cada módulo están en su documento
(`docs/modules/*.md`). Aquí van los **transversales** y la matriz de trazabilidad.

## Requisitos no funcionales transversales

| ID | Categoría | Requisito | Cómo se cumple / mide |
|---|---|---|---|
| SYS-NFR-01 | Recursos | El stack completo cabe en ≤ 2 GB de RAM | Límites en `infra/docker-compose.prod.yml` (≈ 1.9 GB); API medida en ~580 MB |
| SYS-NFR-02 | Recursos | Sin servicios extra (Redis, broker, LLM local) | ADR-0002, ADR-0007; eventos en Postgres |
| SYS-NFR-03 | Rendimiento | TTFB de páginas públicas < 200 ms en producción | ISR por tags; local: 4–7 ms |
| SYS-NFR-04 | Rendimiento | Primer token del chat < 2 s | Streaming SSE, `gemini-3.5-flash-lite` |
| SYS-NFR-05 | Seguridad | OWASP ASVS nivel 2 en autenticación y sesión | ADR-0005, `AUTH-NFR-*` |
| SYS-NFR-06 | Seguridad | Ningún secreto en el repositorio ni en imágenes | Variables de entorno, `.dockerignore`, checklist del PR |
| SYS-NFR-07 | Seguridad | Contenedores sin root, imágenes mínimas | `USER spring` / `USER nextjs`, JRE/Node alpine |
| SYS-NFR-08 | Privacidad | No se guardan IPs ni se usan cookies de seguimiento | Hash diario (`VisitorHasher`), sin analítica de terceros |
| SYS-NFR-09 | Privacidad | Auditoría con retención de 180 días | `ANA-NFR-02` |
| SYS-NFR-10 | Disponibilidad | Healthchecks liveness/readiness; reinicio automático | `HEALTHCHECK`, `restart: unless-stopped` |
| SYS-NFR-11 | Resiliencia | Una caída de Gemini no afecta a la publicación ni a la web | Eventos persistidos y reintentables; `AI-NFR-07` |
| SYS-NFR-12 | Mantenibilidad | Fronteras de módulo verificadas en cada build | `ModularityTest` |
| SYS-NFR-13 | Mantenibilidad | Cada cambio pasa CI (tests, lint, tipos, build) antes de fusionarse | Workflows + protección de ramas |
| SYS-NFR-14 | Trazabilidad | Versiones SemVer reproducibles desde un tag | `versioning.md`, validación en CI |
| SYS-NFR-15 | i18n | Toda la interfaz pública en ES y EN | next-intl, catálogos `messages/*.json` |
| SYS-NFR-16 | Accesibilidad | WCAG 2.2 AA en ambos temas | Tokens con contraste AA, foco visible, navegación por teclado |
| SYS-NFR-17 | SEO | Sitemap, robots, canonical, hreflang, OG y JSON-LD | `WEB-FR-09` |

## Trazabilidad

| Requisito | Prueba automatizada |
|---|---|
| AUTH-FR-02/03, AUTH-NFR-01 | `ApiFlowIT#firstLoginEnrollsTotpAndSetsHttpOnlyCookie` |
| AUTH-NFR-02 | `JwtAndTotpTest#mfaChallengeCannotBeUsedAsSession`, `#mfaChallengeExpiresAfterFiveMinutes` |
| AUTH-NFR-03 | `ApiFlowIT#wrongPasswordIsRejectedWithGenericMessage` |
| AUTH-NFR-06 | `ApiFlowIT#adminMutationsRequireAntiCsrfHeader` |
| AUTH-NFR-07 | `SecurityUtilsTest#cipherRoundTripUsesRandomIv`, `#tamperedCiphertextIsRejected` |
| AUTH-NFR-08 | `JwtAndTotpTest#totpAcceptsCurrentCodeAndRejectsMalformed` |
| BLOG-FR-01/02 | `PostLifecycleTest#firstPublicationFixesPublishedAt` |
| BLOG-FR-03 | `PostLifecycleTest#readingTimeIsComputedOnEdit`, `TextUtilsTest#codeBlocksCountDouble` |
| BLOG-FR-04 | `TextUtilsTest#slugs`, `#slugIsCappedAt120Chars` |
| BLOG-FR-05 | `AutoExcerptTest` |
| BLOG-FR-08/09, BLOG-NFR-03 | `ApiFlowIT#viewsAndReactionsAreAnonymousAndIdempotent`, `SecurityUtilsTest#visitorHashRotatesDailyAndHidesIp` |
| BLOG-FR-11, AI-FR-01 | `ApiFlowIT#publishingAPostMakesItPublicAndIndexesIt` |
| AI-FR-02 | `ApiFlowIT#unpublishingRemovesEmbeddings` |
| AI-FR-04, AI-NFR-01 | `ApiFlowIT#chatStreamsSourcesThenTokensAndIsRateLimited` |
| AI-FR-10 | `CopilotMaskingTest#codeBlocksSurviveRoundTrip` |
| ANA-FR-01, AUTH-FR-05 | `ApiFlowIT#dashboardAggregatesAuditTrail` |
| PORT-FR-01/02 | `ApiFlowIT#publicPortfolioIsLocalized` |
| MEDIA-NFR-02 | `FileSniffingTest#detectsRealTypeIgnoringClaimedContentType` |
| SHARED (IP Cloudflare) | `SecurityUtilsTest#clientIpPrefersCloudflareHeader` |
| SYS-NFR-12 | `ModularityTest#modulesRespectBoundaries` |
| WEB-FR-01/02 | `smoke.spec.ts` "la landing tiene un único CTA primario…" |
| WEB-FR-04 | `smoke.spec.ts` "⌘K abre la paleta…" |
| WEB-FR-05 | `commands.test.ts` (5) + `smoke.spec.ts` "el modo terminal…" |
| WEB-FR-06 | `sse.test.ts` |
| WEB-FR-07 | `format.test.ts` (TOC) |
| WEB-FR-09 | `smoke.spec.ts` "SEO: sitemap, robots y RSS" |
| WEB-FR-11 | `smoke.spec.ts` "en móvil el menú hamburguesa…" |
| ADM-NFR (auth guard) | `smoke.spec.ts` "el panel exige autenticación" |

Requisitos sin prueba automatizada todavía (verificados a mano): PORT-FR-03/06, ADM-FR-01..05, REV-FR-01 (E2E local
documentado en [testing/strategy.md](../testing/strategy.md)). Cubrirlos con Playwright es parte del roadmap 0.2.0.
