package com.evervc.devfolio.portfolio.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.evervc.devfolio.portfolio.web.PortfolioViews.Highlight;
import org.junit.jupiter.api.Test;

class HighlightsParsingTest {

    @Test
    void parsesValueAndLabelPerLineIgnoringNoise() {
        String raw = """
                20 | personas coordinadas
                línea sin separador

                8 |certificaciones
                 | sin valor
                """;
        assertThat(PortfolioViews.highlights(raw)).containsExactly(
                new Highlight("20", "personas coordinadas"),
                new Highlight("8", "certificaciones"));
    }

    @Test
    void emptyOrNullGivesNoHighlights() {
        assertThat(PortfolioViews.highlights(null)).isEmpty();
        assertThat(PortfolioViews.highlights("  ")).isEmpty();
    }

    @Test
    void keepsAtMostSix() {
        assertThat(PortfolioViews.highlights("1|a\n2|b\n3|c\n4|d\n5|e\n6|f\n7|g")).hasSize(6);
    }
}
