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

/** Texto bilingüe ({es, en}) en el que ningún idioma supera {@code max} caracteres. Vacío o null es válido. */
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT, ElementType.TYPE_USE})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = LocalizedSize.Validator.class)
public @interface LocalizedSize {
    int max();
    String message() default "Máximo {max} caracteres";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<LocalizedSize, Map<String, String>> {
        private int max;
        @Override public void initialize(LocalizedSize a) { this.max = a.max(); }
        @Override
        public boolean isValid(Map<String, String> value, ConstraintValidatorContext ctx) {
            return value == null || value.values().stream().allMatch(v -> v == null || v.strip().length() <= max);
        }
    }
}
