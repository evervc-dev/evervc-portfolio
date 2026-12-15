import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ListInput, parseList } from "./resource-manager";

describe("parseList", () => {
  it("separa por comas, recorta y descarta vacíos", () => {
    expect(parseList("Java, Spring Boot,, Docker ,")).toEqual(["Java", "Spring Boot", "Docker"]);
  });
});

// Regresión: el campo re-armaba el texto en cada tecla y la coma recién escrita desaparecía.
describe("ListInput", () => {
  it("conserva la coma mientras se escribe y entrega la lista", () => {
    let saved: string[] = [];
    render(<ListInput label="Tecnologías" value={[]} onChange={(l) => (saved = l)} />);
    const input = screen.getByLabelText("Tecnologías") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "C#," } });
    expect(input.value).toBe("C#,");
    fireEvent.change(input, { target: { value: "C#, JS" } });
    expect(saved).toEqual(["C#", "JS"]);
  });
});
