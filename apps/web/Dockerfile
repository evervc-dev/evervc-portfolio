# ---------- deps ----------
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---------- build ----------
FROM node:24-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Variables NEXT_PUBLIC_* se incrustan en el bundle: llegan como build args desde el pipeline
ARG NEXT_PUBLIC_API_URL=https://api.evervc.dev
ARG NEXT_PUBLIC_SITE_URL=https://evervc.dev
ARG NEXT_PUBLIC_MEDIA_HOST=media.evervc.dev
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY=
# Traducción en pausa: "true" reactiva el sitio en inglés (selector, /en, hreflang)
ARG NEXT_PUBLIC_I18N_ENABLED=false
# `:-` también cubre el argumento vacío: el CI pasa `vars.*` y, si la variable no existe en GitHub, llega "" y
# reemplazaría el valor por defecto del ARG (el build fallaba con `new URL("")`).
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL:-https://api.evervc.dev} \
    NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL:-https://evervc.dev} \
    NEXT_PUBLIC_MEDIA_HOST=${NEXT_PUBLIC_MEDIA_HOST:-media.evervc.dev} \
    NEXT_PUBLIC_TURNSTILE_SITE_KEY=$NEXT_PUBLIC_TURNSTILE_SITE_KEY \
    NEXT_PUBLIC_I18N_ENABLED=${NEXT_PUBLIC_I18N_ENABLED:-false}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------- runtime (solo server.js + dependencias trazadas) ----------
FROM node:24-alpine
ARG VERSION=0.0.0
LABEL org.opencontainers.image.title="devfolio-web" \
      org.opencontainers.image.source="https://github.com/evervc-dev/evervc-portfolio" \
      org.opencontainers.image.version="${VERSION}"
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 NODE_OPTIONS=--max-old-space-size=256
RUN addgroup -S nextjs && adduser -S nextjs -G nextjs
COPY --from=build --chown=nextjs:nextjs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nextjs /app/.next/static ./.next/static
COPY --from=build --chown=nextjs:nextjs /app/public ./public
USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/robots.txt >/dev/null || exit 1
CMD ["node", "server.js"]
