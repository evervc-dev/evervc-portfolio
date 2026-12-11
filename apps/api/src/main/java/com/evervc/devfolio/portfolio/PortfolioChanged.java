package com.evervc.devfolio.portfolio;

/** Cambió algo visible del portafolio (perfil, stack, experiencia...). Sirve para revalidar la caché ISR. */
public record PortfolioChanged(String path) {}
