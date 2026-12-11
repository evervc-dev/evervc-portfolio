package com.evervc.devfolio.blog;

import java.time.Instant;
import java.util.List;

/** API pública del módulo blog para el dashboard de analítica (lectura, sin exponer entidades). */
public interface BlogMetrics {

    record PostStat(String slug, String locale, String title, long views) {}

    List<PostStat> topPosts(Instant since, int limit);

    long totalViews(Instant since);

    long publishedCount();
}
