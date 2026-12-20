package com.evervc.devfolio;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.evervc.devfolio.portfolio.application.PortfolioService;
import com.evervc.devfolio.portfolio.application.PortfolioService.RecommendationCommand;
import com.evervc.devfolio.portfolio.domain.Recommendation;
import com.evervc.devfolio.shared.web.ConflictException;
import com.evervc.devfolio.support.PostgresContainerConfig;
import com.evervc.devfolio.translation.application.TranslationService;
import java.util.Map;
import java.util.function.BooleanSupplier;
import org.assertj.core.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;

/** Con AI_ENABLED=false y SIN clave de Gemini la API arranca, no crea clientes de IA y el inglés se escribe a mano. */
@SpringBootTest(properties = {
        "AI_ENABLED=false", "GEMINI_API_KEY=",
        "app.security.jwt-secret=integration-test-secret-0123456789abcdef", "app.security.encryption-key=integration-encryption-key",
        "app.security.cookie-secure=false"
})
@AutoConfigureMockMvc
@Import(PostgresContainerConfig.class)
class AiDisabledIT {

    @Autowired ApplicationContext ctx;
    @Autowired MockMvc mvc;
    @Autowired JdbcClient jdbc;
    @Autowired PortfolioService portfolio;
    @Autowired TranslationService translations;

    @Test
    void nothingCanReachTheProvider() throws Exception {
        for (Class<?> c : new Class<?>[] {ChatModel.class, EmbeddingModel.class, VectorStore.class, ChatClient.Builder.class})
            assertThat(ctx.getBeanNamesForType(c)).as(c.getSimpleName()).isEmpty();
        mvc.perform(get("/api/v1/public/site")).andExpect(status().isOk()).andExpect(jsonPath("$.ai").value(false));
        mvc.perform(post("/api/v1/public/ai/chat").contentType(MediaType.APPLICATION_JSON).content("{\"question\":\"hola\"}")).andExpect(status().isNotFound());
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
    }

    @Test
    void englishIsWrittenByHandEvenForRecommendations() throws Exception {
        var saved = portfolio.saveRecommendation(null, new RecommendationCommand("Rosa Manual", null, null, Recommendation.Relationship.CLIENT,
                Map.of("es", "Cita sin máquina"), null, null, null, true, 0));
        var item = translations.items().stream().filter(i -> i.source().equals("Cita sin máquina")).findFirst().orElseThrow();
        assertThat(item.text()).isNull();
        assertThat(item.authored()).isTrue();
        Assertions.assertThatThrownBy(translations::request).isInstanceOf(ConflictException.class).hasMessageContaining("IA está desactivada");

        translations.edit(item.id(), "Quote without a machine");
        mvc.perform(get("/api/v1/public/portfolio?locale=en"))
                .andExpect(jsonPath("$.recommendations[?(@.authorName == 'Rosa Manual')].quote").value("Quote without a machine"));

        // Aun sin IA, al retirarla se borra su traducción
        portfolio.deleteRecommendation(saved.getId());
        waitUntil(() -> jdbc.sql("select count(*) from translations where source_hash = ?").param(item.id()).query(Long.class).single() == 0);
    }

    private static void waitUntil(BooleanSupplier done) throws InterruptedException {
        for (int i = 0; i < 100 && !done.getAsBoolean(); i++) Thread.sleep(50);
        assertThat(done.getAsBoolean()).isTrue();
    }
}
