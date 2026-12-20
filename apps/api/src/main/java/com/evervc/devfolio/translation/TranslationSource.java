package com.evervc.devfolio.translation;

import java.util.List;

/** Un módulo con textos en español que se muestran en la web. */
public interface TranslationSource {

    /** TODOS sus textos, también los no publicados: una traducción sin texto de origen se borra. */
    List<Segment> segments();

    /**
     * @param group  a qué pertenece ("Proyecto · Ruta SV")
     * @param label  qué es ("Resumen")
     * @param live   visible en la web: solo estos se envían a traducir
     * @param locked palabras de otra persona: el dueño no puede reescribir su traducción
     */
    record Segment(String group, String label, String text, boolean live, boolean locked) {}
}
