package com.evervc.devfolio.ai;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;

/** La traducción nunca debe tocar el código: comprobamos el enmascarado/restauración de forma aislada. */
class CopilotMaskingTest {

    @Test
    void codeBlocksSurviveRoundTrip() throws Exception {
        String md = "Usa `docker compose up`.\n\n```java\nvar x = \"hola\";\n```\nFin.";
        Pattern p = Pattern.compile("(?s)```.*?```|`[^`\\n]+`");
        Matcher m = p.matcher(md);
        List<String> blocks = new ArrayList<>();
        StringBuilder masked = new StringBuilder();
        while (m.find()) {
            blocks.add(m.group());
            m.appendReplacement(masked, Matcher.quoteReplacement("⟦CODE_" + (blocks.size() - 1) + "⟧"));
        }
        m.appendTail(masked);
        assertThat(masked.toString()).doesNotContain("docker").doesNotContain("var x");

        String fakeTranslation = masked.toString().replace("Usa", "Use").replace("Fin", "End");
        var restore = Class.forName("com.evervc.devfolio.ai.copilot.CopilotService").getDeclaredMethod("restore", String.class, List.class);
        restore.setAccessible(true);
        String out = (String) restore.invoke(null, fakeTranslation, blocks);
        assertThat(out).isEqualTo("Use `docker compose up`.\n\n```java\nvar x = \"hola\";\n```\nEnd.");
    }
}
