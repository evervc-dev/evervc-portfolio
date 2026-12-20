package com.evervc.devfolio.translation;

import java.util.List;

/** Motor de traducción español → inglés. */
public interface TextTranslator {

    /**
     * Traduce un lote. Devuelve una lista del mismo tamaño y orden, con {@code null} donde la respuesta no fue válida
     * (faltó un bloque de código, un marcador…). Lanza una excepción si el servicio no responde.
     */
    List<String> toEnglish(List<String> spanish);
}
