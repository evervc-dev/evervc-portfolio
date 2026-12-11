package com.evervc.devfolio.blog.web;

import com.evervc.devfolio.blog.application.BlogService;
import com.evervc.devfolio.blog.application.BlogService.Reactions;
import com.evervc.devfolio.blog.domain.Post;
import com.evervc.devfolio.blog.domain.Tag;
import com.evervc.devfolio.blog.domain.TagRepository;
import com.evervc.devfolio.shared.security.VisitorHasher;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/public/posts")
class BlogPublicController {

    record TagView(String slug, String name) {}
    record PostCard(String slug, String locale, String title, String excerpt, String coverImageUrl, int readingTimeMin,
                    Instant publishedAt, List<TagView> tags) {}
    record PostDetail(String slug, String locale, String title, String excerpt, String seoDescription, String contentMd,
                      String coverImageUrl, int readingTimeMin, Instant publishedAt, Instant updatedAt, List<TagView> tags,
                      Map<String, String> translations, List<PostCard> related) {}
    record PageView<T>(List<T> items, int page, int size, long total, int totalPages) {}
    record SitemapEntry(String slug, String locale, Instant updatedAt) {}
    record ReactionRequest(String kind) {}

    private final BlogService blog;
    private final VisitorHasher hasher;

    BlogPublicController(BlogService blog, VisitorHasher hasher) {
        this.blog = blog;
        this.hasher = hasher;
    }

    @GetMapping
    PageView<PostCard> list(@RequestParam(defaultValue = "es") String locale, @RequestParam(required = false) String tag,
                            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "9") int size) {
        Page<Post> p = blog.published(locale, tag, page, size);
        return new PageView<>(p.getContent().stream().map(BlogPublicController::card).toList(), p.getNumber(), p.getSize(),
                p.getTotalElements(), p.getTotalPages());
    }

    @GetMapping("/tags")
    List<TagRepository.TagCount> tags(@RequestParam(defaultValue = "es") String locale) {
        return blog.tags(locale);
    }

    @GetMapping("/sitemap")
    List<SitemapEntry> sitemap() {
        return blog.allPublished().stream().map(p -> new SitemapEntry(p.getSlug(), p.getLocale(), p.getUpdatedAt())).toList();
    }

    @GetMapping("/{slug}")
    PostDetail detail(@PathVariable String slug, @RequestParam(defaultValue = "es") String locale) {
        Post p = blog.publishedBySlug(slug, locale);
        return new PostDetail(p.getSlug(), p.getLocale(), p.getTitle(), p.getExcerpt(), p.getSeoDescription(), p.getContentMd(),
                p.getCoverImageUrl(), p.getReadingTimeMin(), p.getPublishedAt(), p.getUpdatedAt(), tags(p),
                blog.translations(p), blog.related(p, 3).stream().map(BlogPublicController::card).toList());
    }

    @PostMapping("/{slug}/views")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void view(@PathVariable String slug, @RequestParam(defaultValue = "es") String locale, HttpServletRequest req) {
        blog.registerView(slug, locale, hasher.hash(req));
    }

    @GetMapping("/{slug}/reactions")
    Reactions reactions(@PathVariable String slug, @RequestParam(defaultValue = "es") String locale, HttpServletRequest req) {
        return blog.reactions(slug, locale, hasher.hash(req));
    }

    @PostMapping("/{slug}/reactions")
    Reactions react(@PathVariable String slug, @RequestParam(defaultValue = "es") String locale,
                    @RequestBody ReactionRequest body, HttpServletRequest req) {
        return blog.toggleReaction(slug, locale, body.kind(), hasher.hash(req));
    }

    static PostCard card(Post p) {
        return new PostCard(p.getSlug(), p.getLocale(), p.getTitle(), p.getExcerpt(), p.getCoverImageUrl(), p.getReadingTimeMin(),
                p.getPublishedAt(), tags(p));
    }

    static List<TagView> tags(Post p) {
        return p.getTags().stream().map((Tag t) -> new TagView(t.getSlug(), t.getName())).toList();
    }
}
