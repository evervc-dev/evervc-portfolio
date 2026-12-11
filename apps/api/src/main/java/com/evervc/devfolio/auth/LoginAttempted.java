package com.evervc.devfolio.auth;

import java.time.Instant;

/** Evento público: cada intento de login (éxito o fallo). Lo consume analytics para la auditoría. */
public record LoginAttempted(String email, boolean success, String stage, String reason, String visitorHash, Instant at) {}
