import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Menu } from "./menu";

function open(triggerTop: number) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: triggerTop, bottom: triggerTop + 36 } as DOMRect);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(90);
  Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
  render(<Menu label="Acciones" items={[{ label: "Editar", onSelect: () => {} }, { label: "Eliminar", danger: true, onSelect: () => {} }]}
    trigger={(p) => <button type="button" {...p}>⋮</button>} />);
  fireEvent.click(screen.getByRole("button", { name: "⋮" }));
  return screen.getByRole("menu");
}

describe("Menu", () => {
  afterEach(() => vi.restoreAllMocks());

  it("se abre hacia abajo cuando hay espacio", () => {
    expect(open(100).dataset.placement).toBe("bottom");
  });

  it("se abre hacia arriba en la última fila (no cabe abajo)", () => {
    const menu = open(740);
    expect(menu.dataset.placement).toBe("top");
    expect(menu.className).toContain("bottom-[calc(100%+6px)]");
  });
});
