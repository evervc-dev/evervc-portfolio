package com.evervc.devfolio.media.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.evervc.devfolio.media.MediaStorage;
import com.evervc.devfolio.shared.web.BadRequestException;
import java.io.InputStream;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;

class MediaLibraryTest {

    static final Instant NOW = Instant.parse("2026-12-18T12:00:00Z");
    final Map<String, MediaStorage.StoredFile> files = new LinkedHashMap<>();
    final List<String> removed = new ArrayList<>();
    final Map<String, List<String>> uses = new LinkedHashMap<>();

    final MediaStorage storage = new MediaStorage() {
        public StoredObject put(String f, String n, String t, long s, InputStream d) { throw new UnsupportedOperationException(); }
        public void delete(String key) { removed.add(key); files.remove(key); }
        public List<StoredFile> list(String prefix) { return new ArrayList<>(files.values()); }
        public Optional<StoredFile> stat(String key) { return Optional.ofNullable(files.get(key)); }
    };
    final MediaLibrary library = new MediaLibrary(storage,
            (Collection<String> keys) -> { Map<String, List<String>> m = new LinkedHashMap<>(); keys.forEach(k -> { if (uses.containsKey(k)) m.put(k, uses.get(k)); }); return m; },
            Clock.fixed(NOW, ZoneOffset.UTC));

    void file(String key, long size, Duration age) {
        files.put(key, new MediaStorage.StoredFile(key, "http://minio/" + key, size, NOW.minus(age)));
    }

    @Test
    void listMarksUseAndRecentAndSortsNewestFirst() {
        file("public/profile/2026-12-01/a-foto.jpg", 100, Duration.ofDays(17));
        file("public/covers/2026-12-18/b-portada.png", 200, Duration.ofHours(2));
        uses.put("public/profile/2026-12-01/a-foto.jpg", List.of("Perfil · foto"));

        var list = library.list();

        assertThat(list).extracting(MediaLibrary.FileView::name).containsExactly("b-portada.png", "a-foto.jpg");
        assertThat(list.get(0).folder()).isEqualTo("covers");
        assertThat(list.get(0).recent()).isTrue();
        assertThat(list.get(0).used()).isFalse();
        assertThat(list.get(1).usedBy()).containsExactly("Perfil · foto");
        assertThat(list.get(1).recent()).isFalse();
    }

    @Test
    void deletesOnlyOldUnusedFiles() {
        file("public/profile/old-unused.jpg", 1000, Duration.ofDays(3));
        file("public/profile/old-used.jpg", 1000, Duration.ofDays(3));
        file("public/covers/new-unused.png", 1000, Duration.ofHours(23));
        uses.put("public/profile/old-used.jpg", List.of("Perfil · foto"));

        var r = library.delete(List.of("public/profile/old-unused.jpg", "public/profile/old-used.jpg",
                "public/covers/new-unused.png", "public/profile/gone.jpg", "../etc/passwd", "public/../x"));

        assertThat(r.deleted()).containsExactly("public/profile/old-unused.jpg");
        assertThat(removed).containsExactly("public/profile/old-unused.jpg");
        assertThat(r.freedBytes()).isEqualTo(1000);
        assertThat(r.skipped()).extracting(MediaLibrary.Skipped::reason).containsExactly(
                "En uso: Perfil · foto", "Subido hace menos de 24 h", "Ya no existe", "Clave inválida", "Clave inválida");
    }

    @Test
    void rejectsHugeBatches() {
        var keys = IntStream.range(0, MediaLibrary.MAX_BATCH + 1).mapToObj(i -> "public/x/" + i).toList();
        assertThatThrownBy(() -> library.delete(keys)).isInstanceOf(BadRequestException.class);
        assertThat(removed).isEmpty();
    }
}
