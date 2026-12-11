package com.evervc.devfolio.blog.domain;

import com.evervc.devfolio.blog.PostStatus;
import com.evervc.devfolio.shared.text.ReadingTime;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.UUID;

/**
 * Un artículo en UN idioma. Las versiones ES/EN comparten {@code translationKey}, así cada idioma tiene
 * su propio slug (SEO) y se enlazan con hreflang.
 */
@Entity
@Table(name = "blog_posts")
public class Post {
    @Id private UUID id;
    @Column(nullable = false) private String slug;
    @Column(nullable = false, length = 2) private String locale;
    @Column(name = "translation_key", nullable = false) private UUID translationKey;
    @Column(nullable = false) private String title;
    @Column(nullable = false) private String excerpt;
    @Column(name = "seo_description") private String seoDescription;
    @Column(name = "content_md", nullable = false) private String contentMd;
    @Column(name = "cover_image_url") private String coverImageUrl;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private PostStatus status = PostStatus.DRAFT;
    @Column(name = "reading_time_min", nullable = false) private int readingTimeMin;
    @Column(name = "published_at") private Instant publishedAt;
    @Column(name = "created_at", nullable = false) private Instant createdAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;

    @ManyToMany
    @JoinTable(name = "post_tags", joinColumns = @JoinColumn(name = "post_id"), inverseJoinColumns = @JoinColumn(name = "tag_id"))
    private Set<Tag> tags = new LinkedHashSet<>();

    protected Post() {}

    public Post(String locale, UUID translationKey, Instant now) {
        this.id = UUID.randomUUID();
        this.locale = locale;
        this.translationKey = translationKey == null ? UUID.randomUUID() : translationKey;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public void edit(String slug, String title, String excerpt, String seoDescription, String contentMd, String coverImageUrl,
                     Set<Tag> tags, Instant now) {
        this.slug = slug;
        this.title = title;
        this.excerpt = excerpt;
        this.seoDescription = seoDescription;
        this.contentMd = contentMd;
        this.coverImageUrl = coverImageUrl;
        this.tags = new LinkedHashSet<>(tags);
        this.readingTimeMin = ReadingTime.minutes(contentMd);
        this.updatedAt = now;
    }

    /** Máquina de estados: DRAFT ⇄ PUBLISHED → ARCHIVED → DRAFT. La primera publicación fija publishedAt. */
    public void transitionTo(PostStatus next, Instant now) {
        if (next == PostStatus.PUBLISHED && publishedAt == null) publishedAt = now;
        this.status = next;
        this.updatedAt = now;
    }

    public boolean isPublished() { return status == PostStatus.PUBLISHED; }

    public UUID getId() { return id; }
    public String getSlug() { return slug; }
    public String getLocale() { return locale; }
    public UUID getTranslationKey() { return translationKey; }
    public String getTitle() { return title; }
    public String getExcerpt() { return excerpt; }
    public String getSeoDescription() { return seoDescription; }
    public String getContentMd() { return contentMd; }
    public String getCoverImageUrl() { return coverImageUrl; }
    public PostStatus getStatus() { return status; }
    public int getReadingTimeMin() { return readingTimeMin; }
    public Instant getPublishedAt() { return publishedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public Set<Tag> getTags() { return tags; }
}
