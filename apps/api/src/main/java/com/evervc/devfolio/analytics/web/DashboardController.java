package com.evervc.devfolio.analytics.web;

import com.evervc.devfolio.analytics.domain.AuditRepository;
import com.evervc.devfolio.blog.BlogMetrics;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/analytics")
class DashboardController {

    record Dashboard(long publishedPosts, long views, long failedLogins, List<BlogMetrics.PostStat> topPosts,
                     List<AuditRepository.QuestionStat> topQuestions, List<AuditRepository.QuestionStat> unanswered,
                     List<AuditRepository.DailyCount> chatsPerDay, List<AuditRepository.LoginRow> recentLogins) {}

    private final BlogMetrics blog;
    private final AuditRepository audit;

    DashboardController(BlogMetrics blog, AuditRepository audit) {
        this.blog = blog;
        this.audit = audit;
    }

    @GetMapping
    Dashboard dashboard(@RequestParam(defaultValue = "30") int days) {
        Instant since = Instant.now().minus(Duration.ofDays(Math.min(Math.max(days, 1), 365)));
        return new Dashboard(blog.publishedCount(), blog.totalViews(since), audit.failedLogins(since),
                blog.topPosts(since, 10), audit.topQuestions(since, 10), audit.unanswered(since, 10),
                audit.chatsPerDay(since), audit.recentLogins(20));
    }
}
