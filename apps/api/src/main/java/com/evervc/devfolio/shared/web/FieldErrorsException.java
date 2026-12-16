package com.evervc.devfolio.shared.web;

import java.util.Map;

/** Error de validación que no cabe en una anotación (p. ej. comparar dos campos): responde 422 con errores por campo. */
public class FieldErrorsException extends RuntimeException {
    private final Map<String, String> errors;

    public FieldErrorsException(Map<String, String> errors) {
        super("La solicitud tiene campos inválidos");
        this.errors = Map.copyOf(errors);
    }

    public static FieldErrorsException of(String field, String message) {
        return new FieldErrorsException(Map.of(field, message));
    }

    public Map<String, String> errors() { return errors; }
}
