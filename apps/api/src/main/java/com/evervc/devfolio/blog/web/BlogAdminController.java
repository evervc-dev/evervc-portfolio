package com.evervc.devfolio.blog.web;

import com.evervc.devfolio.blog.PostStatus;
import com.evervc.devfolio.blog.application.BlogService;
import com.evervc.devfolio.blog.application.BlogService.PostCommand;
import com.evervc.devfolio.blog.domain.Post;
import com.evervc.devfolio.blog.domain.Tag;
import jakarta.validation.Valid;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/posts")
class BlogAdminController {

    record AdminPost(UUID id, String slug, String locale, UUID translationKey, String title, String excerpt, String seoDescription,
                     String contentMd, String coverImageUrl, PostStatus status, int readingTimeMin, Instant publishedAt,
                     Instant updatedAt, List<String> tags) {}
    record StatusRequest(PostStatus status) {}

    private final BlogService blog;

    BlogAdminController(BlogService blog) {
        this.blog = blog;
    }

    @GetMapping List<AdminPost> list() { return blog.all().stream().map(BlogAdminController::view).toList(); }
    @GetMapping("/{id}") AdminPost get(@PathVariable UUID id) { return view(blog.find(id)); }

    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    AdminPost create(@Valid @RequestBody PostCommand c) { return view(blog.create(c)); }

    @PutMapping("/{id}")
    AdminPost update(@PathVariable UUID id, @Valid @RequestBody PostCommand c) { return view(blog.update(id, c)); }

    @PostMapping("/{id}/status")
    AdminPost status(@PathVariable UUID id, @RequestBody StatusRequest r) { return view(blog.changeStatus(id, r.status())); }

    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable UUID id) { blog.delete(id); }

    static AdminPost view(Post p) {
        return new AdminPost(p.getId(), p.getSlug(), p.getLocale(), p.getTranslationKey(), p.getTitle(), p.getExcerpt(),
                p.getSeoDescription(), p.getContentMd(), p.getCoverImageUrl(), p.getStatus(), p.getReadingTimeMin(),
                p.getPublishedAt(), p.getUpdatedAt(), p.getTags().stream().map(Tag::getName).toList());
    }
}
