package com.evervc.devfolio.analytics.domain;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Tablas de auditoría propias del módulo: chat_audit_logs y login_audits. Solo inserts y agregados. */
@Repository
public class AuditRepository {

    private final JdbcClient jdbc;

    public AuditRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public void saveChat(String sessionId, String locale, String question, String normalized, String sourcesJson, boolean answered, Instant at) {
        jdbc.sql("""
                insert into chat_audit_logs(id, session_id, locale, question, question_normalized, sources_used, answered, created_at)
                values (?, ?, ?, ?, ?, cast(? as jsonb), ?, ?)""")
                .params(UUID.randomUUID(), sessionId, locale, question, normalized, sourcesJson, answered, Timestamp.from(at)).update();
    }

    public void saveLogin(String email, boolean success, String stage, String reason, String visitorHash, Instant at) {
        jdbc.sql("""
                insert into login_audits(id, email, success, stage, reason, visitor_hash, created_at)
                values (?, ?, ?, ?, ?, ?, ?)""")
                .params(UUID.randomUUID(), email, success, stage, reason, visitorHash, Timestamp.from(at)).update();
    }

    public record QuestionStat(String question, long times, boolean answered) {}
    public record LoginRow(String email, boolean success, String stage, String reason, Instant at) {}
    public record DailyCount(String day, long count) {}

    public List<QuestionStat> topQuestions(Instant since, int limit) {
        return jdbc.sql("""
                select min(question) as q, count(*) as n, bool_or(answered) as answered from chat_audit_logs
                where created_at >= ? group by question_normalized order by n desc limit ?""")
                .params(Timestamp.from(since), limit)
                .query((rs, i) -> new QuestionStat(rs.getString(1), rs.getLong(2), rs.getBoolean(3))).list();
    }

    public List<QuestionStat> unanswered(Instant since, int limit) {
        return jdbc.sql("""
                select min(question), count(*), false from chat_audit_logs
                where created_at >= ? and not answered group by question_normalized order by count(*) desc limit ?""")
                .params(Timestamp.from(since), limit)
                .query((rs, i) -> new QuestionStat(rs.getString(1), rs.getLong(2), false)).list();
    }

    public List<DailyCount> chatsPerDay(Instant since) {
        return jdbc.sql("""
                select to_char(date_trunc('day', created_at), 'YYYY-MM-DD'), count(*) from chat_audit_logs
                where created_at >= ? group by 1 order by 1""")
                .param(Timestamp.from(since)).query((rs, i) -> new DailyCount(rs.getString(1), rs.getLong(2))).list();
    }

    public List<LoginRow> recentLogins(int limit) {
        return jdbc.sql("select email, success, stage, reason, created_at from login_audits order by created_at desc limit ?")
                .param(limit)
                .query((rs, i) -> new LoginRow(rs.getString(1), rs.getBoolean(2), rs.getString(3), rs.getString(4),
                        rs.getTimestamp(5).toInstant())).list();
    }

    public long failedLogins(Instant since) {
        return jdbc.sql("select count(*) from login_audits where not success and created_at >= ?")
                .param(Timestamp.from(since)).query(Long.class).single();
    }

    public int purgeOlderThan(Instant cutoff) {
        int a = jdbc.sql("delete from chat_audit_logs where created_at < ?").param(Timestamp.from(cutoff)).update();
        int b = jdbc.sql("delete from login_audits where created_at < ?").param(Timestamp.from(cutoff)).update();
        return a + b;
    }
}
