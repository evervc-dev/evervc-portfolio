package com.evervc.devfolio.portfolio;

import java.util.UUID;

/** Un proyecto se publicó o cambió estando publicado. {@code searchableText} es Markdown plano para indexar. */
public record ProjectPublished(UUID id, String slug, String title, String searchableText) {}
