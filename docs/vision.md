# Visión y alcance

**evervc.dev** es el portafolio profesional de Ever, desarrollador backend & cloud. Es a la vez *escaparate* y
*prueba de trabajo*: el propio sitio demuestra lo que promete (APIs seguras, despliegue propio, IA aplicada con criterio).

## Objetivos

1. **Convencer en 30 segundos** a un reclutador o cliente: titular claro, un CTA principal, proyectos reales con su estado en vivo.
2. **Demostrar profundidad técnica** a un par: blog técnico bilingüe, arquitectura documentada, código abierto, CI/CD visible.
3. **Responder preguntas 24/7** con un asistente RAG que solo habla de lo que está publicado y cita sus fuentes.
4. **Publicar sin fricción**: editor Markdown con copiloto IA, traducción al inglés e imágenes por drag & drop.
5. **Costar casi nada**: corre en un i5 de 3.ª gen con 12 GB compartidos con otros proyectos (ver [NFR de recursos](requirements/README.md)).

## Usuarios

| Rol | Necesidad | Superficie |
|---|---|---|
| Visitante / reclutador | Entender perfil, ver proyectos, contactar | Landing, proyectos, chat IA, ⌘K |
| Desarrollador curioso | Leer artículos, explorar | Blog, modo terminal, RSS |
| Ever (admin) | Publicar, editar portafolio, ver métricas | `/admin` con 2FA |

## Fuera de alcance (v0.x)

- Comentarios en el blog (propuesto giscus, [roadmap](#roadmap)).
- Multiusuario en el admin: hay **un** administrador.
- Newsletter / e-mail transaccional.
- Modelos de IA locales (ver [ADR-0002](architecture/adr/0002-gemini-api-over-local-llm.md)).

## Roadmap

| Versión | Contenido |
|---|---|
| 0.1.0 | Este alcance: portafolio, blog, RAG, admin, CI/CD |
| 0.2.0 | Passkeys (WebAuthn) como segundo factor alternativo · giscus |
| 0.3.0 | Búsqueda semántica en el blog (reutiliza los embeddings) · métricas Web Vitals |
| 1.0.0 | Contenido real completo, Lighthouse ≥ 95 en todo, primera versión pública |
