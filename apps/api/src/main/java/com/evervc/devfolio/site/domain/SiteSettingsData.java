package com.evervc.devfolio.site.domain;

import com.evervc.devfolio.shared.web.Constraints;
import com.evervc.devfolio.shared.web.LocalizedSize;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Documento de ajustes (columna JSON). Los textos son bilingües {es, en}; vacío = texto por defecto de la web.
 * Al añadir un campo nuevo, los documentos guardados antes simplemente lo tienen en null.
 */
public record SiteSettingsData(
        @LocalizedSize(max = 60) Map<String, String> availableLabel,
        @LocalizedSize(max = 60) Map<String, String> unavailableLabel,
        @Size(max = 6, message = "Máximo 6 secciones") List<@Valid SectionSetting> sections,

        @LocalizedSize(max = 120) Map<String, String> aboutTitle,
        @LocalizedSize(max = 120) Map<String, String> projectsTitle,
        @LocalizedSize(max = 120) Map<String, String> stackTitle,
        @LocalizedSize(max = 120) Map<String, String> experienceTitle,
        @LocalizedSize(max = 120) Map<String, String> recommendationsTitle,
        @LocalizedSize(max = 120) Map<String, String> blogTitle,
        @LocalizedSize(max = 200) Map<String, String> blogSubtitle,
        @LocalizedSize(max = 120) Map<String, String> contactTitle,
        @LocalizedSize(max = 400) Map<String, String> contactBody,

        @Size(max = 60, message = "Máximo 60 caracteres") String siteName,
        @LocalizedSize(max = 70) Map<String, String> seoTitle,
        @LocalizedSize(max = 160) Map<String, String> seoDescription,

        @LocalizedSize(max = 120) Map<String, String> footerBuilt,
        @Size(max = 500, message = "Máximo 500 caracteres") @Pattern(regexp = Constraints.HTTP_URL, message = Constraints.HTTP_URL_MSG) String sourceUrl,

        AssistantTone assistantTone,
        @Size(max = 600, message = "Máximo 600 caracteres") String assistantInstructions,

        @LocalizedSize(max = 20000) Map<String, String> privacyMd,

        // Solo se valida el formato: los efectos existen en la web (features/seasonal) y uno desconocido no se muestra
        @Pattern(regexp = "[a-z0-9-]{1,30}", message = "Efecto no válido") String seasonalEffect) {

    /** Secciones de la portada que se pueden ordenar u ocultar (Contacto va siempre al final). */
    public static final List<String> SECTION_KEYS = List.of("about", "projects", "stack", "experience", "recommendations", "blog");

    public enum AssistantTone { PROFESSIONAL, FRIENDLY, FORMAL }

    public record SectionSetting(@NotBlank String key, boolean visible) {}

    public SiteSettingsData {
        siteName = blankToNull(siteName);
        sourceUrl = blankToNull(sourceUrl);
        assistantInstructions = blankToNull(assistantInstructions);
        seasonalEffect = blankToNull(seasonalEffect);
        assistantTone = assistantTone == null ? AssistantTone.PROFESSIONAL : assistantTone;
        sections = normalize(sections);
    }

    public static SiteSettingsData empty() {
        return new SiteSettingsData(null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null,
                null, null, null, null, null);
    }

    /** Siempre las 6 secciones conocidas, sin repetidas, en el orden guardado y las que falten al final (visibles). */
    static List<SectionSetting> normalize(List<SectionSetting> in) {
        List<SectionSetting> out = new ArrayList<>();
        Set<String> seen = new LinkedHashSet<>();
        if (in != null) for (SectionSetting s : in) {
            if (s != null && SECTION_KEYS.contains(s.key()) && seen.add(s.key())) out.add(s);
        }
        for (String k : SECTION_KEYS) if (seen.add(k)) out.add(new SectionSetting(k, true));
        return List.copyOf(out);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }
}
