package com.evervc.devfolio.portfolio.web;

import com.evervc.devfolio.portfolio.application.PortfolioService;
import com.evervc.devfolio.portfolio.application.PortfolioService.*;
import com.evervc.devfolio.portfolio.domain.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import com.evervc.devfolio.shared.web.Constraints;
import com.evervc.devfolio.shared.web.LocalizedRequired;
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
    @PostMapping("/skills") Skill createSkill(@Valid @RequestBody SkillCommand c) { return service.saveSkill(null, c); }
    @PutMapping("/skills/{id}") Skill updateSkill(@PathVariable UUID id, @Valid @RequestBody SkillCommand c) { return service.saveSkill(id, c); }
    @DeleteMapping("/skills/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void deleteSkill(@PathVariable UUID id) { service.deleteSkill(id); }

    @GetMapping("/skill-categories") List<SkillCategory> skillCategories() { return service.skillCategories(); }
    @PostMapping("/skill-categories") SkillCategory createSkillCategory(@Valid @RequestBody SkillCategoryCommand c) { return service.saveSkillCategory(null, c); }
    @PutMapping("/skill-categories/{id}") SkillCategory updateSkillCategory(@PathVariable UUID id, @Valid @RequestBody SkillCategoryCommand c) { return service.saveSkillCategory(id, c); }
    @DeleteMapping("/skill-categories/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void deleteSkillCategory(@PathVariable UUID id) { service.deleteSkillCategory(id); }

    @GetMapping("/experiences") List<Experience> experiences() { return service.experiences(); }
    @PostMapping("/experiences") Experience createExp(@Valid @RequestBody ExperienceCommand c) { return service.saveExperience(null, c); }
    @PutMapping("/experiences/{id}") Experience updateExp(@PathVariable UUID id, @Valid @RequestBody ExperienceCommand c) { return service.saveExperience(id, c); }
    @DeleteMapping("/experiences/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void deleteExp(@PathVariable UUID id) { service.deleteExperience(id); }

    @GetMapping("/certifications") List<Certification> certifications() { return service.certifications(); }
    @PostMapping("/certifications") Certification createCert(@Valid @RequestBody CertificationCommand c) { return service.saveCertification(null, c); }
    @PutMapping("/certifications/{id}") Certification updateCert(@PathVariable UUID id, @Valid @RequestBody CertificationCommand c) { return service.saveCertification(id, c); }
    @DeleteMapping("/certifications/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void deleteCert(@PathVariable UUID id) { service.deleteCertification(id); }

    @GetMapping("/education") List<Education> education() { return service.education(); }
    @PostMapping("/education") Education createEdu(@Valid @RequestBody EducationCommand c) { return service.saveEducation(null, c); }
    @PutMapping("/education/{id}") Education updateEdu(@PathVariable UUID id, @Valid @RequestBody EducationCommand c) { return service.saveEducation(id, c); }
    @DeleteMapping("/education/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void deleteEdu(@PathVariable UUID id) { service.deleteEducation(id); }

    @GetMapping("/recommendations") List<Recommendation> recommendations() { return service.recommendations(); }
    @PostMapping("/recommendations") Recommendation createRec(@Valid @RequestBody RecommendationCommand c) { return service.saveRecommendation(null, c); }
    @PutMapping("/recommendations/{id}") Recommendation updateRec(@PathVariable UUID id, @Valid @RequestBody RecommendationCommand c) { return service.saveRecommendation(id, c); }
    @PostMapping("/recommendations/{id}/approve") Recommendation approveRec(@PathVariable UUID id) { return service.approveRecommendation(id); }
    @DeleteMapping("/recommendations/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void deleteRec(@PathVariable UUID id) { service.deleteRecommendation(id); }

    @GetMapping("/profile") Profile profile() { return service.profile(); }
    @PutMapping("/profile") Profile saveProfile(@Valid @RequestBody ProfileCommand c) { return service.saveProfile(c); }

    record ProjectRequest(
            @Size(max = 140, message = "Máximo 140 caracteres") String slug,
            @LocalizedRequired(message = "Escribe el título") java.util.Map<String, String> title,
            @LocalizedRequired(message = "Escribe un resumen") java.util.Map<String, String> summary,
            java.util.Map<String, String> architectureMd, java.util.Map<String, String> challengesMd,
            @Size(max = 6, message = "Máximo 6 repositorios") List<@Valid ProjectLink> repositories,
            @Size(max = 12, message = "Máximo 12 imágenes en la galería") List<@Valid ProjectImage> gallery,
            @Size(max = 500, message = "Máximo 500 caracteres") @Pattern(regexp = Constraints.HTTP_URL, message = Constraints.HTTP_URL_MSG) String liveUrl,
            @Size(max = 500, message = "Máximo 500 caracteres") @Pattern(regexp = Constraints.HTTP_URL, message = Constraints.HTTP_URL_MSG) String healthUrl,
            @Size(max = 500, message = "Máximo 500 caracteres") @Pattern(regexp = Constraints.HTTP_URL, message = Constraints.HTTP_URL_MSG) String coverImageUrl,
            List<String> techStack,
            @NotBlank(message = "Escribe la categoría") @Size(max = 40, message = "Máximo 40 caracteres") String category,
            boolean featured,
            @Min(value = 0, message = "No puede ser negativo") int displayOrder,
            @NotNull(message = "Elige el estado") com.evervc.devfolio.portfolio.ContentStatus status,
            java.util.Map<String, String> myRole, java.util.Map<String, String> contributionMd,
            @Min(value = 1, message = "Mínimo 1 (proyecto individual)") @Max(value = 500, message = "Máximo 500") Integer teamSize,
            java.time.LocalDate startedOn, java.time.LocalDate endedOn, ProjectStage stage) {
        ProjectCommand toCommand() {
            return new ProjectCommand(slug, title, summary, architectureMd, challengesMd,
                    repositories == null ? List.of() : repositories, gallery == null ? List.of() : gallery, liveUrl, healthUrl,
                    coverImageUrl, techStack == null ? List.of() : techStack, category, featured, displayOrder, status,
                    myRole, contributionMd, teamSize, startedOn, endedOn, stage);
        }
    }
}
