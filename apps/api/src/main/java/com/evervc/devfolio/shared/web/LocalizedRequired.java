package com.evervc.devfolio.shared.web;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.util.Map;

/** Texto bilingüe ({es, en}) cuyo valor en español es obligatorio: es el idioma que siempre se publica. */
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = LocalizedRequired.Validator.class)
public @interface LocalizedRequired {
    String message() default "Es obligatorio (en español)";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<LocalizedRequired, Map<String, String>> {
        @Override
        public boolean isValid(Map<String, String> value, ConstraintValidatorContext ctx) {
            String es = value == null ? null : value.get("es");
            return es != null && !es.isBlank();
        }
    }
}
