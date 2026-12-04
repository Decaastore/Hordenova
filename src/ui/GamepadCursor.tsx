import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/i18n/LanguageContext";
import { BTN, DPAD_NUDGE, buttonEdges, clampToView, deadzone, pickGamepad, readButtons, stickDelta } from "@/input/gamepad";
import { getZoom, panBy, zoomAt } from "@/rendering/viewCamera";

/**
 * CONTROLE — plays the game and the whole site with a gamepad.
 *
 * The left stick moves a cursor and the buttons stand in for the mouse and
 * the keyboard, so everything that works with a mouse works with a pad
 * without each screen having to know about it:
 *   A        click (towers, slots, buttons, cards…)
 *   B        back / close (Esc)
 *   Y        hold the specials (E)
 *   D-pad    fine aim, one step at a time
 *   R stick  scroll the page, or move the map when zoomed in
 *   LT / RT  zoom the map out / in
 *
 * It only runs while a pad is connected (no polling otherwise), and the
 * cursor hides as soon as the real mouse moves.
 */

const DPAD_REPEAT_DELAY_MS = 320;
const DPAD_REPEAT_MS = 60;
const SCROLL_SPEED = 1400; // px/s at full right stick
const ZOOM_PER_SEC = 3.2; // trigger fully held

function dispatchMouse(el: Element, type: string, x: number, y: number, extra: MouseEventInit = {}) {
  const init: MouseEventInit = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, view: window, button: 0, ...extra };
  if (type.startsWith("pointer") && typeof PointerEvent !== "undefined") {
    el.dispatchEvent(new PointerEvent(type, { ...init, pointerId: 77, pointerType: "mouse", isPrimary: true }));
  } else el.dispatchEvent(new MouseEvent(type, init));
}

function pressKey(key: string, code: string, type: "keydown" | "keyup" = "keydown") {
  const target = (document.activeElement as HTMLElement | null) ?? document.body;
  target.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true, cancelable: true }));
}

/**
 * B = back: closes the window on top. Most of the game's windows close with a
 * "Fechar"/"Close" button (or ×) rather than Esc, so B clicks the topmost one
 * that is actually visible and not covered; when there is none, it sends Esc.
 */
function goBack() {
  const candidates = Array.from(document.querySelectorAll<HTMLElement>("button, [role=button]")).filter((b) => {
    const label = (b.getAttribute("aria-label") ?? "").trim();
    const text = (b.textContent ?? "").trim();
    if (!/^(fechar|close|voltar|back|cerrar)\b/i.test(label) && !["×", "✕", "✖", "x"].includes(text)) return false;
    const r = b.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > window.innerHeight) return false;
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!hit && (hit === b || b.contains(hit));
  });
  const top = candidates[candidates.length - 1];
  if (top) top.click();
  else pressKey("Escape", "Escape");
}

function scrollableAncestor(el: Element | null): HTMLElement | null {
  for (let n = el as HTMLElement | null; n && n !== document.body; n = n.parentElement) {
    const s = getComputedStyle(n);
    if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 2) return n;
  }
  return (document.scrollingElement as HTMLElement | null) ?? null;
}

function mapCanvasAt(el: Element | null): HTMLCanvasElement | null {
  const c = el?.closest?.("canvas");
  if (c instanceof HTMLCanvasElement && c.dataset.tutorial === "map") return c;
  return null;
}

export function GamepadCursor() {
  const { t } = useLanguage();
  const [connected, setConnected] = useState(false);
  const [hint, setHint] = useState(false);
  const cursorRef = useRef<HTMLDivElement>(null);
  const pressedRef = useRef(false);

  useEffect(() => {
    if (typeof navigator === "undefined" || typeof navigator.getGamepads !== "function") return;
    const onConnect = () => {
      setConnected(true);
      setHint(true);
    };
    const onDisconnect = () => setConnected(!!pickGamepad(navigator.getGamepads()));
    window.addEventListener("gamepadconnected", onConnect);
    window.addEventListener("gamepaddisconnected", onDisconnect);
    if (pickGamepad(navigator.getGamepads())) setConnected(true);
    return () => {
      window.removeEventListener("gamepadconnected", onConnect);
      window.removeEventListener("gamepaddisconnected", onDisconnect);
    };
  }, []);

  useEffect(() => {
    if (!hint) return;
    const id = window.setTimeout(() => setHint(false), 7000);
    return () => window.clearTimeout(id);
  }, [hint]);

  useEffect(() => {
    if (!connected) return;
    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    let visible = false;
    let prev: boolean[] = [];
    let hoverEl: Element | null = null;
    let pressEl: Element | null = null;
    let last = 0;
    let raf = 0;
    const dpadHeld: Record<number, number> = {};

    const show = (on: boolean) => {
      visible = on;
      const c = cursorRef.current;
      if (c) c.style.opacity = on ? "1" : "0";
    };
    const place = () => {
      const c = cursorRef.current;
      if (c) c.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
    };
    const underCursor = () => document.elementFromPoint(pos.x, pos.y);

    const hover = () => {
      const el = underCursor();
      if (el !== hoverEl) {
        if (hoverEl) {
          dispatchMouse(hoverEl, "pointerout", pos.x, pos.y, { relatedTarget: el });
          dispatchMouse(hoverEl, "mouseout", pos.x, pos.y, { relatedTarget: el });
        }
        if (el) {
          dispatchMouse(el, "pointerover", pos.x, pos.y, { relatedTarget: hoverEl });
          dispatchMouse(el, "mouseover", pos.x, pos.y, { relatedTarget: hoverEl });
        }
        hoverEl = el;
      }
      if (el) {
        dispatchMouse(el, "pointermove", pos.x, pos.y, { buttons: pressedRef.current ? 1 : 0 });
        dispatchMouse(el, "mousemove", pos.x, pos.y, { buttons: pressedRef.current ? 1 : 0 });
      }
    };

    const move = (dx: number, dy: number) => {
      if (!dx && !dy) return;
      const p = clampToView(pos.x + dx, pos.y + dy, window.innerWidth, window.innerHeight);
      pos.x = p.x;
      pos.y = p.y;
      if (!visible) show(true);
      place();
      hover();
    };

    const buzz = () => {
      const pad = pickGamepad(navigator.getGamepads());
      const act = (pad as (Gamepad & { vibrationActuator?: { playEffect?: (k: string, p: object) => Promise<unknown> } }) | null)?.vibrationActuator;
      act?.playEffect?.("dual-rumble", { duration: 28, strongMagnitude: 0.15, weakMagnitude: 0.35 }).catch(() => {});
    };

    const press = () => {
      if (!visible) {
        show(true);
        place();
        hover();
      }
      const el = underCursor();
      if (!el) return;
      pressEl = el;
      pressedRef.current = true;
      dispatchMouse(el, "pointerdown", pos.x, pos.y, { buttons: 1 });
      dispatchMouse(el, "mousedown", pos.x, pos.y, { buttons: 1 });
      const focusable = (el as HTMLElement).closest?.("input, textarea, select, button, a, [tabindex]") as HTMLElement | null;
      focusable?.focus?.({ preventScroll: true });
      cursorRef.current?.classList.add("gp-down");
    };
    const release = () => {
      const el = underCursor() ?? pressEl;
      pressedRef.current = false;
      cursorRef.current?.classList.remove("gp-down");
      if (!el) return;
      dispatchMouse(el, "pointerup", pos.x, pos.y);
      dispatchMouse(el, "mouseup", pos.x, pos.y);
      if (pressEl && (el === pressEl || pressEl.contains(el) || el.contains(pressEl))) {
        dispatchMouse(el, "click", pos.x, pos.y, { detail: 1 });
        buzz();
      }
      pressEl = null;
    };

    const onRealMouse = (e: MouseEvent) => {
      // our own synthetic events carry the cursor's position exactly; a real mouse elsewhere hides the cursor
      if (e.isTrusted && visible) show(false);
    };
    window.addEventListener("mousemove", onRealMouse, { passive: true });

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const pad = pickGamepad(navigator.getGamepads());
      if (!pad) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;

      // left stick: the cursor
      const m = stickDelta(pad.axes[0] ?? 0, pad.axes[1] ?? 0, dt);
      move(m.dx, m.dy);

      const btn = readButtons(pad);
      const { down, up } = buttonEdges(prev, btn);
      prev = btn;

      // D-pad: one nudge per tap, repeating while held
      for (const [b, ddx, ddy] of [
        [BTN.UP, 0, -1],
        [BTN.DOWN, 0, 1],
        [BTN.LEFT, -1, 0],
        [BTN.RIGHT, 1, 0],
      ] as const) {
        if (!btn[b]) {
          delete dpadHeld[b];
          continue;
        }
        const since = dpadHeld[b];
        if (since === undefined) {
          dpadHeld[b] = now;
          move(ddx * DPAD_NUDGE, ddy * DPAD_NUDGE);
        } else if (now - since > DPAD_REPEAT_DELAY_MS) {
          dpadHeld[b] = now - DPAD_REPEAT_DELAY_MS + DPAD_REPEAT_MS;
          move(ddx * DPAD_NUDGE, ddy * DPAD_NUDGE);
        }
      }

      if (down.includes(BTN.A)) press();
      if (up.includes(BTN.A)) release();
      if (down.includes(BTN.B)) goBack();
      if (down.includes(BTN.Y)) pressKey("e", "KeyE");
      if (down.includes(BTN.X)) pressKey("t", "KeyT");

      // right stick: scroll, or move the map when zoomed in
      const rx = deadzone(pad.axes[2] ?? 0);
      const ry = deadzone(pad.axes[3] ?? 0);
      if (rx || ry) {
        const el = underCursor();
        const canvas = mapCanvasAt(el);
        const sx = rx * Math.abs(rx) * SCROLL_SPEED * dt;
        const sy = ry * Math.abs(ry) * SCROLL_SPEED * dt;
        if (canvas && getZoom() > 1) {
          const r = canvas.getBoundingClientRect();
          panBy(-sx, -sy, r.width, r.height);
        } else scrollableAncestor(el)?.scrollBy({ left: sx, top: sy });
      }

      // triggers: zoom the map around the cursor
      const lt = pad.buttons[BTN.LT]?.value ?? 0;
      const rt = pad.buttons[BTN.RT]?.value ?? 0;
      const z = rt - lt;
      if (Math.abs(z) > 0.15) {
        const canvas = (mapCanvasAt(underCursor()) ?? document.querySelector('canvas[data-tutorial="map"]')) as HTMLCanvasElement | null;
        if (canvas) {
          const r = canvas.getBoundingClientRect();
          const inside = pos.x >= r.left && pos.x <= r.right && pos.y >= r.top && pos.y <= r.bottom;
          const cx = inside ? pos.x - r.left : r.width / 2;
          const cy = inside ? pos.y - r.top : r.height / 2;
          zoomAt(cx, cy, Math.pow(ZOOM_PER_SEC, z * dt), r.width, r.height);
        }
      }
    };
    raf = requestAnimationFrame(tick);
    place();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onRealMouse);
      pressedRef.current = false;
    };
  }, [connected]);

  if (!connected) return null;
  return (
    <>
      <style>{GAMEPAD_CSS}</style>
      <div ref={cursorRef} className="gp-cursor" aria-hidden="true" data-testid="gamepad-cursor">
        <span className="gp-ring" />
        <span className="gp-dot" />
      </div>
      {hint && (
        <div className="gp-hint" role="status" data-testid="gamepad-hint">
          <strong>{t("gamepad.connected")}</strong>
          <span>{t("gamepad.help")}</span>
        </div>
      )}
    </>
  );
}

const GAMEPAD_CSS = `
.gp-cursor { position: fixed; left: 0; top: 0; z-index: 2147483000; pointer-events: none; opacity: 0; transition: opacity 160ms; will-change: transform; }
.gp-ring { position: absolute; left: -15px; top: -15px; width: 30px; height: 30px; border-radius: 50%;
  border: 2px solid #f7dc9c; box-shadow: 0 0 10px rgba(247,220,156,0.75), inset 0 0 6px rgba(232,176,75,0.5); background: rgba(232,176,75,0.08);
  transition: transform 90ms ease-out; }
.gp-dot { position: absolute; left: -3px; top: -3px; width: 6px; height: 6px; border-radius: 50%; background: #fff4d6; box-shadow: 0 0 6px #f7dc9c; }
.gp-cursor.gp-down .gp-ring { transform: scale(0.72); }
.gp-hint { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 2147482999; max-width: min(92vw, 640px);
  display: grid; gap: 4px; padding: 12px 16px; border-radius: 12px; pointer-events: none;
  background: rgba(20,14,8,0.94); border: 1px solid rgba(232,176,75,0.55); color: #e9dcc4; font-size: 13.5px; line-height: 1.5; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
.gp-hint strong { color: #f7dc9c; font-size: 14.5px; }
@media (prefers-reduced-motion: reduce) { .gp-cursor, .gp-ring { transition: none; } }
`;
