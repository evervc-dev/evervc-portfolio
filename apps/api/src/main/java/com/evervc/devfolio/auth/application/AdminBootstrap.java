package com.evervc.devfolio.auth.application;

import com.evervc.devfolio.auth.domain.AdminUser;
import com.evervc.devfolio.auth.domain.AdminUserRepository;
import com.evervc.devfolio.shared.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Crea el administrador inicial desde APP_ADMIN_EMAIL / APP_ADMIN_PASSWORD si aún no existe ninguno. */
@Component
class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);
    private final AdminUserRepository users;
    private final PasswordEncoder encoder;
    private final AppProperties props;

    AdminBootstrap(AdminUserRepository users, PasswordEncoder encoder, AppProperties props) {
        this.users = users;
        this.encoder = encoder;
        this.props = props;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        String email = props.security().adminEmail();
        String password = props.security().adminPassword();
        if (users.count() > 0) {
            log.info("Ya existe un administrador: APP_ADMIN_EMAIL/APP_ADMIN_PASSWORD se ignoran (ver runbook para restablecerlo)");
            return;
        }
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            log.warn("No hay administrador: define APP_ADMIN_EMAIL y APP_ADMIN_PASSWORD y reinicia para crearlo");
            return;
        }
        if (password.length() < 12) {
            log.warn("APP_ADMIN_PASSWORD debe tener al menos 12 caracteres; no se creó el administrador");
            return;
        }
        users.save(new AdminUser(email, encoder.encode(password)));
        log.info("Administrador inicial creado. El 2FA se configura en el primer login.");
    }
}
