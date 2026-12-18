package com.evervc.devfolio.media.application;

import com.evervc.devfolio.media.MediaStorage;
import com.evervc.devfolio.media.MediaStorage.StoredFile;
import com.evervc.devfolio.shared.web.BadRequestException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

/**
 * Biblioteca de archivos del panel: lista lo que hay en MinIO, marca lo que se usa y solo deja borrar
 * lo que no se usa. Antes de cada borrado se vuelve a comprobar todo en el servidor, aunque la pantalla
 * diga otra cosa, y se protegen los archivos recientes (pueden estar en un formulario aún sin guardar).
 */
@Service
public class MediaLibrary {

    static final String PREFIX = "public/";
    static final Duration GRACE = Duration.ofHours(24);
    static final int MAX_BATCH = 200;
    private static final Logger log = LoggerFactory.getLogger(MediaLibrary.class);

    private final MediaStorage storage;
    private final Function<Collection<String>, Map<String, List<String>>> usage;
    private final Clock clock;

    @Autowired
    public MediaLibrary(MediaStorage storage, MediaUsage usage, Clock clock) {
        this(storage, usage::find, clock);
    }

    MediaLibrary(MediaStorage storage, Function<Collection<String>, Map<String, List<String>>> usage, Clock clock) {
        this.storage = storage;
        this.usage = usage;
        this.clock = clock;
    }

    public record FileView(String key, String url, String folder, String name, long size, Instant lastModified,
                           List<String> usedBy, boolean used, boolean recent) {}

    public record Skipped(String key, String reason) {}

    public record DeleteResult(List<String> deleted, List<Skipped> skipped, long freedBytes) {}

    /** Todos los archivos, del más reciente al más antiguo. */
    public List<FileView> list() {
        List<StoredFile> files = storage.list(PREFIX);
        Map<String, List<String>> used = usage.apply(files.stream().map(StoredFile::key).toList());
        Instant limit = clock.instant().minus(GRACE);
        return files.stream()
                .sorted(Comparator.comparing(StoredFile::lastModified).reversed())
                .map(f -> new FileView(f.key(), f.url(), folder(f.key()), name(f.key()), f.size(), f.lastModified(),
                        used.getOrDefault(f.key(), List.of()), used.containsKey(f.key()), f.lastModified().isAfter(limit)))
                .toList();
    }

    /** Borra las claves indicadas que sigan sin usarse; el resto se devuelve con el motivo. */
    public DeleteResult delete(Collection<String> requested) {
        List<String> keys = new ArrayList<>(new LinkedHashSet<>(requested));
        if (keys.size() > MAX_BATCH) throw new BadRequestException("Máximo " + MAX_BATCH + " archivos por vez");
        List<String> deleted = new ArrayList<>();
        List<Skipped> skipped = new ArrayList<>();
        Map<String, List<String>> used = usage.apply(keys.stream().filter(MediaLibrary::validKey).toList());
        Instant limit = clock.instant().minus(GRACE);
        long freed = 0;
        for (String key : keys) {
            if (!validKey(key)) { skipped.add(new Skipped(key, "Clave inválida")); continue; }
            if (used.containsKey(key)) { skipped.add(new Skipped(key, "En uso: " + String.join(", ", used.get(key)))); continue; }
            Optional<StoredFile> file = storage.stat(key);
            if (file.isEmpty()) { skipped.add(new Skipped(key, "Ya no existe")); continue; }
            if (file.get().lastModified().isAfter(limit)) { skipped.add(new Skipped(key, "Subido hace menos de 24 h")); continue; }
            storage.delete(key);
            deleted.add(key);
            freed += file.get().size();
        }
        if (!deleted.isEmpty()) log.info("Biblioteca: {} archivo(s) borrado(s), {} bytes liberados: {}", deleted.size(), freed, deleted);
        return new DeleteResult(deleted, skipped, freed);
    }

    static boolean validKey(String key) {
        return key != null && key.startsWith(PREFIX) && !key.contains("..") && !key.contains("//") && key.length() <= 512;
    }

    static String folder(String key) {
        String rest = key.substring(PREFIX.length());
        int slash = rest.indexOf('/');
        return slash < 0 ? "" : rest.substring(0, slash);
    }

    static String name(String key) {
        return key.substring(key.lastIndexOf('/') + 1);
    }
}
