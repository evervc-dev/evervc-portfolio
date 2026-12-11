package com.evervc.devfolio.shared.text;

public final class ReadingTime {
    private static final int WORDS_PER_MINUTE = 220;
    private ReadingTime() {}

    /** Minutos estimados de lectura; los bloques de código cuentan a la mitad de velocidad. */
    public static int minutes(String markdown) {
        if (markdown == null || markdown.isBlank()) return 1;
        String[] parts = markdown.split("```");
        double words = 0;
        for (int i = 0; i < parts.length; i++) {
            int count = parts[i].trim().isEmpty() ? 0 : parts[i].trim().split("\\s+").length;
            words += (i % 2 == 1) ? count * 2.0 : count;
        }
        return Math.max(1, (int) Math.ceil(words / WORDS_PER_MINUTE));
    }
}
