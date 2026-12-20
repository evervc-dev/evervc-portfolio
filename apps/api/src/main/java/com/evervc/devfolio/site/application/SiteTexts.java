package com.evervc.devfolio.site.application;

import com.evervc.devfolio.site.domain.SiteSettingsData;
import com.evervc.devfolio.translation.TranslationSource;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

/** Textos de Ajustes del sitio que se traducen. Los vacíos no: la web ya trae su texto por defecto en inglés. */
@Component
class SiteTexts implements TranslationSource {

    private final SiteSettingsService settings;

    SiteTexts(SiteSettingsService settings) {
        this.settings = settings;
    }

    @Override
    public List<Segment> segments() {
        SiteSettingsData d = settings.get();
        List<Segment> out = new ArrayList<>();
        add(out, "Insignia «disponible»", d.availableLabel());
        add(out, "Insignia «no disponible»", d.unavailableLabel());
        add(out, "Título de Sobre mí", d.aboutTitle());
        add(out, "Título de Proyectos", d.projectsTitle());
        add(out, "Título de Stack", d.stackTitle());
        add(out, "Título de Experiencia", d.experienceTitle());
        add(out, "Título de Recomendaciones", d.recommendationsTitle());
        add(out, "Título del blog", d.blogTitle());
        add(out, "Subtítulo del blog", d.blogSubtitle());
        add(out, "Título de Contacto", d.contactTitle());
        add(out, "Texto de Contacto", d.contactBody());
        add(out, "Título para buscadores", d.seoTitle());
        add(out, "Descripción para buscadores", d.seoDescription());
        add(out, "Frase del pie", d.footerBuilt());
        add(out, "Aviso de privacidad", d.privacyMd());
        return out;
    }

    private static void add(List<Segment> out, String label, Map<String, String> text) {
        out.add(new Segment("Ajustes del sitio", label, text == null ? null : text.get("es"), true, false));
    }
}
