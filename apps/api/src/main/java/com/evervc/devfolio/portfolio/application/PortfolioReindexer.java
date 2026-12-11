package com.evervc.devfolio.portfolio.application;

import com.evervc.devfolio.portfolio.ProjectPublished;
import com.evervc.devfolio.portfolio.domain.Localized;
import com.evervc.devfolio.portfolio.domain.Project;
import com.evervc.devfolio.shared.events.ReindexRequested;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

@Component
class PortfolioReindexer {

    private final PortfolioService portfolio;
    private final ApplicationEventPublisher events;

    PortfolioReindexer(PortfolioService portfolio, ApplicationEventPublisher events) {
        this.portfolio = portfolio;
        this.events = events;
    }

    @ApplicationModuleListener
    void on(ReindexRequested e) {
        for (Project p : portfolio.publishedProjects()) {
            events.publishEvent(new ProjectPublished(p.getId(), p.getSlug(), Localized.pick(p.getTitle(), "es"), p.searchableText()));
        }
    }
}
