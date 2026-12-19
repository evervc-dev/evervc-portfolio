package com.evervc.devfolio.shared.web;

import java.net.URI;
import java.util.Map;
import java.util.stream.Stream;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import tools.jackson.databind.DatabindException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Traduce excepciones a RFC 9457 (ProblemDetail). Nunca filtra stacktraces al cliente. */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(NotFoundException.class)
    ProblemDetail notFound(NotFoundException ex) {
        return problem(HttpStatus.NOT_FOUND, "not-found", ex.getMessage());
    }

    @ExceptionHandler(GoneException.class)
    ProblemDetail gone(GoneException ex) {
        return problem(HttpStatus.GONE, "gone", ex.getMessage());
    }

    @ExceptionHandler(ConflictException.class)
    ProblemDetail conflict(ConflictException ex) {
        return problem(HttpStatus.CONFLICT, "conflict", ex.getMessage());
    }

    @ExceptionHandler(BadRequestException.class)
    ProblemDetail badRequest(BadRequestException ex) {
        return problem(HttpStatus.BAD_REQUEST, "bad-request", ex.getMessage());
    }

    @ExceptionHandler(TooManyRequestsException.class)
    ProblemDetail tooMany(TooManyRequestsException ex) {
        return problem(HttpStatus.TOO_MANY_REQUESTS, "rate-limited", ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail validation(MethodArgumentNotValidException ex) {
        Map<String, String> errors = ex.getBindingResult().getFieldErrors().stream()
                .collect(Collectors.toMap(f -> f.getField(), f -> String.valueOf(f.getDefaultMessage()), (a, b) -> a));
        return invalid(errors);
    }

    @ExceptionHandler(FieldErrorsException.class)
    ProblemDetail fieldErrors(FieldErrorsException ex) {
        return invalid(ex.errors());
    }

    /**
     * JSON que no encaja con el tipo esperado: fecha mal escrita, texto en un número, null en un número… Spring lo
     * respondía como un "Bad Request" sin más; aquí se dice qué campo falló (Jackson guarda la ruta del error).
     */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    ProblemDetail unreadable(HttpMessageNotReadableException ex) {
        String field = ex.getCause() instanceof DatabindException de
                ? de.getPath().stream().map(r -> r.getPropertyName()).filter(n -> n != null).reduce((a, b) -> b).orElse(null)
                : null;
        if (field == null) return problem(HttpStatus.BAD_REQUEST, "bad-request", "El cuerpo de la solicitud no es un JSON válido");
        ProblemDetail pd = problem(HttpStatus.BAD_REQUEST, "bad-request", "El campo «" + field + "» tiene un formato inválido");
        pd.setProperty("errors", Map.of(field, "Formato inválido"));
        return pd;
    }

    /** Restricción de la base de datos (valor duplicado, referencia inexistente…) que la validación no detectó antes. */
    @ExceptionHandler(DataIntegrityViolationException.class)
    ProblemDetail integrity(DataIntegrityViolationException ex) {
        log.warn("Restricción de datos violada: {}", ex.getMostSpecificCause().getMessage());
        String msg = Stream.of("duplicate", "unique", "duplicad").anyMatch(String.valueOf(ex.getMostSpecificCause().getMessage()).toLowerCase()::contains)
                ? "Ya existe un registro con ese valor"
                : "Los datos no cumplen las reglas de la base de datos (falta un dato obligatorio o una referencia no existe)";
        return problem(HttpStatus.CONFLICT, "conflict", msg);
    }

    @ExceptionHandler(IllegalStateException.class)
    ProblemDetail illegalState(IllegalStateException ex) {
        log.error("Estado inválido", ex);
        return problem(HttpStatus.INTERNAL_SERVER_ERROR, "internal", "Error interno");
    }

    private static ProblemDetail invalid(Map<String, String> errors) {
        ProblemDetail pd = problem(HttpStatus.UNPROCESSABLE_CONTENT, "validation",
                errors.size() == 1 ? "Revisa el campo marcado" : "Revisa los " + errors.size() + " campos marcados");
        pd.setProperty("errors", errors);
        return pd;
    }

    private static ProblemDetail problem(HttpStatus status, String type, String detail) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(status, detail);
        pd.setType(URI.create("https://evervc.dev/problems/" + type));
        return pd;
    }
}
