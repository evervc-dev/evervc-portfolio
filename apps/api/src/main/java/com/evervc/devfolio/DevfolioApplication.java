package com.evervc.devfolio;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.modulith.Modulithic;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * evervc.dev — monolito modular (Spring Modulith).
 * Cada subpaquete directo es un módulo con límites verificados en tests
 * (ver docs/architecture/overview.md y ModularityTest).
 */
@Modulithic(systemName = "devfolio", sharedModules = "shared")
@SpringBootApplication
@ConfigurationPropertiesScan
@EnableAsync
@EnableScheduling
public class DevfolioApplication {

    public static void main(String[] args) {
        SpringApplication.run(DevfolioApplication.class, args);
    }
}
