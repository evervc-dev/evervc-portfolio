package com.evervc.devfolio.site.application;

import com.evervc.devfolio.site.AssistantSettings;
import com.evervc.devfolio.site.SiteSettingsChanged;
import com.evervc.devfolio.site.domain.SiteSettings;
import com.evervc.devfolio.site.domain.SiteSettingsData;
import com.evervc.devfolio.site.domain.SiteSettingsRepository;
import com.evervc.devfolio.shared.web.NotFoundException;
import com.evervc.devfolio.translation.SourceTextChanged;
import java.time.Clock;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class SiteSettingsService implements AssistantSettings {

    private final SiteSettingsRepository repo;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    public SiteSettingsService(SiteSettingsRepository repo, ApplicationEventPublisher events, Clock clock) {
        this.repo = repo;
        this.events = events;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public SiteSettingsData get() {
        return repo.findById((short) 1).map(SiteSettings::getData).orElse(SiteSettingsData.empty());
    }

    public SiteSettingsData save(SiteSettingsData data) {
        SiteSettings s = repo.findById((short) 1).orElseThrow(() -> new NotFoundException("Ajustes no inicializados"));
        s.update(data, clock.instant());
        events.publishEvent(new SiteSettingsChanged());
        events.publishEvent(new SourceTextChanged());
        return s.getData();
    }

    @Override
    @Transactional(readOnly = true)
    public Assistant assistant() {
        SiteSettingsData d = get();
        String tone = switch (d.assistantTone()) {
            case FRIENDLY -> "cercano y entusiasta, con frases cortas";
            case FORMAL -> "formal y sobrio, sin coloquialismos";
            case PROFESSIONAL -> "profesional y cercano";
        };
        return new Assistant(tone, d.assistantInstructions() == null ? "" : d.assistantInstructions());
    }
}
