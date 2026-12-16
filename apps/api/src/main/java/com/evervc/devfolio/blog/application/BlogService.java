package com.evervc.devfolio.blog.application;

import com.evervc.devfolio.blog.BlogMetrics;
import com.evervc.devfolio.blog.PostPublished;
import com.evervc.devfolio.blog.PostStatus;
import com.evervc.devfolio.blog.PostUnpublished;
import com.evervc.devfolio.blog.domain.*;
import com.evervc.devfolio.shared.text.Slugs;
import com.evervc.devfolio.shared.web.BadRequestException;
import com.evervc.devfolio.shared.web.Constraints;
import com.evervc.devfolio.shared.web.FieldErrorsException;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import com.evervc.devfolio.shared.web.NotFoundException;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;
import org.hibernate.Hibernate;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class BlogService implements BlogMetrics {

    public static final Set<String> REACTIONS = Set.of("LIKE", "INSIGHTFUL", "MIND_BLOWN");
    public static final Set<String> LOCALES = Set.of("es", "en");

    public record PostCommand(
            @Size(max = 140, message = "Máximo 140 caracteres") String slug,
            String locale, UUID translationKey,
            @NotBlank(message = "Escribe el título") @Size(max = 200, message = "Máximo 200 caracteres") String title,
            @Size(max = 400, message = "Máximo 400 caracteres") String excerpt,
            @Size(max = 170, message = "Máximo 170 caracteres") String seoDescription,
            String contentMd,
            @Size(max = 500, message = "Máximo 500 caracteres") @Pattern(regexp = Constraints.HTTP_URL, message = Constraints.HTTP_URL_MSG) String coverImageUrl,
            List<@Size(max = 60, message = "Cada etiqueta: máximo 60 caracteres") String> tags) {}

    private final PostRepository posts;
    private final TagRepository tags;
    private final EngagementRepository engagement;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    public BlogService(PostRepository posts, TagRepository tags, EngagementRepository engagement,
                       ApplicationEventPublisher events, Clock clock) {
        this.posts = posts;
        this.tags = tags;
        this.engagement = engagement;
        this.events = events;
        this.clock = clock;
    }

    // ---------- Admin ----------

    public Post create(PostCommand c) {
        String locale = locale(c.locale());
        Post p = new Post(locale, c.translationKey(), clock.instant());
        edit(p, c);
        return posts.save(p);
    }

    public Post update(UUID id, PostCommand c) {
        Post p = find(id);
        edit(p, c);
        if (p.isPublished()) publishedEvent(p);
        return p;
    }

    public Post changeStatus(UUID id, PostStatus next) {
        Post p = find(id);
        PostStatus before = p.getStatus();
        if (before == next) return p;
        if (before == PostStatus.ARCHIVED && next == PostStatus.PUBLISHED) {
            throw new BadRequestException("Un artículo archivado vuelve primero a borrador");
        }
        p.transitionTo(next, clock.instant());
        if (next == PostStatus.PUBLISHED) publishedEvent(p);
        else if (before == PostStatus.PUBLISHED) events.publishEvent(new PostUnpublished(p.getId(), p.getSlug(), p.getLocale()));
        return p;
    }

    public void delete(UUID id) {
        Post p = find(id);
        posts.delete(p);
        if (p.isPublished()) events.publishEvent(new PostUnpublished(p.getId(), p.getSlug(), p.getLocale()));
    }

    @Transactional(readOnly = true)
    public List<Post> all() {
        return posts.findAllByOrderByUpdatedAtDesc();
    }

    @Transactional(readOnly = true)
    public Post find(UUID id) {
        return posts.findWithTagsById(id).orElseThrow(() -> new NotFoundException("Artículo no encontrado"));
    }

    private void edit(Post p, PostCommand c) {
        if (c.title() == null || c.title().isBlank()) throw FieldErrorsException.of("title", "Escribe el título");
        String slug = Slugs.of(c.slug() == null || c.slug().isBlank() ? c.title() : c.slug());
        if (posts.existsBySlugAndLocaleAndIdNot(slug, p.getLocale(), p.getId())) {
            throw FieldErrorsException.of("slug", "Ya existe un artículo con el slug «" + slug + "»");
        }
        Set<Tag> resolved = new LinkedHashSet<>();
        for (String name : Optional.ofNullable(c.tags()).orElse(List.of())) {
            if (name == null || name.isBlank()) continue;
            String tagSlug = Slugs.of(name);
            resolved.add(tags.findBySlug(tagSlug).orElseGet(() -> tags.save(new Tag(tagSlug, name.trim()))));
        }
        String excerpt = c.excerpt() == null || c.excerpt().isBlank() ? autoExcerpt(c.contentMd()) : c.excerpt();
        p.edit(slug, c.title().trim(), excerpt, c.seoDescription(), Objects.requireNonNullElse(c.contentMd(), ""),
                c.coverImageUrl(), resolved, clock.instant());
    }

    private void publishedEvent(Post p) {
        events.publishEvent(new PostPublished(p.getId(), p.getSlug(), p.getLocale(), p.getTitle(), p.getExcerpt(),
                p.getContentMd(), p.getTags().stream().map(Tag::getName).toList()));
    }

    static String autoExcerpt(String md) {
        if (md == null) return "";
        String plain = md.replaceAll("(?s)```.*?```", " ")
                .replaceAll("(?m)^#{1,6}\\s.*$", " ")              // los encabezados no son resumen
                .replaceAll("!\\[[^\\]]*]\\([^)]*\\)", " ")        // las imágenes no aportan texto al resumen
                .replaceAll("\\[([^\\]]*)]\\([^)]*\\)", "$1")     // [texto](url) → texto
                .replaceAll("(?m)^\\s*([>*+-]|\\d+\\.)\\s+", "")     // viñetas y citas
                .replaceAll("[*_`~]", "")                          // énfasis, sin dejar huecos
                .replaceAll("\\s+", " ").trim();
        return plain.length() <= 180 ? plain : plain.substring(0, plain.lastIndexOf(' ', 177)) + "…";
    }

    static String locale(String raw) {
        String l = raw == null ? "es" : raw.toLowerCase(Locale.ROOT);
        if (!LOCALES.contains(l)) throw new BadRequestException("Idioma no soportado: " + raw);
        return l;
    }

    // ---------- Público ----------

    @Transactional(readOnly = true)
    public Page<Post> published(String locale, String tag, int page, int size) {
        PageRequest pr = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 50), Sort.by(Sort.Direction.DESC, "publishedAt"));
        return tag == null || tag.isBlank()
                ? posts.findByStatusAndLocale(PostStatus.PUBLISHED, locale(locale), pr)
                : posts.findByStatusAndLocaleAndTag(PostStatus.PUBLISHED, locale(locale), tag, pr);
    }

    @Transactional(readOnly = true)
    public Post publishedBySlug(String slug, String locale) {
        return posts.findBySlugAndLocaleAndStatus(slug, locale(locale), PostStatus.PUBLISHED)
                .orElseThrow(() -> new NotFoundException("Artículo no encontrado"));
    }

    @Transactional(readOnly = true)
    public Map<String, String> translations(Post p) {
        Map<String, String> out = new LinkedHashMap<>();
        posts.findByTranslationKeyAndStatus(p.getTranslationKey(), PostStatus.PUBLISHED)
                .forEach(t -> out.put(t.getLocale(), t.getSlug()));
        return out;
    }

    /**
     * La consulta agrupa y pagina, así que no puede traer las etiquetas con un EntityGraph: se inicializan aquí,
     * dentro de la transacción (son pocos posts). Sin esto, el controlador las leía sin sesión y el detalle fallaba
     * en cuanto un artículo tenía relacionados.
     */
    @Transactional(readOnly = true)
    public List<Post> related(Post p, int limit) {
        List<Post> found = posts.findRelated(p.getId(), p.getLocale(), PageRequest.of(0, limit));
        found.forEach(r -> Hibernate.initialize(r.getTags()));
        return found;
    }

    @Transactional(readOnly = true)
    public List<TagRepository.TagCount> tags(String locale) {
        return tags.countPublished(locale(locale));
    }

    @Transactional(readOnly = true)
    public List<Post> allPublished() {
        return posts.findByStatus(PostStatus.PUBLISHED);
    }

    public void registerView(String slug, String locale, String visitorHash) {
        Post p = publishedBySlug(slug, locale);
        engagement.registerView(p.getId(), visitorHash, LocalDate.now(clock.withZone(ZoneOffset.UTC)));
    }

    public record Reactions(Map<String, Long> counts, List<String> mine, long views) {}

    @Transactional(readOnly = true)
    public Reactions reactions(String slug, String locale, String visitorHash) {
        Post p = publishedBySlug(slug, locale);
        return new Reactions(engagement.reactionCounts(p.getId()), engagement.myReactions(p.getId(), visitorHash), engagement.views(p.getId()));
    }

    public Reactions toggleReaction(String slug, String locale, String kind, String visitorHash) {
        if (!REACTIONS.contains(kind)) throw new BadRequestException("Reacción no válida");
        Post p = publishedBySlug(slug, locale);
        engagement.toggleReaction(p.getId(), kind, visitorHash);
        return reactions(slug, locale, visitorHash);
    }

    // ---------- BlogMetrics (API para analytics) ----------

    @Override
    @Transactional(readOnly = true)
    public List<PostStat> topPosts(Instant since, int limit) {
        return engagement.top(since, limit).stream().map(r -> new PostStat(r.slug(), r.locale(), r.title(), r.views())).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public long totalViews(Instant since) {
        return engagement.total(since);
    }

    @Override
    @Transactional(readOnly = true)
    public long publishedCount() {
        return posts.countByStatus(PostStatus.PUBLISHED);
    }
}
