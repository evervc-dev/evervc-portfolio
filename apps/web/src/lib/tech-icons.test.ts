import { describe, expect, it } from "vitest";
import { isTooDark, slugify, techIcon } from "./tech-icons";

describe("techIcon", () => {
  it("deduce el slug como simple-icons", () => {
    expect(slugify("Next.js")).toBe("nextdotjs");
    expect(slugify("Spring Boot")).toBe("springboot");
    expect(slugify("C++")).toBe("cplusplus");
  });
  it("usa alias para nombres que no coinciden", () => {
    expect(techIcon("Java")?.title).toBe("OpenJDK");
    expect(techIcon("MinIO / S3")?.title).toBe("MinIO");
  });
  it("prioriza el slug guardado en el panel y devuelve null si no hay ícono", () => {
    expect(techIcon("Mi framework", "docker")?.title).toBe("Docker");
    expect(techIcon("REST APIs")).toBeNull();
  });
  it("detecta colores de marca casi negros", () => {
    expect(isTooDark("000000")).toBe(true);
    expect(isTooDark("6DB33F")).toBe(false);
  });
});
