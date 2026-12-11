package com.evervc.devfolio.shared;

import static org.assertj.core.api.Assertions.assertThat;

import com.evervc.devfolio.shared.text.ReadingTime;
import com.evervc.devfolio.shared.text.Slugs;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class TextUtilsTest {

    @ParameterizedTest
    @CsvSource({
            "'¿Qué es Spring AI?', que-es-spring-ai",
            "'  Docker   & Coolify  ', docker-coolify",
            "'Ñandú ÁÉÍÓÚ', nandu-aeiou",
            "'---', ''"
    })
    void slugs(String input, String expected) {
        assertThat(Slugs.of(input)).isEqualTo(expected);
    }

    @Test
    void slugIsCappedAt120Chars() {
        assertThat(Slugs.of("palabra ".repeat(40))).hasSizeLessThanOrEqualTo(120).doesNotEndWith("-");
    }

    @Test
    void readingTimeHasMinimumOfOneMinute() {
        assertThat(ReadingTime.minutes("")).isEqualTo(1);
        assertThat(ReadingTime.minutes("hola mundo")).isEqualTo(1);
    }

    @Test
    void codeBlocksCountDouble() {
        String prose = "palabra ".repeat(220);
        String code = "```\n" + "x ".repeat(220) + "\n```";
        assertThat(ReadingTime.minutes(prose)).isEqualTo(1);
        assertThat(ReadingTime.minutes(prose + code)).isEqualTo(3);
    }
}
