package com.evervc.devfolio.blog.application;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class AutoExcerptTest {

    @Test
    void stripsMarkdownWithoutLeavingGaps() {
        String md = "## Intro\nTexto de prueba con **Spring** y [Docker](https://docker.com).\n\n```java\nvar x = 1;\n```\n- punto `uno`";
        assertThat(BlogService.autoExcerpt(md)).isEqualTo("Texto de prueba con Spring y Docker. punto uno");
    }

    @Test
    void cutsLongTextOnWordBoundary() {
        String out = BlogService.autoExcerpt("palabra ".repeat(60));
        assertThat(out).endsWith("…").hasSizeLessThanOrEqualTo(181);
        assertThat(out).doesNotContain("palab…");
    }
}
