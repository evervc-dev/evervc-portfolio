import { parseSseChunk } from "./sse";

describe("parseSseChunk", () => {
  it("separa eventos y conserva el resto incompleto", () => {
    const { events, rest } = parseSseChunk('event:sources\ndata:[{"slug":"a"}]\n\nevent:token\ndata:Hola \n\nevent:tok');
    expect(events).toEqual([
      { event: "sources", data: '[{"slug":"a"}]' },
      { event: "token", data: "Hola " },
    ]);
    expect(rest).toBe("event:tok");
  });

  it("une líneas data múltiples y normaliza CRLF", () => {
    const { events } = parseSseChunk("event:token\r\ndata:línea 1\r\ndata:línea 2\r\n\r\n");
    expect(events[0]).toEqual({ event: "token", data: "línea 1\nlínea 2" });
  });
});
