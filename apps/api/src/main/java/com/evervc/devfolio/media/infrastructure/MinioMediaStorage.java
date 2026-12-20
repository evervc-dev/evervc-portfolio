package com.evervc.devfolio.media.infrastructure;

import com.evervc.devfolio.media.MediaStorage;
import com.evervc.devfolio.shared.AppProperties;
import com.evervc.devfolio.shared.text.Slugs;
import io.minio.BucketExistsArgs;
import io.minio.ListObjectsArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import io.minio.RemoveObjectArgs;
import io.minio.Result;
import io.minio.SetBucketPolicyArgs;
import io.minio.StatObjectArgs;
import io.minio.StatObjectResponse;
import io.minio.errors.ErrorResponseException;
import io.minio.messages.Item;
import java.io.InputStream;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Adaptador S3 sobre MinIO (imagen cgr.dev/chainguard/minio). El bucket se crea al vuelo con
 * lectura pública solo para el prefijo {@code public/}; nada más es listable.
 */
@Component
class MinioMediaStorage implements MediaStorage {

    private static final Logger log = LoggerFactory.getLogger(MinioMediaStorage.class);
    private final MinioClient client;
    private final AppProperties.Storage cfg;
    private volatile boolean bucketReady;

    MinioMediaStorage(AppProperties props) {
        this.cfg = props.storage();
        this.client = MinioClient.builder().endpoint(cfg.endpoint()).credentials(cfg.accessKey(), cfg.secretKey()).build();
    }

    @Override
    public StoredObject put(String folder, String originalName, String contentType, long size, InputStream data) {
        ensureBucket();
        String ext = originalName != null && originalName.contains(".")
                ? originalName.substring(originalName.lastIndexOf('.')).toLowerCase() : "";
        String base = Slugs.of(originalName == null ? "file" : originalName.replaceFirst("\\.[^.]+$", ""));
        String key = "public/" + Slugs.of(folder) + "/" + LocalDate.now() + "/" + UUID.randomUUID().toString().substring(0, 8) + "-" + base + ext;
        try {
            client.putObject(PutObjectArgs.builder().bucket(cfg.bucket()).object(key)
                    .stream(data, size, -1L).contentType(contentType).build());
        } catch (Exception e) {
            throw new IllegalStateException("No se pudo subir el archivo a MinIO", e);
        }
        return new StoredObject(key, url(key), contentType, size);
    }

    @Override
    public void delete(String objectKey) {
        try {
            client.removeObject(RemoveObjectArgs.builder().bucket(cfg.bucket()).object(objectKey).build());
        } catch (Exception e) {
            log.warn("No se pudo borrar {}: {}", objectKey, e.getMessage());
        }
    }

    @Override
    public List<StoredFile> list(String prefix) {
        ensureBucket();
        List<StoredFile> out = new ArrayList<>();
        try {
            for (Result<Item> r : client.listObjects(ListObjectsArgs.builder().bucket(cfg.bucket()).prefix(prefix).recursive(true).build())) {
                Item it = r.get();
                if (it.isDir()) continue;
                out.add(new StoredFile(it.objectName(), url(it.objectName()), it.size(),
                        it.lastModified() == null ? Instant.EPOCH : it.lastModified().toInstant()));
            }
        } catch (Exception e) {
            throw new IllegalStateException("No se pudieron listar los archivos de MinIO", e);
        }
        return out;
    }

    @Override
    public Optional<StoredFile> stat(String objectKey) {
        ensureBucket();
        try {
            StatObjectResponse r = client.statObject(StatObjectArgs.builder().bucket(cfg.bucket()).object(objectKey).build());
            return Optional.of(new StoredFile(objectKey, url(objectKey), r.size(),
                    r.lastModified() == null ? Instant.EPOCH : r.lastModified().toInstant()));
        } catch (ErrorResponseException e) {
            if ("NoSuchKey".equals(e.errorResponse().code())) return Optional.empty();
            throw new IllegalStateException("No se pudo consultar " + objectKey, e);
        } catch (Exception e) {
            throw new IllegalStateException("No se pudo consultar " + objectKey, e);
        }
    }

    private String url(String key) {
        return cfg.publicUrl().replaceAll("/+$", "") + "/" + cfg.bucket() + "/" + key;
    }

    private void ensureBucket() {
        if (!bucketReady) createBucket();
    }

    /** De una en una: en una instalación nueva, varias subidas a la vez intentaban crear el bucket y todas menos una fallaban. */
    private synchronized void createBucket() {
        if (bucketReady) return;
        try {
            if (!client.bucketExists(BucketExistsArgs.builder().bucket(cfg.bucket()).build())) {
                client.makeBucket(MakeBucketArgs.builder().bucket(cfg.bucket()).build());
            }
            String policy = """
                {"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"AWS":["*"]},
                 "Action":["s3:GetObject"],"Resource":["arn:aws:s3:::%s/public/*"]}]}""".formatted(cfg.bucket());
            client.setBucketPolicy(SetBucketPolicyArgs.builder().bucket(cfg.bucket()).config(policy).build());
            bucketReady = true;
        } catch (Exception e) {
            throw new IllegalStateException("MinIO no disponible", e);
        }
    }
}
