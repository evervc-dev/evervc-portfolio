package com.evervc.devfolio.support;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;

/** Contexto completo + PostgreSQL 18 con pgvector real (Testcontainers) + IA falsa. */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@SpringBootTest(properties = {
        "spring.ai.model.chat=none",
        "spring.ai.model.embedding.text=none",
        "spring.ai.google.genai.api-key=test-not-used",
        "spring.ai.google.genai.embedding.api-key=test-not-used",
        "app.security.jwt-secret=integration-test-secret-0123456789abcdef",
        "app.security.encryption-key=integration-encryption-key",
        "app.security.cookie-secure=false",
        "app.security.admin-email=admin@evervc.dev",
        "app.security.admin-password=correct-horse-battery",
        "app.ai.chat-requests-per-minute=3",
        "app.ai.similarity-threshold=0.05"
})
@AutoConfigureMockMvc
@Import({PostgresContainerConfig.class, FakeAiConfig.class})
public @interface IntegrationTest {}
