package com.evervc.devfolio.blog.application;

import com.evervc.devfolio.blog.PostPublished;
import com.evervc.devfolio.blog.domain.Post;
import com.evervc.devfolio.blog.domain.Tag;
import com.evervc.devfolio.shared.events.ReindexRequested;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

/** Re-emite PostPublished para cada artículo publicado cuando el admin pide re-indexar. */
@Component
class BlogReindexer {

    private final BlogService blog;
    private final ApplicationEventPublisher events;

    BlogReindexer(BlogService blog, ApplicationEventPublisher events) {
        this.blog = blog;
        this.events = events;
    }

    @ApplicationModuleListener
    void on(ReindexRequested e) {
        for (Post p : blog.allPublished()) {
            events.publishEvent(new PostPublished(p.getId(), p.getSlug(), p.getLocale(), p.getTitle(), p.getExcerpt(),
                    p.getContentMd(), p.getTags().stream().map(Tag::getName).toList()));
        }
    }
}
