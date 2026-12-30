import { createRequire } from "node:module";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

// signature_pad llega por react-signature-canvas: se resuelve desde ahí, la
// misma copia (con patches/signature_pad@2.3.2.patch) que usa la app.
const require = createRequire(import.meta.url);
const SignaturePad = createRequire(require.resolve("react-signature-canvas"))("signature_pad");

type Listener = (event: unknown) => void;

const createPad = () => {
  const listeners = new Map<string, Listener>();
  const context = new Proxy({}, { get: () => () => undefined, set: () => true });
  const canvas = {
    width: 300,
    height: 120,
    style: {},
    getContext: () => context,
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
    addEventListener: (type: string, listener: Listener) => listeners.set(type, listener),
  };
  const pad = new SignaturePad(canvas, { throttle: 0 });
  const touch = (type: string, x: number, cancelable: boolean) => {
    const point = { clientX: x, clientY: 40 };
    const preventDefault = vi.fn();
    listeners.get(type)!({
      target: canvas,
      cancelable,
      preventDefault,
      targetTouches: type === "touchend" ? [] : [point],
      changedTouches: [point],
    });
    return preventDefault;
  };
  return { pad, touch };
};

describe("Firma: parche de signature_pad", () => {
  beforeEach(() => {
    vi.stubGlobal("document", { addEventListener: () => undefined });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // RUM (/epp): Chrome reportaba IgnoredEventCancel al firmar.
  test("no intenta cancelar un toque que el navegador ya no deja cancelar", () => {
    const { pad, touch } = createPad();
    touch("touchstart", 20, true);
    expect(touch("touchmove", 60, false)).not.toHaveBeenCalled();
    expect(touch("touchend", 60, false)).not.toHaveBeenCalled();
    // El trazo se conserva de todos modos.
    expect(pad.isEmpty()).toBe(false);
    expect(pad.toData()[0].length).toBeGreaterThan(1);
  });

  test("si se puede cancelar, sigue evitando el desplazamiento", () => {
    const { touch } = createPad();
    touch("touchstart", 20, true);
    expect(touch("touchmove", 60, true)).toHaveBeenCalledOnce();
    expect(touch("touchend", 60, true)).toHaveBeenCalledOnce();
  });
});
