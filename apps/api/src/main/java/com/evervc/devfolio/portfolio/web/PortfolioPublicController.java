package com.evervc.devfolio.portfolio.web;

import com.evervc.devfolio.portfolio.application.PortfolioService;
import com.evervc.devfolio.portfolio.application.ProjectHealthMonitor;
import com.evervc.devfolio.portfolio.web.PortfolioViews.*;
import com.evervc.devfolio.translation.Translations;
import com.evervc.devfolio.translation.Translations.Reader;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/public")
class PortfolioPublicController {

    private final PortfolioService service;
    private final ProjectHealthMonitor monitor;
    private final Translations translations;

    PortfolioPublicController(PortfolioService service, ProjectHealthMonitor monitor, Translations translations) {
        this.service = service;
        this.monitor = monitor;
        this.translations = translations;
    }

    /** Todo lo que necesita la landing en una sola llamada (ISR la cachea). */
    @GetMapping("/portfolio")
    PortfolioView portfolio(@RequestParam(defaultValue = "es") String locale) {
        String loc = PortfolioViews.locale(locale);
        Reader tr = translations.reader(loc);
        return new PortfolioView(
                PortfolioViews.profile(service.profile(), loc, tr),
                PortfolioViews.skills(service.skillCategories(), service.skills(), tr),
                service.experiences().stream().map(e -> PortfolioViews.experience(e, tr)).toList(),
                service.certifications().stream().map(PortfolioViews::certification).toList(),
                service.publishedProjects().stream().filter(p -> p.isFeatured()).map(p -> PortfolioViews.card(p, tr, monitor)).toList(),
                service.education().stream().map(e -> PortfolioViews.education(e, tr)).toList(),
                service.visibleRecommendations().stream().map(r -> PortfolioViews.recommendation(r, tr)).toList());
    }

    @GetMapping("/projects")
    List<ProjectCard> projects(@RequestParam(defaultValue = "es") String locale) {
        Reader tr = translations.reader(PortfolioViews.locale(locale));
        return service.publishedProjects().stream().map(p -> PortfolioViews.card(p, tr, monitor)).toList();
    }

    @GetMapping("/projects/{slug}")
    ProjectDetail project(@PathVariable String slug, @RequestParam(defaultValue = "es") String locale) {
        return PortfolioViews.detail(service.publishedProject(slug), translations.reader(PortfolioViews.locale(locale)), monitor);
    }

    @GetMapping("/projects/status")
    List<Object> status() {
        return service.publishedProjects().stream().<Object>map(p -> java.util.Map.of("slug", p.getSlug(), "health", monitor.healthOf(p.getSlug()))).toList();
    }
}
