package com.evervc.devfolio.media;

import java.io.InputStream;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

/** Puerto público del módulo media: otros módulos suben/borran archivos sin conocer MinIO. */
public interface MediaStorage {

    StoredObject put(String folder, String originalName, String contentType, long size, InputStream data);

    void delete(String objectKey);

    /** Todos los archivos bajo un prefijo (p. ej. {@code public/}), sin orden garantizado. */
    List<StoredFile> list(String prefix);

    /** Metadatos de un archivo, o vacío si no existe. */
    Optional<StoredFile> stat(String objectKey);

    record StoredObject(String key, String url, String contentType, long size) {}

    record StoredFile(String key, String url, long size, Instant lastModified) {}
}
