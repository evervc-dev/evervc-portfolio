package com.evervc.devfolio.portfolio.application;

import com.evervc.devfolio.portfolio.PortfolioChanged;
import com.evervc.devfolio.portfolio.PortfolioOwner;
import com.evervc.devfolio.portfolio.ProfileContentChanged;
import com.evervc.devfolio.portfolio.domain.Localized;
import com.evervc.devfolio.portfolio.domain.Profile;
import com.evervc.devfolio.shared.events.ReindexRequested;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Mantiene al asistente IA al día con el perfil: cada cambio en "/" (perfil, experiencia, certificaciones, stack)
 * vuelve a generar los documentos. El módulo ai decide qué volver a indexar (solo lo que cambió).
 */
@Component
class ProfileIndexer implements PortfolioOwner {

    private final PortfolioService portfolio;
    private final ApplicationEventPublisher events;

    ProfileIndexer(PortfolioService portfolio, ApplicationEventPublisher events) {
        this.portfolio = portfolio;
        this.events = events;
    }

    @ApplicationModuleListener
    void on(PortfolioChanged e) {
        if ("/".equals(e.path())) publish(false);
    }

    @ApplicationModuleListener
    void on(ReindexRequested e) {
        publish(true);
    }

    void publish(boolean force) {
        events.publishEvent(new ProfileContentChanged(ProfileDocuments.build(portfolio.profile(), portfolio.experiences(),
                portfolio.education(), portfolio.certifications(), portfolio.skillCategories(), portfolio.skills(),
                portfolio.recommendations()), force));
    }

    @Override
    @Transactional(readOnly = true)
    public Owner owner() {
        Profile p = portfolio.profile();
        return new Owner(p.getFullName(), Localized.pick(p.getRole(), ProfileDocuments.LOCALE),
                Localized.pick(p.getHeadline(), ProfileDocuments.LOCALE), p.getContactEmail(), p.isAvailableForWork());
    }
}
