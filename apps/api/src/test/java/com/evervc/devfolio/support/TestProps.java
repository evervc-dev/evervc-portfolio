package com.evervc.devfolio.support;

import com.evervc.devfolio.shared.AppProperties;
import java.util.List;

public final class TestProps {
    private TestProps() {}

    public static AppProperties defaults() {
        return new AppProperties(
                new AppProperties.Security("test-jwt-secret-with-at-least-32-bytes!!", "test-encryption-key", "evervc_session",
                        false, 60, "salt", null, null, true),
                new AppProperties.Cors(List.of("http://localhost:3000")),
                new AppProperties.Storage("http://localhost:9000", "a", "b", "bucket", "http://localhost:9000"),
                new AppProperties.Ai(true, 2, 5, 4, 0.5, ""),
                new AppProperties.Web("", ""));
    }
}
