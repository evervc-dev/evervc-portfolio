package com.evervc.devfolio;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.evervc.devfolio.support.FakeAiConfig;
import com.evervc.devfolio.support.IntegrationTest;
import dev.samstevens.totp.code.DefaultCodeGenerator;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * Recorrido end-to-end del backend: login 2FA → publicar artículo → evento → embeddings → chat RAG con fuentes.
 * Los pasos comparten estado a propósito (como lo haría un usuario real), por eso van ordenados.
 */
@IntegrationTest
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class ApiFlowIT {

    static Cookie session;
    static String postId;

    @Autowired MockMvc mvc;
    @Autowired JdbcClient jdbc;

    @Test @Order(1)
    void wrongPasswordIsRejectedWithGenericMessage() throws Exception {
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@evervc.dev\",\"password\":\"nope-nope-nope\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("Credenciales inválidas"))
                // Cabeceras de seguridad también sobre http (detrás del túnel la API nunca ve https)
                .andExpect(header().string("Strict-Transport-Security", "max-age=31536000"))
                .andExpect(header().string("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'"));
    }

    @Test @Order(2)
    void firstLoginEnrollsTotpAndSetsHttpOnlyCookie() throws Exception {
        String body = mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@evervc.dev\",\"password\":\"correct-horse-battery\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.step").value("TOTP_SETUP"))
                .andReturn().getResponse().getContentAsString();
        String challenge = field(body, "challenge");
        String secret = field(body, "secret");

        mvc.perform(post("/api/v1/auth/totp").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"challenge\":\"" + challenge + "\",\"code\":\"000000\"}"))
                .andExpect(status().isUnauthorized());

        String code = new DefaultCodeGenerator().generate(secret, Math.floorDiv(Instant.now().getEpochSecond(), 30));
        MvcResult ok = mvc.perform(post("/api/v1/auth/totp").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"challenge\":\"" + challenge + "\",\"code\":\"" + code + "\"}"))
                .andExpect(status().isOk())
                .andExpect(header().string("Set-Cookie", org.hamcrest.Matchers.allOf(
                        org.hamcrest.Matchers.containsString("HttpOnly"),
                        org.hamcrest.Matchers.containsString("SameSite=Strict"))))
                .andReturn();
        session = ok.getResponse().getCookie("evervc_session");
        assertThat(session).isNotNull();

        mvc.perform(get("/api/v1/auth/me").cookie(session)).andExpect(status().isOk()).andExpect(jsonPath("$.email").value("admin@evervc.dev"));
        mvc.perform(get("/api/v1/auth/me")).andExpect(status().isUnauthorized());

        // Segundo login: ya no ofrece enrolar, exige TOTP.
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@evervc.dev\",\"password\":\"correct-horse-battery\"}"))
                .andExpect(jsonPath("$.step").value("TOTP"));
    }

    @Test @Order(3)
    void adminMutationsRequireAntiCsrfHeader() throws Exception {
        mvc.perform(post("/api/v1/admin/posts").cookie(session).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
    }

    @Test @Order(4)
    void publishingAPostMakesItPublicAndIndexesIt() throws Exception {
        String created = mvc.perform(post("/api/v1/admin/posts").cookie(session).header("X-Evervc-Admin", "1")
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"locale":"es","title":"Spring Security con JWT en cookies",
                                 "contentMd":"## Por qué cookies\\nSpring Security valida el JWT en una cookie HttpOnly. Docker y Coolify lo despliegan.",
                                 "tags":["Spring Security","Docker"]}"""))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("spring-security-con-jwt-en-cookies"))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andReturn().getResponse().getContentAsString();
        postId = field(created, "id");

        mvc.perform(get("/api/v1/public/posts/spring-security-con-jwt-en-cookies")).andExpect(status().isNotFound());

        mvc.perform(post("/api/v1/admin/posts/" + postId + "/status").cookie(session).header("X-Evervc-Admin", "1")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"PUBLISHED\"}"))
                .andExpect(jsonPath("$.status").value("PUBLISHED"));

        mvc.perform(get("/api/v1/public/posts?locale=es&tag=docker"))
                .andExpect(jsonPath("$.items[0].title").value("Spring Security con JWT en cookies"))
                .andExpect(jsonPath("$.items[0].tags.length()").value(2));

        // El listener de Modulith es asíncrono y post-commit: esperamos a que aparezcan los embeddings.
        long chunks = 0;
        for (int i = 0; i < 50 && chunks == 0; i++) {
            Thread.sleep(100);
            chunks = jdbc.sql("select count(*) from document_embeddings where metadata->>'slug' = ?")
                    .param("spring-security-con-jwt-en-cookies").query(Long.class).single();
        }
        assertThat(chunks).isPositive();
    }

    @Test @Order(5)
    void viewsAndReactionsAreAnonymousAndIdempotent() throws Exception {
        String slug = "/api/v1/public/posts/spring-security-con-jwt-en-cookies";
        mvc.perform(post(slug + "/views")).andExpect(status().isNoContent());
        mvc.perform(post(slug + "/views")).andExpect(status().isNoContent());
        mvc.perform(post(slug + "/reactions").contentType(MediaType.APPLICATION_JSON).content("{\"kind\":\"LIKE\"}"))
                .andExpect(jsonPath("$.counts.LIKE").value(1))
                .andExpect(jsonPath("$.views").value(1));
        mvc.perform(post(slug + "/reactions").contentType(MediaType.APPLICATION_JSON).content("{\"kind\":\"LIKE\"}"))
                .andExpect(jsonPath("$.counts.LIKE").doesNotExist());
        mvc.perform(post(slug + "/reactions").contentType(MediaType.APPLICATION_JSON).content("{\"kind\":\"HACK\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test @Order(6)
    void chatStreamsSourcesThenTokensAndIsRateLimited() throws Exception {
        String req = "{\"question\":\"¿Qué experiencia tiene con Spring Security y Docker?\",\"locale\":\"es\"}";
        MvcResult started = mvc.perform(post("/api/v1/public/ai/chat").contentType(MediaType.APPLICATION_JSON).content(req))
                .andExpect(request().asyncStarted()).andReturn();
        String sse = mvc.perform(asyncDispatch(started)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();

        assertThat(sse).contains("event:sources").contains("spring-security-con-jwt-en-cookies")
                .contains("event:token").contains("event:done");
        assertThat(sse.indexOf("event:sources")).isLessThan(sse.indexOf("event:token"));
        assertThat(String.join("", sse.lines().filter(l -> l.startsWith("data:")).map(l -> l.substring(5)).toList()))
                .contains("JWT en cookies");

        // Límite de 3/min en tests: la 1ª ya contó; 2 más pasan y la siguiente es 429.
        for (int i = 0; i < 2; i++) {
            mvc.perform(post("/api/v1/public/ai/chat").contentType(MediaType.APPLICATION_JSON).content(req)).andReturn();
        }
        mvc.perform(post("/api/v1/public/ai/chat").contentType(MediaType.APPLICATION_JSON).content(req))
                .andExpect(status().isTooManyRequests());
    }

    @Test @Order(7)
    void dashboardAggregatesAuditTrail() throws Exception {
        Thread.sleep(500);
        mvc.perform(get("/api/v1/admin/analytics").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.publishedPosts").value(1))
                .andExpect(jsonPath("$.failedLogins").value(org.hamcrest.Matchers.greaterThanOrEqualTo(2)))
                .andExpect(jsonPath("$.topQuestions[0].times").value(org.hamcrest.Matchers.greaterThanOrEqualTo(1)));
    }

    @Test @Order(8)
    void unpublishingRemovesEmbeddings() throws Exception {
        mvc.perform(post("/api/v1/admin/posts/" + postId + "/status").cookie(session).header("X-Evervc-Admin", "1")
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"ARCHIVED\"}")).andExpect(status().isOk());
        long chunks = 1;
        for (int i = 0; i < 50 && chunks > 0; i++) {
            Thread.sleep(100);
            chunks = jdbc.sql("select count(*) from document_embeddings where metadata->>'sourceId' = ?").param(postId).query(Long.class).single();
        }
        assertThat(chunks).isZero();
    }

    @Test @Order(9)
    void publicPortfolioIsLocalized() throws Exception {
        mvc.perform(get("/api/v1/public/portfolio?locale=en"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.featuredProjects[0].slug").value("evervc-dev"))
                // Sin traducir todavía o ya traducido, pero nunca el «en» escrito a mano en los datos de ejemplo
                .andExpect(jsonPath("$.featuredProjects[0].title").value(org.hamcrest.Matchers.endsWith("evervc.dev — Portafolio con asistente RAG")));
        mvc.perform(get("/api/v1/admin/portfolio/projects")).andExpect(status().isUnauthorized());
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
    }

    /** Los formularios del panel reciben un error por campo (422) en vez de un 500 de la base de datos o un 400 mudo. */
    @Test @Order(20)
    void adminFormsGetFieldErrors() throws Exception {
        mvc.perform(post("/api/v1/admin/portfolio/experiences").cookie(session).header("X-Evervc-Admin", "1")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"company\":\"\",\"role\":{},\"displayOrder\":0}"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.detail").value("Revisa los 3 campos marcados"))
                .andExpect(jsonPath("$.errors.company").value("Escribe la empresa"))
                .andExpect(jsonPath("$.errors.role").value("Escribe el rol"))
                .andExpect(jsonPath("$.errors.startDate").value("Elige la fecha de inicio"));

        mvc.perform(post("/api/v1/admin/portfolio/experiences").cookie(session).header("X-Evervc-Admin", "1")
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"company":"ACME","role":{"es":"Dev"},"startDate":"2024-05-01","endDate":"2024-01-01","displayOrder":0}"""))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.endDate").value("No puede ser anterior a la fecha de inicio"));

        mvc.perform(post("/api/v1/admin/portfolio/certifications").cookie(session).header("X-Evervc-Admin", "1")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"AWS\",\"issuer\":\"Amazon\",\"issuedOn\":\"31/12/2024\",\"displayOrder\":0}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("El campo «issuedOn» tiene un formato inválido"))
                .andExpect(jsonPath("$.errors.issuedOn").value("Formato inválido"));

        // ID de credencial: se guarda sin espacios y se publica junto a la URL de verificación
        mvc.perform(post("/api/v1/admin/portfolio/certifications").cookie(session).header("X-Evervc-Admin", "1")
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"name":"Cert con ID","issuer":"Emisor","credentialUrl":"https://verify.example.com","credentialId":"  ABC-123  ","displayOrder":0}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.credentialId").value("ABC-123"));
        mvc.perform(get("/api/v1/public/portfolio?locale=es"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.certifications[?(@.name == 'Cert con ID')].credentialId").value("ABC-123"));
    }

    /** V11 pasa repo_url a repositories; un proyecto puede tener varios repositorios con nombre y una galería. */
    @Test @Order(21)
    void projectsHaveNamedRepositoriesAndGallery() throws Exception {
        mvc.perform(get("/api/v1/public/projects/evervc-dev?locale=es"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.repositories.length()").value(1))
                .andExpect(jsonPath("$.repositories[0].label").value(""))
                .andExpect(jsonPath("$.repositories[0].url").value(org.hamcrest.Matchers.startsWith("https://github.com/")));

        mvc.perform(post("/api/v1/admin/portfolio/projects").cookie(session).header("X-Evervc-Admin", "1")
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"title":{"es":"RutaSV"},"summary":{"es":"Turismo"},"category":"Full Stack","status":"PUBLISHED","featured":false,"displayOrder":0,
                                 "repositories":[{"label":"Repositorio Backend","url":"https://github.com/a/api"},{"label":" Repositorio Frontend ","url":"https://github.com/b/web"}],
                                 "gallery":[{"url":"https://cdn.example.com/1.png","caption":"Inicio"},{"url":"https://cdn.example.com/2.png"}]}"""))
                .andExpect(status().isCreated());
        mvc.perform(get("/api/v1/public/projects/rutasv?locale=es"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.repositories[1].label").value("Repositorio Frontend"))
                .andExpect(jsonPath("$.gallery.length()").value(2))
                .andExpect(jsonPath("$.gallery[0].caption").value("Inicio"))
                .andExpect(jsonPath("$.gallery[1].caption").value(""));
        mvc.perform(get("/api/v1/public/projects?locale=es"))
                .andExpect(jsonPath("$[?(@.slug == 'rutasv')].repoUrl").value("https://github.com/a/api"));

        mvc.perform(post("/api/v1/admin/portfolio/projects").cookie(session).header("X-Evervc-Admin", "1")
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"title":{"es":"Malo"},"summary":{"es":"x"},"category":"x","status":"DRAFT","featured":false,"displayOrder":0,
                                 "repositories":[{"label":"Back","url":"github.com/a"}]}"""))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors['repositories[0].url']").value("Debe ser una URL completa que empiece por https://"));
    }

    @Test @Order(22)
    void recruiterDataIsEditableAndPublic() throws Exception {
        String admin = "/api/v1/admin/portfolio/";
        mvc.perform(post(admin + "projects").cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON).content("""
                        {"title":{"es":"Equipo"},"summary":{"es":"x"},"category":"Web","status":"PUBLISHED","featured":false,"displayOrder":0,
                         "myRole":{"es":"Backend developer"},"contributionMd":{"es":"Diseñé la API"},"teamSize":5,
                         "startedOn":"2025-02-01","stage":"IN_PROGRESS"}"""))
                .andExpect(status().isCreated());
        mvc.perform(get("/api/v1/public/projects/equipo?locale=es"))
                .andExpect(jsonPath("$.myRole").value("Backend developer"))
                .andExpect(jsonPath("$.contributionMd").value("Diseñé la API"))
                .andExpect(jsonPath("$.teamSize").value(5))
                .andExpect(jsonPath("$.stage").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.endedOn").doesNotExist());
        mvc.perform(post(admin + "projects").cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON).content("""
                        {"title":{"es":"Fechas malas"},"summary":{"es":"x"},"category":"Web","status":"DRAFT","featured":false,"displayOrder":0,
                         "teamSize":0,"startedOn":"2025-02-01","endedOn":"2024-01-01"}"""))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.teamSize").exists());

        mvc.perform(post(admin + "education").cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON).content("""
                        {"institution":"Universidad de El Salvador","degree":{"es":"Ingeniería de Sistemas"},"startDate":"2020-02-01","displayOrder":0}"""))
                .andExpect(status().isOk());
        mvc.perform(post(admin + "recommendations").cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON).content("""
                        {"authorName":"Ana López","authorTitle":"Docente","relationship":"TEACHER","quote":{"es":"Muy responsable"},"visible":true,"displayOrder":0}"""))
                .andExpect(status().isOk());
        mvc.perform(post(admin + "recommendations").cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON).content("""
                        {"authorName":"Oculta","relationship":"CLIENT","quote":{"es":"No publicar"},"visible":false,"displayOrder":1}"""))
                .andExpect(status().isOk());
        mvc.perform(post(admin + "experiences").cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON).content("""
                        {"company":"UES","role":{"es":"Instructor"},"startDate":"2024-01-01","kind":"VOLUNTEER","displayOrder":9}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kind").value("VOLUNTEER"));

        mvc.perform(get("/api/v1/public/portfolio?locale=es"))
                .andExpect(jsonPath("$.education[0].degree").value("Ingeniería de Sistemas"))
                .andExpect(jsonPath("$.recommendations.length()").value(1))
                .andExpect(jsonPath("$.recommendations[0].relationship").value("TEACHER"))
                .andExpect(jsonPath("$.experience[?(@.company == 'UES')].kind").value("VOLUNTEER"))
                .andExpect(jsonPath("$.skills[0].level").doesNotExist());
    }

    @Test @Order(23)
    void siteSettingsAreEditableAndPublicFallsBackToNull() throws Exception {
        mvc.perform(get("/api/v1/public/site?locale=es"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ai").value(true))
                .andExpect(jsonPath("$.sections.length()").value(6))
                .andExpect(jsonPath("$.texts.projects.title").doesNotExist())
                .andExpect(jsonPath("$.availableLabel").doesNotExist());

        mvc.perform(put("/api/v1/admin/site").cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON).content("""
                        {"seasonalEffect":"<b>","sourceUrl":"github.com/sin-esquema","projectsTitle":{"es":"%s"}}""".formatted("x".repeat(121))))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.sourceUrl").exists())
                .andExpect(jsonPath("$.errors.seasonalEffect").exists())
                .andExpect(jsonPath("$.errors.projectsTitle").value("Máximo 120 caracteres"));

        mvc.perform(put("/api/v1/admin/site").cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON).content("""
                        {"availableLabel":{"es":"Abierto a oportunidades laborales"},"projectsTitle":{"es":"Lo que he construido"},
                         "sections":[{"key":"blog","visible":false},{"key":"projects","visible":true},{"key":"inventada","visible":true},{"key":"blog","visible":true}],
                         "assistantTone":"FORMAL","assistantInstructions":"Menciona que busca empleo en San Salvador.","siteName":"  evervc.dev  ","seasonalEffect":"auto"}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.siteName").value("evervc.dev"))
                .andExpect(jsonPath("$.sections.length()").value(6))
                .andExpect(jsonPath("$.sections[0].key").value("blog"))
                .andExpect(jsonPath("$.sections[0].visible").value(false))
                .andExpect(jsonPath("$.sections[1].key").value("projects"))
                .andExpect(jsonPath("$.sections[2].key").value("about"));

        mvc.perform(get("/api/v1/public/site?locale=en"))
                .andExpect(jsonPath("$.availableLabel").value("Abierto a oportunidades laborales"))
                .andExpect(jsonPath("$.texts.projects.title").value("Lo que he construido"))
                .andExpect(jsonPath("$.seasonalEffect").value("auto"))
                .andExpect(jsonPath("$.assistantInstructions").doesNotExist());

        // Volver a los valores por defecto para no afectar a otras pruebas
        mvc.perform(put("/api/v1/admin/site").cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isOk());
    }

    @Test @Order(24)
    void contactMessagesReachTheInbox() throws Exception {
        String json = """
                {"name":"Ana Recruiter","email":"Ana@Empresa.com","reason":"JOB","message":"Hola, tenemos una vacante para ti.","locale":"es"}""";
        mvc.perform(post("/api/v1/public/contact").contentType(MediaType.APPLICATION_JSON).content(json)).andExpect(status().isAccepted());
        // Bot: el campo trampa viene relleno → responde igual, pero no se guarda
        mvc.perform(post("/api/v1/public/contact").contentType(MediaType.APPLICATION_JSON).content("""
                        {"name":"Bot","email":"bot@spam.io","message":"Compra seguidores baratos ya","website":"http://spam.io"}"""))
                .andExpect(status().isAccepted());
        mvc.perform(post("/api/v1/public/contact").contentType(MediaType.APPLICATION_JSON).content("""
                        {"name":"","email":"no-es-correo","message":"corto"}"""))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.errors.name").exists()).andExpect(jsonPath("$.errors.email").exists()).andExpect(jsonPath("$.errors.message").exists());

        String list = mvc.perform(get("/api/v1/admin/contact").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].email").value("ana@empresa.com"))
                .andExpect(jsonPath("$[0].readAt").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        mvc.perform(get("/api/v1/admin/contact/unread").cookie(session)).andExpect(jsonPath("$.unread").value(1));
        String id = field(list, "id");
        mvc.perform(put("/api/v1/admin/contact/" + id + "/read").cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON).content("{\"read\":true}"))
                .andExpect(jsonPath("$.readAt").exists());
        mvc.perform(get("/api/v1/admin/contact/unread").cookie(session)).andExpect(jsonPath("$.unread").value(0));
        mvc.perform(get("/api/v1/admin/contact")).andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/v1/admin/contact/" + id).cookie(session).header("X-Evervc-Admin", "1")).andExpect(status().isNoContent());
    }

    @Test @Order(25)
    void recommendationInviteIsSingleUseAndNeedsApproval() throws Exception {
        String admin = "/api/v1/admin/portfolio/";
        String created = mvc.perform(post(admin + "recommendation-invites").cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"recipientName\":\"Prof. Marta\",\"message\":\"¿Me ayudas con una recomendación?\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.invite.state").value("ACTIVE"))
                .andReturn().getResponse().getContentAsString();
        String token = field(created, "token");
        assertThat(token).hasSizeGreaterThanOrEqualTo(40);
        // El token nunca vuelve a salir en el listado
        mvc.perform(get(admin + "recommendation-invites").cookie(session))
                .andExpect(jsonPath("$[0].recipientName").value("Prof. Marta"))
                .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString(token))));

        String pub = "/api/v1/public/recommendation-invites/";
        mvc.perform(get(pub + "no-existe")).andExpect(status().isNotFound());
        mvc.perform(get(pub + token)).andExpect(status().isOk()).andExpect(jsonPath("$.recipientName").value("Prof. Marta"));

        String body = """
                {"authorName":"Marta López","authorTitle":"Docente","authorOrg":"Universidad","relationship":"TEACHER",
                 "quote":"Fue un estudiante constante y curioso, siempre dispuesto a ayudar al equipo.","authorEmail":"marta@uni.edu","consent":%s}""";
        mvc.perform(post(pub + token).contentType(MediaType.APPLICATION_JSON).content(body.formatted("false")))
                .andExpect(status().isUnprocessableContent()).andExpect(jsonPath("$.errors.consent").exists());
        mvc.perform(post(pub + token).contentType(MediaType.APPLICATION_JSON).content(body.formatted("true"))).andExpect(status().isAccepted());
        // Un solo uso
        mvc.perform(post(pub + token).contentType(MediaType.APPLICATION_JSON).content(body.formatted("true"))).andExpect(status().isGone());
        mvc.perform(get(pub + token)).andExpect(status().isGone());

        // Pendiente: no es pública hasta aprobarla
        mvc.perform(get("/api/v1/public/portfolio?locale=es"))
                .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("Marta López"))));
        String recs = mvc.perform(get(admin + "recommendations").cookie(session)).andReturn().getResponse().getContentAsString();
        String q = "$[?(@.authorName == 'Marta López')]";
        java.util.List<String> statuses = com.jayway.jsonpath.JsonPath.read(recs, q + ".status");
        java.util.List<String> origins = com.jayway.jsonpath.JsonPath.read(recs, q + ".origin");
        java.util.List<String> emails = com.jayway.jsonpath.JsonPath.read(recs, q + ".authorEmail");
        assertThat(statuses).containsExactly("PENDING");
        assertThat(origins).containsExactly("INVITE");
        assertThat(emails).containsExactly("marta@uni.edu");
        String recId = com.jayway.jsonpath.JsonPath.<java.util.List<String>>read(recs, q + ".id").getFirst();

        // El dueño no puede cambiar su texto
        mvc.perform(put(admin + "recommendations/" + recId).cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON).content("""
                        {"authorName":"Marta López","relationship":"TEACHER","quote":{"es":"Texto cambiado por el dueño"},"visible":true,"displayOrder":0}"""))
                .andExpect(status().isUnprocessableContent()).andExpect(jsonPath("$.errors.quote").exists());

        mvc.perform(post(admin + "recommendations/" + recId + "/approve").cookie(session).header("X-Evervc-Admin", "1"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("APPROVED")).andExpect(jsonPath("$.visible").value(true));
        mvc.perform(get("/api/v1/public/portfolio?locale=es"))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("Marta López")))
                .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("marta@uni.edu"))));
        mvc.perform(delete(admin + "recommendations/" + recId).cookie(session).header("X-Evervc-Admin", "1")).andExpect(status().isNoContent());
    }

    @Test @Order(26)
    void spanishContentIsTranslatedToEnglish() throws Exception {
        String admin = "/api/v1/admin/portfolio/";
        String api = "/api/v1/admin/translations";
        mvc.perform(get(api)).andExpect(status().isUnauthorized());

        String exp = mvc.perform(post(admin + "experiences").cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON).content("""
                        {"company":"Traducciones SA","role":{"es":"Desarrollador de pruebas","en":"Stale role"},"startDate":"2024-01-01","displayOrder":50}"""))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String id = field(exp, "id");
        String role = "$.experience[?(@.company == 'Traducciones SA')].role";
        // Guardar basta: se traduce solo, y el «en» antiguo del formulario no se usa
        waitForEnglish(role, "[en] Desarrollador de pruebas");
        mvc.perform(get("/api/v1/public/portfolio?locale=es")).andExpect(jsonPath(role).value("Desarrollador de pruebas"));

        // Corrección a mano: se conserva aunque se vuelva a traducir lo pendiente
        String list = mvc.perform(get(api).cookie(session)).andReturn().getResponse().getContentAsString();
        String hash = com.jayway.jsonpath.JsonPath.<java.util.List<String>>read(list, "$.items[?(@.source == 'Desarrollador de pruebas')].id").getFirst();
        mvc.perform(put(api + "/" + hash).cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON).content("{\"text\":\"QA Developer\"}"))
                .andExpect(status().isNoContent());
        mvc.perform(post(api + "/run").cookie(session).header("X-Evervc-Admin", "1")).andExpect(status().isAccepted());
        waitForEnglish(role, "QA Developer");
        mvc.perform(post(api + "/" + hash + "/redo").cookie(session).header("X-Evervc-Admin", "1")).andExpect(status().isAccepted());
        waitForEnglish(role, "[en] Desarrollador de pruebas");
        mvc.perform(post(api + "/no-existe/redo").cookie(session).header("X-Evervc-Admin", "1")).andExpect(status().isNotFound());

        // Si cambia el español, nunca se sirve la traducción anterior
        mvc.perform(put(admin + "experiences/" + id).cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON).content("""
                        {"company":"Traducciones SA","role":{"es":"Otro rol"},"startDate":"2024-01-01","displayOrder":50}"""))
                .andExpect(status().isOk());
        waitForEnglish(role, "[en] Otro rol");

        // Las palabras de otra persona se traducen pero no se reescriben; al retirarla se borra su traducción
        String rec = mvc.perform(post(admin + "recommendations").cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON).content("""
                        {"authorName":"Luz Traducida","relationship":"TEACHER","quote":{"es":"Cita para traducir"},"visible":true,"displayOrder":9}"""))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        waitForEnglish("$.recommendations[?(@.authorName == 'Luz Traducida')].quote", "[en] Cita para traducir");
        mvc.perform(get("/api/v1/public/portfolio?locale=en")).andExpect(jsonPath("$.recommendations[?(@.authorName == 'Luz Traducida')].translated").value(true));
        list = mvc.perform(get(api).cookie(session)).andReturn().getResponse().getContentAsString();
        String quote = com.jayway.jsonpath.JsonPath.<java.util.List<String>>read(list, "$.items[?(@.source == 'Cita para traducir')].id").getFirst();
        mvc.perform(put(api + "/" + quote).cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON).content("{\"text\":\"The best ever\"}"))
                .andExpect(status().isUnprocessableContent()).andExpect(jsonPath("$.errors.text").exists());
        mvc.perform(delete(admin + "recommendations/" + field(rec, "id")).cookie(session).header("X-Evervc-Admin", "1")).andExpect(status().isNoContent());
        mvc.perform(delete(admin + "experiences/" + id).cookie(session).header("X-Evervc-Admin", "1")).andExpect(status().isNoContent());
        for (int i = 0; i < 50 && count(quote) > 0; i++) Thread.sleep(100);
        assertThat(count(quote)).isZero();

        // Artículo completo: el código vuelve intacto
        mvc.perform(post("/api/v1/admin/ai/translate").cookie(session).header("X-Evervc-Admin", "1").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Hola\",\"excerpt\":\"\",\"contentMd\":\"Usa `mvn verify`.\",\"tags\":[\"Seguridad\"]}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.title").value("[en] Hola")).andExpect(jsonPath("$.excerpt").value(""))
                .andExpect(jsonPath("$.contentMd").value("[en] Usa `mvn verify`.")).andExpect(jsonPath("$.tags[0]").value("[en] Seguridad"));
    }

    private long count(String hash) {
        return jdbc.sql("select count(*) from translations where source_hash = ?").param(hash).query(Long.class).single();
    }

    private void waitForEnglish(String path, String expected) throws Exception {
        java.util.List<String> got = java.util.List.of();
        for (int i = 0; i < 100 && !got.equals(java.util.List.of(expected)); i++) {
            if (i > 0) Thread.sleep(100);
            got = com.jayway.jsonpath.JsonPath.read(mvc.perform(get("/api/v1/public/portfolio?locale=en")).andReturn().getResponse().getContentAsString(), path);
        }
        assertThat(got).containsExactly(expected);
    }

    private static String field(String json, String name) {
        Matcher m = Pattern.compile("\"" + name + "\"\\s*:\\s*\"([^\"]+)\"").matcher(json);
        assertThat(m.find()).as("campo %s en %s", name, json).isTrue();
        return m.group(1);
    }

    /** Regresión: con un artículo relacionado, el detalle leía sus etiquetas sin sesión y respondía error (visto como 401). */
    @Test @Order(10)
    void postDetailWithRelatedPostsLoadsTheirTags() throws Exception {
        String a = createAndPublish("Relacionado A", "[\"Laravel\",\"PHP\"]");
        String b = createAndPublish("Relacionado B", "[\"PHP\"]");

        mvc.perform(get("/api/v1/public/posts/relacionado-a?locale=es"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.related.length()").value(1))
                .andExpect(jsonPath("$.related[0].slug").value("relacionado-b"))
                .andExpect(jsonPath("$.related[0].tags[0].name").value("PHP"));

        for (String id : new String[] {a, b}) {
            mvc.perform(delete("/api/v1/admin/posts/" + id).cookie(session).header("X-Evervc-Admin", "1")).andExpect(status().isNoContent());
        }
    }

    private String createAndPublish(String title, String tagsJson) throws Exception {
        String created = mvc.perform(post("/api/v1/admin/posts").cookie(session).header("X-Evervc-Admin", "1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"locale\":\"es\",\"title\":\"" + title + "\",\"contentMd\":\"Texto de prueba.\",\"tags\":" + tagsJson + "}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String id = field(created, "id");
        mvc.perform(post("/api/v1/admin/posts/" + id + "/status").cookie(session).header("X-Evervc-Admin", "1")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"PUBLISHED\"}"))
                .andExpect(status().isOk());
        return id;
    }
}
