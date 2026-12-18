package com.evervc.devfolio.portfolio;

/** Datos públicos del dueño del portafolio para otros módulos (p. ej. el asistente IA), sin exponer el dominio. */
public interface PortfolioOwner {

    Owner owner();

    /** Valores en español (idioma base). {@code role} puede estar vacío. */
    record Owner(String name, String role, String headline, String contactEmail, boolean availableForWork) {}
}
