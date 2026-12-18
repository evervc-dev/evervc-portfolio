package com.evervc.devfolio.shared.web;

/** El recurso existió pero ya no se puede usar (p. ej. un enlace caducado o ya usado): 410. */
public class GoneException extends RuntimeException {
    public GoneException(String message) { super(message); }
}
