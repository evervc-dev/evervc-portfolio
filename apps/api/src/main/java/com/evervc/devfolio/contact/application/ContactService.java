package com.evervc.devfolio.contact.application;

import com.evervc.devfolio.contact.domain.ContactMessage;
import com.evervc.devfolio.contact.domain.ContactMessageRepository;
import com.evervc.devfolio.shared.web.NotFoundException;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Clock;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ContactService {

    private static final Logger log = LoggerFactory.getLogger(ContactService.class);
    /** Minimización de datos: los mensajes se borran solos al cumplir un año. */
    public static final Duration RETENTION = Duration.ofDays(365);

    private final ContactMessageRepository repo;
    private final Clock clock;

    public ContactService(ContactMessageRepository repo, Clock clock) {
        this.repo = repo;
        this.clock = clock;
    }

    public record ContactCommand(
            @NotBlank(message = "Escribe tu nombre") @Size(max = 120, message = "Máximo 120 caracteres") String name,
            @NotBlank(message = "Escribe tu correo") @Email(message = "Escribe un correo válido") @Size(max = 254, message = "Máximo 254 caracteres") String email,
            ContactMessage.Reason reason,
            @NotBlank(message = "Escribe tu mensaje") @Size(min = 10, max = 4000, message = "Entre 10 y 4000 caracteres") String message,
            String locale,
            /** Trampa para bots: un campo oculto que una persona nunca rellena. */
            String website) {}

    /** Devuelve false si parece un bot (el campo trampa viene relleno): no se guarda, pero se responde igual. */
    public boolean submit(ContactCommand c) {
        if (c.website() != null && !c.website().isBlank()) return false;
        String loc = "en".equals(c.locale()) ? "en" : "es";
        repo.save(new ContactMessage(c.name().strip(), c.email().strip().toLowerCase(), c.reason(), c.message().strip(), loc, clock.instant()));
        return true;
    }

    @Transactional(readOnly = true) public List<ContactMessage> list() { return repo.findAllByOrderByCreatedAtDesc(); }
    @Transactional(readOnly = true) public long unread() { return repo.countByReadAtIsNull(); }

    public ContactMessage setRead(UUID id, boolean read) {
        ContactMessage m = repo.findById(id).orElseThrow(() -> new NotFoundException("Mensaje no encontrado"));
        if (read) m.markRead(clock.instant()); else m.markUnread();
        return m;
    }

    public void delete(UUID id) { repo.deleteById(id); }

    @Scheduled(cron = "0 40 3 * * *", zone = "UTC")
    public void purge() {
        int n = repo.deleteOlderThan(clock.instant().minus(RETENTION));
        if (n > 0) log.info("Borrados {} mensajes de contacto de hace más de un año", n);
    }
}
