package com.evervc.devfolio.translation;

/** Lectura de traducciones para las vistas públicas. */
public interface Translations {

    /** Carga las traducciones una vez: pide un lector por petición y úsalo para todos los textos. */
    Reader reader(String locale);

    /** Devuelve el texto traducido o, si todavía no hay traducción, el original en español. */
    @FunctionalInterface
    interface Reader {
        String text(String spanish);
    }
}
