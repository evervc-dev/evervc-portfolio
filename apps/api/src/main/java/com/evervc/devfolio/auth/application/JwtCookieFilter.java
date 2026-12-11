package com.evervc.devfolio.auth.application;

import com.evervc.devfolio.shared.AppProperties;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Lee la cookie de sesión, valida el JWT y exige la cabecera anti-CSRF en mutaciones admin. */
@Component
public class JwtCookieFilter extends OncePerRequestFilter {

    private static final Set<String> SAFE = Set.of("GET", "HEAD", "OPTIONS");
    private final JwtService jwt;
    private final String cookieName;

    public JwtCookieFilter(JwtService jwt, AppProperties props) {
        this.jwt = jwt;
        this.cookieName = props.security().cookieName();
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        boolean adminMutation = req.getRequestURI().startsWith("/api/v1/admin/") && !SAFE.contains(req.getMethod());
        if (adminMutation && req.getHeader(SecurityConfig.ADMIN_HEADER) == null) {
            res.sendError(HttpServletResponse.SC_FORBIDDEN, "Falta cabecera " + SecurityConfig.ADMIN_HEADER);
            return;
        }
        Cookie[] cookies = req.getCookies();
        if (cookies != null) {
            Arrays.stream(cookies)
                    .filter(c -> cookieName.equals(c.getName()))
                    .findFirst()
                    .flatMap(c -> jwt.parse(c.getValue(), JwtService.PURPOSE_SESSION))
                    .ifPresent(claims -> SecurityContextHolder.getContext().setAuthentication(
                            UsernamePasswordAuthenticationToken.authenticated(
                                    claims.get("email", String.class), null,
                                    List.of(new SimpleGrantedAuthority("ROLE_ADMIN")))));
        }
        chain.doFilter(req, res);
    }
}
