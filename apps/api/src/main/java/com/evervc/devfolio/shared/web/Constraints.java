package com.evervc.devfolio.shared.web;

/** Expresiones y mensajes de validación compartidos por los formularios del panel. */
public final class Constraints {
    private Constraints() {}

    /** URL absoluta http(s) sin espacios. Evita javascript:, data:, rutas relativas y texto suelto. */
    public static final String HTTP_URL = "https?://\\S+";
    public static final String HTTP_URL_MSG = "Debe ser una URL completa que empiece por https://";
}
