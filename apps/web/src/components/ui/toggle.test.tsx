import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Toggle } from "./toggle";

describe("Toggle", () => {
  it("expone el estado como switch accesible y ancla el círculo a la izquierda del riel", () => {
    render(<Toggle label="Destacado" checked onChange={() => {}} />);
    const sw = screen.getByRole("switch", { name: "Destacado" });
    expect(sw).toHaveAttribute("aria-checked", "true");
    const knob = sw.querySelector("span")!;
    // Sin left-0 el botón centra el círculo y al activarse se sale del riel (bug reportado en el panel)
    expect(knob.className).toContain("left-0");
    expect(knob.className).toContain("translate-x-[22px]");
  });
});
