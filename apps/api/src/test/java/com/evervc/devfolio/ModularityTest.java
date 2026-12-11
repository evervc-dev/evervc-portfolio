package com.evervc.devfolio;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;
import org.springframework.modulith.docs.Documenter;

/** Falla si un módulo usa clases internas de otro o si aparecen ciclos. Además genera los diagramas C4 de docs/. */
class ModularityTest {

    static final ApplicationModules MODULES = ApplicationModules.of(DevfolioApplication.class);

    @Test
    void modulesRespectBoundaries() {
        MODULES.verify();
    }

    @Test
    void writeDocumentation() {
        new Documenter(MODULES, Documenter.Options.defaults().withOutputFolder("target/modulith-docs"))
                .writeModulesAsPlantUml()
                .writeIndividualModulesAsPlantUml()
                .writeModuleCanvases();
    }
}
