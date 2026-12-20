package com.evervc.devfolio.support;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.document.Document;
import org.springframework.ai.embedding.Embedding;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingRequest;
import org.springframework.ai.embedding.EmbeddingResponse;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import reactor.core.publisher.Flux;

/**
 * Modelos falsos y deterministas: los tests no llaman a Gemini (sin coste, sin red, sin flakiness).
 * El embedding es un "bag of words" con hashing a 768 dimensiones: textos con palabras en común quedan cerca.
 */
@TestConfiguration(proxyBeanMethods = false)
public class FakeAiConfig {

    public static final String CHAT_ANSWER = "Ever usa Spring Security con JWT en cookies [1].";

    /** Petición de GeminiTranslator: el modelo falso "traduce" anteponiendo [en] a cada texto. */
    private static final Pattern TRANSLATION = Pattern.compile("(?s)TEXTOS:\\s*(\\[.*])\\s*FIN");

    @Bean
    EmbeddingModel fakeEmbeddingModel() {
        return new EmbeddingModel() {
            @Override
            public EmbeddingResponse call(EmbeddingRequest request) {
                List<Embedding> out = new ArrayList<>();
                for (int i = 0; i < request.getInstructions().size(); i++) {
                    out.add(new Embedding(vector(request.getInstructions().get(i)), i));
                }
                return new EmbeddingResponse(out);
            }

            @Override
            public float[] embed(Document document) {
                return vector(document.getText());
            }

            @Override
            public int dimensions() {
                return 768;
            }
        };
    }

    @Bean
    ChatModel fakeChatModel() {
        return new ChatModel() {
            @Override
            public ChatResponse call(Prompt prompt) {
                Matcher texts = TRANSLATION.matcher(prompt.getContents());
                return response(texts.find() ? "{\"items\":" + texts.group(1).replace("\"text\":\"", "\"text\":\"[en] ") + "}" : CHAT_ANSWER);
            }

            @Override
            public Flux<ChatResponse> stream(Prompt prompt) {
                return Flux.fromArray(CHAT_ANSWER.split("(?<= )")).map(FakeAiConfig::response);
            }
        };
    }

    static ChatResponse response(String text) {
        return new ChatResponse(List.of(new Generation(new AssistantMessage(text))));
    }

    static float[] vector(String text) {
        float[] v = new float[768];
        for (String w : text.toLowerCase().split("[^\\p{L}\\p{N}]+")) {
            if (w.length() < 3) continue;
            int h = Math.floorMod(java.util.Arrays.hashCode(w.getBytes(StandardCharsets.UTF_8)), 768);
            v[h] += 1f;
        }
        double norm = 0;
        for (float f : v) norm += f * f;
        norm = Math.sqrt(norm);
        if (norm == 0) { v[0] = 1f; return v; }
        for (int i = 0; i < v.length; i++) v[i] /= (float) norm;
        return v;
    }
}
