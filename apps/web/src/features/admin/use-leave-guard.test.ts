import { afterEach, describe, expect, it } from "vitest";
import { leavingTo } from "./use-leave-guard";

const click = (html: string, init: MouseEventInit = {}) => {
  document.body.innerHTML = html;
  let got: string | null = null;
  document.addEventListener("click", (e) => { got = leavingTo(e, window.location); e.preventDefault(); }, { once: true, capture: true });
  document.querySelector("a *, a, button")!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));
  return got;
};

describe("leavingTo", () => {
  afterEach(() => { document.body.innerHTML = ""; });
  it("detecta los enlaces internos, también al pulsar su icono", () => {
    expect(click('<a href="/admin/posts?x=1#y"><svg></svg></a>')).toBe("/admin/posts?x=1#y");
  });
  it("deja pasar lo que no abandona la página", () => {
    expect(click('<a href="/admin/posts" target="_blank">x</a>')).toBeNull();
    expect(click('<a href="/cv.pdf" download>x</a>')).toBeNull();
    expect(click('<a href="https://example.com/">x</a>')).toBeNull();
    expect(click(`<a href="${window.location.pathname}#seccion">x</a>`)).toBeNull();
    expect(click('<a href="/admin/posts">x</a>', { ctrlKey: true })).toBeNull();
    expect(click("<button>x</button>")).toBeNull();
  });
});
