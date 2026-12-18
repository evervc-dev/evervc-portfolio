package com.evervc.devfolio.portfolio.application;

import static org.assertj.core.api.Assertions.assertThat;

import com.evervc.devfolio.support.IntegrationTest;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

/** El asistente IA conoce la trayectoria y las certificaciones: cada cambio en el panel se indexa. */
@IntegrationTest
class ProfileIndexingIT {

    @Autowired PortfolioService portfolio;
    @Autowired JdbcClient jdbc;

    @Test
    void experienceAndCertificationsAreIndexedAndUpdated() throws Exception {
        String company = "Empresa-" + UUID.randomUUID().toString().substring(0, 8);
        UUID expId = portfolio.saveExperience(null, new PortfolioService.ExperienceCommand(company, Map.of("es", "Backend Developer"),
                Map.of("es", "APIs con Spring Boot"), LocalDate.of(2024, 3, 1), null, "San Salvador", List.of("Java"), 99, null)).getId();
        UUID certId = portfolio.saveCertification(null, new PortfolioService.CertificationCommand("Cert-" + company, "Oracle",
                LocalDate.of(2025, 1, 10), null, "XYZ-9", 99)).getId();
        try {
            String experience = waitFor("EXPERIENCE", company);
            assertThat(experience).contains("Backend Developer en " + company).contains("marzo de 2024 – actualidad").contains("Java");
            assertThat(waitFor("CERTIFICATION", "Cert-" + company)).contains("emitida por Oracle").contains("ID de credencial: XYZ-9");
            assertThat(waitFor("PROFILE", "Disponibilidad")).isNotBlank();

            // Al borrar, el texto indexado deja de mencionarla.
            portfolio.deleteExperience(expId);
            for (int i = 0; i < 50 && content("EXPERIENCE").contains(company); i++) Thread.sleep(100);
            assertThat(content("EXPERIENCE")).doesNotContain(company);
        } finally {
            jdbc.sql("delete from experiences where id = ?").param(expId).update();
            jdbc.sql("delete from certifications where id = ?").param(certId).update();
        }
    }

    private String waitFor(String type, String text) throws InterruptedException {
        String c = "";
        for (int i = 0; i < 50 && !c.contains(text); i++) {
            Thread.sleep(100);
            c = content(type);
        }
        assertThat(c).as("documento %s indexado", type).contains(text);
        return c;
    }

    private String content(String type) {
        return String.join("\n", jdbc.sql("select content from document_embeddings where metadata->>'sourceType' = ?")
                .param(type).query(String.class).list());
    }
}
