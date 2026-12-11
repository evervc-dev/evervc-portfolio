# Módulo `analytics`

Dashboard del admin y auditoría: artículos más leídos, preguntas más frecuentes al RAG, preguntas **sin respuesta**
(huecos de contenido) e historial de accesos.

**Paquete:** `com.evervc.devfolio.analytics` · **Escucha:** `LoginAttempted`, `ChatQuestionAsked` · **Usa:** `blog.BlogMetrics`

## Requisitos

| ID | Requisito | Verificado por |
|---|---|---|
| ANA-FR-01 | KPIs del periodo (7/30/90 días): artículos publicados, vistas, preguntas, logins fallidos | `ApiFlowIT#dashboardAggregatesAuditTrail` |
| ANA-FR-02 | Top de artículos por vistas únicas y reacciones | `BlogMetrics` |
| ANA-FR-03 | Preguntas frecuentes (normalizadas: minúsculas, sin acentos ni signos) y preguntas sin fuentes | `AuditRepository` |
| ANA-FR-04 | Últimos intentos de login con resultado, etapa (contraseña/TOTP) y motivo; el visitante se guarda como hash diario, nunca la IP | `login_audits` |
| ANA-NFR-01 | La auditoría se registra **después del commit** y no ralentiza el chat ni el login | `@ApplicationModuleListener` |
| ANA-NFR-02 | Retención de **180 días** (purga diaria 03:30 UTC) | `AuditListener` |
| ANA-NFR-03 | Las preguntas del chat se guardan sin IP; solo el `sessionId` aleatorio del navegador | `chat_audit_logs` |

## API
`GET /api/v1/admin/analytics?days=30` → `{publishedPosts, views, failedLogins, topPosts[], topQuestions[], unanswered[], chatsPerDay[], recentLogins[]}`

## Datos (V6)
`login_audits`, `chat_audit_logs`.
