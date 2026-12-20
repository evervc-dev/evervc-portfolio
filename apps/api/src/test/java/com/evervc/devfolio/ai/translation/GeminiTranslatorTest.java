package com.evervc.devfolio.ai.translation;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.ChatOptions;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.google.genai.GoogleGenAiChatOptions;
import tools.jackson.databind.json.JsonMapper;

class GeminiTranslatorTest {

    private final AtomicReference<Prompt> sent = new AtomicReference<>();

    private GeminiTranslator answering(String json) {
        ChatModel model = new ChatModel() {
            @Override public ChatResponse call(Prompt p) {
                sent.set(p);
                return new ChatResponse(List.of(new Generation(new AssistantMessage(json))));
            }
            @Override public ChatOptions getOptions() {
                return GoogleGenAiChatOptions.builder().model("modelo-configurado").maxOutputTokens(1024).build();
            }
        };
        return new GeminiTranslator(ChatClient.builder(model), JsonMapper.builder().build());
    }

    @Test
    void codeLinksAndPlaceholdersNeverReachTheModel() {
        String md = "Hola {name}, usa `docker compose up` y [la guía](https://x.dev/guia).\n\n```java\nvar x = \"hola\";\n```\nFin.";
        GeminiTranslator.Masked m = GeminiTranslator.mask(md);
        assertThat(m.text()).isEqualTo("Hola ⟦0⟧, usa ⟦1⟧ y [la guía]⟦2⟧.\n\n⟦3⟧\nFin.");
        assertThat(GeminiTranslator.restore("Hi ⟦0⟧, use ⟦1⟧ and [the guide]⟦2⟧.\n\n⟦3⟧\nEnd.", m.blocks()))
                .isEqualTo("Hi {name}, use `docker compose up` and [the guide](https://x.dev/guia).\n\n```java\nvar x = \"hola\";\n```\nEnd.");
    }

    @Test
    void damagedTokensAreRejected() {
        List<String> blocks = List.of("`a`", "`b`");
        assertThat(GeminiTranslator.restore("solo ⟦0⟧", blocks)).isNull();
        assertThat(GeminiTranslator.restore("⟦0⟧ ⟦0⟧ ⟦1⟧", blocks)).isNull();
        assertThat(GeminiTranslator.restore("⟦0⟧ ⟦1⟧ ⟦2⟧", blocks)).isNull();
        assertThat(GeminiTranslator.restore(" ", List.of())).isNull();
        assertThat(GeminiTranslator.restore("⟦1⟧ ⟦0⟧", blocks)).isEqualTo("`b` `a`");
    }

    @Test
    void answersAreMatchedByIdAndMissingOnesStayPending() {
        var t = answering("{\"items\":[{\"id\":2,\"text\":\"three\"},{\"id\":0,\"text\":\"one\"},{\"id\":9,\"text\":\"?\"}]}");
        assertThat(t.toEnglish(List.of("uno", "dos", "tres"))).containsExactly("one", null, "three");
    }

    @Test
    void truncatedAnswerTranslatesNothing() {
        assertThat(answering("{\"items\":[{\"id\":0,\"text\":\"on").toEnglish(List.of("uno"))).containsExactly((String) null);
    }

    /** El límite del chat (1024) cortaría los textos largos, y cambiarlo no debe hacer perder el modelo configurado. */
    @Test
    void raisesTheOutputLimitKeepingTheModel() {
        answering("{\"items\":[]}").toEnglish(List.of("uno"));
        assertThat(sent.get().getOptions().getMaxTokens()).isEqualTo(32_768);
        assertThat(sent.get().getOptions().getModel()).isEqualTo("modelo-configurado");
    }
}
