package com.evervc.devfolio.site.web;

import com.evervc.devfolio.shared.AppProperties;
import com.evervc.devfolio.site.application.SiteSettingsService;
import com.evervc.devfolio.site.domain.SiteSettingsData;
import com.evervc.devfolio.site.domain.SiteSettingsData.SectionSetting;
import jakarta.validation.Valid;
import com.evervc.devfolio.translation.Translations;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@RestController
class SiteSettingsController {

    private final SiteSettingsService service;
    private final Translations translations;
    private final boolean ai;

    SiteSettingsController(SiteSettingsService service, Translations translations, AppProperties props) {
        this.ai = props.ai().enabled();
        this.service = service;
        this.translations = translations;
    }

    @GetMapping("/api/v1/admin/site") SiteSettingsData get() { return service.get(); }
    @PutMapping("/api/v1/admin/site") SiteSettingsData save(@Valid @RequestBody SiteSettingsData data) { return service.save(data); }

    /**
     * Vista pública ya localizada. null = sin personalizar (la web usa su texto por defecto).
     * No incluye las indicaciones del asistente: solo las usa la API.
     */
    record PublicSite(String availableLabel, String unavailableLabel, List<SectionSetting> sections,
                      Map<String, Text> texts, String siteName, String seoTitle, String seoDescription,
                      String footerBuilt, String sourceUrl, String privacyMd, String seasonalEffect,
                      /* Hay asistente (AI_ENABLED): la web oculta el chat y lo que lo menciona si no */ boolean ai) {}

    record Text(String title, String subtitle) {}

    @GetMapping("/api/v1/public/site")
    PublicSite publicSite(@RequestParam(defaultValue = "es") String locale) {
        Translations.Reader tr = translations.reader("en".equalsIgnoreCase(locale) ? "en" : "es");
        SiteSettingsData d = service.get();
        return new PublicSite(pick(d.availableLabel(), tr), pick(d.unavailableLabel(), tr), d.sections(),
                Map.of(
                        "about", new Text(pick(d.aboutTitle(), tr), null),
                        "projects", new Text(pick(d.projectsTitle(), tr), null),
                        "stack", new Text(pick(d.stackTitle(), tr), null),
                        "experience", new Text(pick(d.experienceTitle(), tr), null),
                        "recommendations", new Text(pick(d.recommendationsTitle(), tr), null),
                        "blog", new Text(pick(d.blogTitle(), tr), pick(d.blogSubtitle(), tr)),
                        "contact", new Text(pick(d.contactTitle(), tr), pick(d.contactBody(), tr))),
                d.siteName(), pick(d.seoTitle(), tr), pick(d.seoDescription(), tr), pick(d.footerBuilt(), tr), d.sourceUrl(),
                pick(d.privacyMd(), tr), d.seasonalEffect(), ai);
    }

    /** Vacío → null: la web usa su texto por defecto en ese idioma. */
    static String pick(Map<String, String> m, Translations.Reader tr) {
        String v = m == null ? null : m.get("es");
        return v == null || v.isBlank() ? null : tr.text(v.strip());
    }
}
