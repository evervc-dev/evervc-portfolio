package com.evervc.devfolio.portfolio.web;

import com.evervc.devfolio.portfolio.application.PortfolioService;
import com.evervc.devfolio.portfolio.application.PortfolioService.*;
import com.evervc.devfolio.portfolio.domain.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

/** CRUD del panel admin. Devuelve las entidades completas (bilingües) para poder editarlas. */
@RestController
@RequestMapping("/api/v1/admin/portfolio")
class PortfolioAdminController {

    private final PortfolioService service;

    PortfolioAdminController(PortfolioService service) {
        this.service = service;
    }

    @GetMapping("/projects") List<Project> projects() { return service.allProjects(); }

    @PostMapping("/projects") @ResponseStatus(HttpStatus.CREATED)
    Project create(@Valid @RequestBody ProjectRequest r) { return service.createProject(r.toCommand()); }

    @PutMapping("/projects/{id}")
    Project update(@PathVariable UUID id, @Valid @RequestBody ProjectRequest r) { return service.updateProject(id, r.toCommand()); }

    @DeleteMapping("/projects/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable UUID id) { service.deleteProject(id); }

    @GetMapping("/skills") List<Skill> skills() { return service.skills(); }
    @PostMapping("/skills") Skill createSkill(@RequestBody SkillCommand c) { return service.saveSkill(null, c); }
    @PutMapping("/skills/{id}") Skill updateSkill(@PathVariable UUID id, @RequestBody SkillCommand c) { return service.saveSkill(id, c); }
    @DeleteMapping("/skills/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void deleteSkill(@PathVariable UUID id) { service.deleteSkill(id); }

    @GetMapping("/skill-categories") List<SkillCategory> skillCategories() { return service.skillCategories(); }
    @PostMapping("/skill-categories") SkillCategory createSkillCategory(@RequestBody SkillCategoryCommand c) { return service.saveSkillCategory(null, c); }
    @PutMapping("/skill-categories/{id}") SkillCategory updateSkillCategory(@PathVariable UUID id, @RequestBody SkillCategoryCommand c) { return service.saveSkillCategory(id, c); }
    @DeleteMapping("/skill-categories/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void deleteSkillCategory(@PathVariable UUID id) { service.deleteSkillCategory(id); }

    @GetMapping("/experiences") List<Experience> experiences() { return service.experiences(); }
    @PostMapping("/experiences") Experience createExp(@RequestBody ExperienceCommand c) { return service.saveExperience(null, c); }
    @PutMapping("/experiences/{id}") Experience updateExp(@PathVariable UUID id, @RequestBody ExperienceCommand c) { return service.saveExperience(id, c); }
    @DeleteMapping("/experiences/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void deleteExp(@PathVariable UUID id) { service.deleteExperience(id); }

    @GetMapping("/certifications") List<Certification> certifications() { return service.certifications(); }
    @PostMapping("/certifications") Certification createCert(@RequestBody CertificationCommand c) { return service.saveCertification(null, c); }
    @PutMapping("/certifications/{id}") Certification updateCert(@PathVariable UUID id, @RequestBody CertificationCommand c) { return service.saveCertification(id, c); }
    @DeleteMapping("/certifications/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void deleteCert(@PathVariable UUID id) { service.deleteCertification(id); }

    @GetMapping("/profile") Profile profile() { return service.profile(); }
    @PutMapping("/profile") Profile saveProfile(@RequestBody ProfileCommand c) { return service.saveProfile(c); }

    record ProjectRequest(String slug, @NotNull java.util.Map<String, String> title, @NotNull java.util.Map<String, String> summary,
                          java.util.Map<String, String> architectureMd, java.util.Map<String, String> challengesMd,
                          String repoUrl, String liveUrl, String healthUrl, String coverImageUrl, List<String> techStack,
                          @NotBlank String category, boolean featured, int displayOrder, @NotNull com.evervc.devfolio.portfolio.ContentStatus status) {
        ProjectCommand toCommand() {
            return new ProjectCommand(slug, title, summary, architectureMd, challengesMd, repoUrl, liveUrl, healthUrl,
                    coverImageUrl, techStack, category, featured, displayOrder, status);
        }
    }
}
