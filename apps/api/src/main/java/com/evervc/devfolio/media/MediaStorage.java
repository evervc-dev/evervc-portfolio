package com.evervc.devfolio.media;

import java.io.InputStream;

/** Puerto público del módulo media: otros módulos suben/borran archivos sin conocer MinIO. */
public interface MediaStorage {

    StoredObject put(String folder, String originalName, String contentType, long size, InputStream data);

    void delete(String objectKey);

    record StoredObject(String key, String url, String contentType, long size) {}
}
