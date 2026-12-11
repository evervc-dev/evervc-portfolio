package com.evervc.devfolio.blog;

import java.util.List;
import java.util.UUID;

/** Artículo publicado o actualizado estando publicado. Lo consumen ai (re-indexación) y revalidation (ISR). */
public record PostPublished(UUID id, String slug, String locale, String title, String excerpt, String contentMd, List<String> tags) {}
