package com.evervc.devfolio.portfolio.domain;

import java.util.Map;

/** Texto bilingüe guardado como JSONB {"es": "...", "en": "..."}. */
public final class Localized {
    private Localized() {}

    public static String pick(Map<String, String> value, String locale) {
        if (value == null || value.isEmpty()) return "";
        String v = value.get(locale);
        return v != null && !v.isBlank() ? v : value.getOrDefault("es", value.values().iterator().next());
    }
}
