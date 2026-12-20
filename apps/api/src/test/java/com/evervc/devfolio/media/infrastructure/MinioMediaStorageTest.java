package com.evervc.devfolio.media.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import com.evervc.devfolio.shared.AppProperties;
import com.evervc.devfolio.support.TestProps;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Servidor S3 mínimo: como MinIO, rechaza con 409 crear un bucket que ya existe. */
class MinioMediaStorageTest {

    private final AtomicBoolean exists = new AtomicBoolean();
    private final AtomicInteger creations = new AtomicInteger();
    private HttpServer server;

    @BeforeEach
    void start() throws IOException {
        server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        server.createContext("/", this::handle);
        server.start();
    }

    @AfterEach
    void stop() {
        server.stop(0);
    }

    @Test
    void simultaneousFirstUploadsCreateTheBucketOnce() throws Exception {
        AppProperties d = TestProps.defaults();
        var storage = new MinioMediaStorage(new AppProperties(d.security(), d.cors(),
                new AppProperties.Storage("http://localhost:" + server.getAddress().getPort(), "clave", "secreto-largo", "bucket", "http://media"), d.ai(), d.web()));
        int n = 8;
        var go = new CountDownLatch(1);
        List<Future<String>> uploads = new ArrayList<>();
        try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < n; i++) {
                String name = "foto-" + i + ".png";
                uploads.add(pool.submit(() -> {
                    go.await();
                    return storage.put("covers", name, "image/png", 3, new ByteArrayInputStream(new byte[] {1, 2, 3})).url();
                }));
            }
            go.countDown();
            for (int i = 0; i < n; i++) assertThat(uploads.get(i).get()).startsWith("http://media/bucket/public/covers/").endsWith("foto-" + i + ".png");
        }
        assertThat(creations).hasValue(1);
    }

    private void handle(HttpExchange x) throws IOException {
        x.getRequestBody().readAllBytes();
        boolean bucket = x.getRequestURI().getPath().matches("/bucket/?");
        String query = x.getRequestURI().getQuery();
        int status = 200;
        String body = "";
        if (bucket && x.getRequestMethod().equals("HEAD")) {
            status = exists.get() ? 200 : 404;
        } else if (bucket && x.getRequestMethod().equals("PUT") && query == null) {
            creations.incrementAndGet();
            pause(); // ensancha la ventana entre «¿existe?» y «créalo»
            if (!exists.compareAndSet(false, true)) {
                status = 409;
                body = "<Error><Code>BucketAlreadyOwnedByYou</Code><Message>ya existe</Message><BucketName>bucket</BucketName></Error>";
            }
        } else if (query != null && query.startsWith("location")) {
            body = "<LocationConstraint xmlns=\"http://s3.amazonaws.com/doc/2006-03-01/\"></LocationConstraint>";
        }
        byte[] out = body.getBytes();
        x.getResponseHeaders().add("ETag", "\"abc\"");
        x.getResponseHeaders().add("Content-Type", "application/xml");
        x.sendResponseHeaders(status, out.length == 0 ? -1 : out.length);
        if (out.length > 0) x.getResponseBody().write(out);
        x.close();
    }

    private static void pause() {
        try {
            Thread.sleep(100);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
