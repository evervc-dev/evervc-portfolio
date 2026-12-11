# ---------- build ----------
FROM eclipse-temurin:25-jdk-alpine AS build
WORKDIR /src
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN ./mvnw -B -q dependency:go-offline
COPY src/ src/
RUN ./mvnw -B -q package -DskipTests \
 && java -Djarmode=tools -jar target/devfolio-api.jar extract --layers --launcher --destination target/extracted

# ---------- runtime ----------
FROM eclipse-temurin:25-jre-alpine
ARG VERSION=0.0.0
LABEL org.opencontainers.image.title="devfolio-api" \
      org.opencontainers.image.source="https://github.com/evervc-dev/evervc-portfolio" \
      org.opencontainers.image.version="${VERSION}"
RUN addgroup -S spring && adduser -S spring -G spring && apk add --no-cache wget
WORKDIR /app
# Capas en orden de menos a más cambiantes: los pushes solo suben la capa de la app.
COPY --from=build /src/target/extracted/dependencies/ ./
COPY --from=build /src/target/extracted/spring-boot-loader/ ./
COPY --from=build /src/target/extracted/snapshot-dependencies/ ./
COPY --from=build /src/target/extracted/application/ ./
USER spring:spring
EXPOSE 8080
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75.0 -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Xss512k -XX:+ExitOnOutOfMemoryError"
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/actuator/health/liveness || exit 1
ENTRYPOINT ["java", "org.springframework.boot.loader.launch.JarLauncher"]
