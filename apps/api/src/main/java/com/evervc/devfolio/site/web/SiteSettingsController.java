package com.evervc.devfolio.site.web;

import com.evervc.devfolio.site.application.SiteSettingsService;
import com.evervc.devfolio.site.domain.SiteSettingsData;
import com.evervc.devfolio.site.domain.SiteSettingsData.SectionSetting;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@RestController
class SiteSettingsController {

    private final SiteSettingsService service;

    SiteSettingsController(SiteSettingsService service) {
        this.service = service;
    }

    @GetMapping("/api/v1/admin/site") SiteSettingsData get() { return service.get(); }
    @PutMapping("/api/v1/admin/site") SiteSettingsData save(@Valid @RequestBody SiteSettingsData data) { return service.save(data); }

    /**
     * Vista pública ya localizada. null = sin personalizar (la web usa su texto por defecto).
     * No incluye las indicaciones del asistente: solo las usa la API.
     */
    record PublicSite(String availableLabel, String unavailableLabel, List<SectionSetting> sections,
                      Map<String, Text> texts, String siteName, String seoTitle, String seoDescription,
                      String footerBuilt, String sourceUrl, String privacyMd) {}

    record Text(String title, String subtitle) {}

    @GetMapping("/api/v1/public/site")
    PublicSite publicSite(@RequestParam(defaultValue = "es") String locale) {
        String loc = "en".equalsIgnoreCase(locale) ? "en" : "es";
        SiteSettingsData d = service.get();
        return new PublicSite(pick(d.availableLabel(), loc), pick(d.unavailableLabel(), loc), d.sections(),
                Map.of(
                        "about", new Text(pick(d.aboutTitle(), loc), null),
                        "projects", new Text(pick(d.projectsTitle(), loc), null),
                        "stack", new Text(pick(d.stackTitle(), loc), null),
                        "experience", new Text(pick(d.experienceTitle(), loc), null),
                        "recommendations", new Text(pick(d.recommendationsTitle(), loc), null),
                        "blog", new Text(pick(d.blogTitle(), loc), pick(d.blogSubtitle(), loc)),
                        "contact", new Text(pick(d.contactTitle(), loc), pick(d.contactBody(), loc))),
                d.siteName(), pick(d.seoTitle(), loc), pick(d.seoDescription(), loc), pick(d.footerBuilt(), loc), d.sourceUrl(),
                pick(d.privacyMd(), loc));
    }

    /** El idioma pedido, si no el español; vacío → null. */
    static String pick(Map<String, String> m, String loc) {
        if (m == null) return null;
        String v = m.get(loc);
        if (v == null || v.isBlank()) v = m.get("es");
        return v == null || v.isBlank() ? null : v.strip();
    }
}
