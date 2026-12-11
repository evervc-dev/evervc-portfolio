package com.evervc.devfolio.shared.text;

import java.text.Normalizer;
import java.util.Locale;

public final class Slugs {
    private Slugs() {}

    /** "¿Qué es Spring AI?" → "que-es-spring-ai" */
    public static String of(String text) {
        String n = Normalizer.normalize(text == null ? "" : text, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        String s = n.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("(^-+|-+$)", "");
        return s.length() > 120 ? s.substring(0, 120).replaceAll("-+$", "") : s;
    }
}
