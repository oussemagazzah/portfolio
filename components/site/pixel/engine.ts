import { clearFrame, composite, createFrame, createFx, type Frame, type Fx, type FxModule, type FxOptions } from "pixelfx";

/** Every effect the page can throw. Each is its own chunk, fetched the first time it is used. */
const EFFECTS = {
  slash: () => import("pixelfx/fx/melee/sword-slash"),
  zap: () => import("pixelfx/fx/lightning/zap-hit"),
  snowflake: () => import("pixelfx/fx/ice/snowflake-burst"),
  mana: () => import("pixelfx/fx/arcane/mana-burst"),
  splash: () => import("pixelfx/fx/water/splash"),
  bloom: () => import("pixelfx/fx/nature/healing-bloom"),
  emp: () => import("pixelfx/fx/scifi/emp-blast"),
  heal: () => import("pixelfx/fx/holy/heal"),
  feathers: () => import("pixelfx/fx/holy/feather-burst"),
  crit: () => import("pixelfx/fx/impacts/crit-hit"),
  poof: () => import("pixelfx/fx/spawn/poof"),
  collect: () => import("pixelfx/fx/pickups/collect-burst"),
  confetti: () => import("pixelfx/fx/ui/confetti"),
  quest: () => import("pixelfx/fx/ui/quest-complete"),
  firework: () => import("pixelfx/fx/explosions/firework-burst"),
} satisfies Record<string, () => Promise<FxModule>>;

export type EffectName = keyof typeof EFFECTS;

// ---- on / off, remembered between visits; off by default for people who ask for less motion
const KEY = "pixelfx";
const listeners = new Set<() => void>();
let enabled: boolean | null = null;

export function fxEnabled() {
  if (enabled === null) {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(KEY);
    } catch {}
    enabled = saved ? saved === "on" : !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  return enabled;
}

export function setFxEnabled(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {}
  if (!on) clearBursts();
  listeners.forEach((fn) => fn());
}

export function onFxChange(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

/** Glow is additive, so it washes out on white: turn it down on the light theme. */
export const glow = () => (document.documentElement.getAttribute("data-theme") === "light" ? 0.55 : 1);

// ---- bursts: one-shot effects, each on its own small canvas
type Burst = { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; img: ImageData; frame: Frame; fx: Fx };
const MAX_BURSTS = 10;
const bursts = new Set<Burst>();
let raf = 0;
let last = 0;

function layer(fixed: boolean) {
  const id = fixed ? "pixelfx-fixed" : "pixelfx-page";
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement("div");
    el.id = id;
    el.className = "pixelfx-layer";
    el.setAttribute("aria-hidden", "true");
    document.body.appendChild(el);
  }
  return el;
}

function tick(now: number) {
  if (now - last < 14) {
    raf = requestAnimationFrame(tick); // 60 fps is plenty, whatever the screen can do
    return;
  }
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  const k = glow();
  for (const b of bursts) {
    b.fx.update(dt);
    if (b.fx.done()) {
      b.canvas.remove();
      bursts.delete(b);
      continue;
    }
    b.fx.draw(clearFrame(b.frame));
    composite(b.frame, b.img.data, null, k);
    b.ctx.putImageData(b.img, 0, 0);
  }
  raf = bursts.size ? requestAnimationFrame(tick) : 0;
}

export function clearBursts() {
  cancelAnimationFrame(raf);
  raf = 0;
  bursts.forEach((b) => b.canvas.remove());
  bursts.clear();
}

/**
 * Plays an effect centred on a viewport point (what getBoundingClientRect gives you). It scrolls with the
 * page unless `fixed`. `scale` is how many CSS pixels one art pixel covers.
 */
export async function burst(
  name: EffectName,
  x: number,
  y: number,
  { scale = 2, fixed = false, ...opts }: FxOptions & { scale?: number; fixed?: boolean } = {},
) {
  if (!fxEnabled()) return;
  const px = x + (fixed ? 0 : window.scrollX);
  const py = y + (fixed ? 0 : window.scrollY);
  const mod: FxModule = await EFFECTS[name]();
  if (!fxEnabled() || bursts.size >= MAX_BURSTS) return;

  const [w, h] = mod.meta.size;
  const [ox, oy] = mod.meta.origin;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.style.cssText = `left:${Math.round(px - (w * scale) / 2)}px;top:${Math.round(py - (h * scale) / 2)}px;width:${w * scale}px;height:${h * scale}px`;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  layer(fixed).appendChild(canvas);
  bursts.add({
    canvas,
    ctx,
    img: ctx.createImageData(w, h),
    frame: createFrame(w, h),
    fx: createFx(mod, { ...opts, x: ox, y: oy }),
  });
  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
}

/** The same, centred on an element. */
export function burstOn(el: Element, name: EffectName, opts?: Parameters<typeof burst>[3]) {
  const r = el.getBoundingClientRect();
  return burst(name, r.left + r.width / 2, r.top + r.height / 2, opts);
}
