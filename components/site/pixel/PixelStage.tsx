"use client";

import { useEffect, useRef, useState } from "react";
import type { Act, Frame, FxModule, Pose, Target } from "pixelfx";
import { fxEnabled, glow, onFxChange, setFxEnabled } from "./engine";

/** `reach` is how far from the target the move is thrown, in art pixels (its own `act.target.x`). */
const MOVES = [
  { id: "sword", label: "Squash a bug", icon: "fas fa-bug", reach: 118, load: () => import("pixelfx/fx/moves/sword-combo") },
  { id: "lightning", label: "Train a model", icon: "fas fa-bolt", reach: 130, load: () => import("pixelfx/fx/moves/lightning-call") },
  { id: "pound", label: "Refactor it all", icon: "fas fa-hammer", reach: 80, load: () => import("pixelfx/fx/moves/ground-pound") },
  { id: "ice", label: "Freeze the scope", icon: "fas fa-snowflake", reach: 170, load: () => import("pixelfx/fx/moves/ice-lance-throw") },
  { id: "fire", label: "Ship it", icon: "fas fa-fire", reach: 190, load: () => import("pixelfx/fx/moves/fireball-throw") },
  { id: "meteor", label: "Deploy on Friday", icon: "fas fa-meteor", reach: 170, load: () => import("pixelfx/fx/moves/meteor-call") },
] satisfies Array<{ id: string; label: string; icon: string; reach: number; load: () => Promise<FxModule> }>;
type Move = (typeof MOVES)[number];

const WALK_SPEED = 110; // art pixels a second
const REST = 6; // seconds between moves when nobody is playing
const MARGIN = 20;

const targetX = (w: number) => Math.min(w - 32, Math.round(w * 0.8));
const fits = (move: Move, w: number) => targetX(w) - move.reach >= MARGIN;

/** The avatar's pixel double, training on a bug along the bottom of the hero. */
export default function PixelStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const castRef = useRef<(move: Move) => void>(() => {});
  const [on, setOn] = useState(true);
  const [width, setWidth] = useState(Infinity);
  const [casting, setCasting] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const hud = hudRef.current;
    const section = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !hud || !section || !ctx) return;

    setOn(fxEnabled());
    let dead = false;
    let teardown = () => {};

    Promise.all([import("pixelfx"), import("./sprite"), import("pixelfx/fx/lightning/lightning-strike")]).then(
      ([px, { dress }, strike]) => {
        if (dead) return;
        const { STAND, clearFrame, composite, createAct, createFrame, createFx, hex, painterFor, posed } = px;
        const GOLD = hex("#ffcd42") & 0xffffff;

        let scale = 3;
        let frame: Frame = createFrame(1, 1);
        let img = ctx.createImageData(1, 1);
        let floor = 0;
        let tx = 0;

        let x = 0;
        let clock = 0;
        let rest = 1.5;
        let next = 1;
        let present = !fxEnabled(); // with effects off he is simply there
        let entrance: ReturnType<typeof createFx> | null = null;
        let queued: Move | null = null; // what to do next
        let loading = false;
        let act: Act | null = null;
        let actEnd = Infinity; // from here on a queued move may cut in
        let dummy: Target = new px.Target(0);

        const layout = () => {
          scale = section.clientWidth < 700 ? 2 : 3;
          const w = Math.ceil(section.clientWidth / scale);
          const h = Math.ceil(section.clientHeight / scale);
          const ground = Math.floor((section.clientHeight - hud.offsetHeight) / scale) - 4;
          if (w === frame.w && h === frame.h && ground === floor) return;
          frame = createFrame(w, h);
          canvas.width = w;
          canvas.height = h;
          canvas.style.width = `${w * scale}px`;
          canvas.style.height = `${h * scale}px`;
          img = ctx.createImageData(w, h);
          floor = ground;
          tx = targetX(w);
          x = Math.max(MARGIN, tx - 130);
          act = null;
          setCasting(null);
          setWidth(w);
          draw();
        };

        const walkPose = (dir: number): Pose => {
          const a = (Math.floor(clock * 12) / 12) * 11 * dir;
          const [c, s] = [Math.cos(a), Math.sin(a)];
          return {
            lean: 2 * dir,
            crouch: 1,
            ffx: 7 * c,
            ffy: -4 - 4 * Math.max(0, -s),
            fbx: -7 * c,
            fby: -4 - 4 * Math.max(0, s),
            fx: 1 - 8 * c,
            fy: -17,
            bx: 2 + 7 * c,
            by: -17,
          };
        };
        const idlePose = (): Pose => {
          const up = Math.floor(clock * 2.5) & 1;
          return { ...STAND, crouch: up, fy: -15 + up, by: -15 + up };
        };

        const drawFloor = () => {
          const { w, h, color } = frame;
          for (let row = 0; row < 4; row++) {
            const y = floor + row;
            if (y < 0 || y >= h) continue;
            const step = 1 << row;
            for (let i = (row * 3) % step; i < w; i += step) color[y * w + i] = ((150 - row * 32) << 24) | GOLD;
          }
        };
        const drawBody = (pose: Pose) => {
          dress(pose);
          const r = posed(pose);
          const left = Math.round(x);
          for (let i = 0; i < r.n; i++) {
            const sx = left + r.xs[i];
            const sy = floor + r.ys[i];
            if (sx >= 0 && sy >= 0 && sx < frame.w && sy < frame.h) frame.color[sy * frame.w + sx] = r.color[i];
          }
        };
        const draw = (pose = idlePose()) => {
          clearFrame(frame);
          drawFloor();
          if (act) {
            dress(act.pose);
            act.draw(frame);
          } else {
            entrance?.draw(frame, "back");
            dummy.draw(frame.color, frame.w, frame.h, tx, floor, false);
            if (present) drawBody(pose);
            entrance?.draw(frame, "front");
          }
          painterFor(frame)
            .place(tx, floor - 62)
            .text("BUG", 0, 0, hex("#ff5a50"), { align: "center", outline: hex("#0e0c14") });
          composite(frame, img.data, null, glow());
          ctx.putImageData(img, 0, 0);
          const [sx, sy] = act?.shake ?? [0, 0];
          canvas.style.transform = sx || sy ? `translate(${sx * scale}px, ${sy * scale}px)` : "";
        };

        const perform = async (move: Move) => {
          loading = true;
          const mod: FxModule = await move.load();
          loading = false;
          if (dead || !fxEnabled() || Math.abs(tx - move.reach - x) > 2) return;
          x = tx - move.reach;
          act = createAct(mod, { x, y: floor });
          const hits = (mod.act?.hits ?? []).filter((h) => h.push !== 0);
          actEnd = (hits.at(-1)?.t ?? mod.meta.duration) + 1.4;
          setCasting(move.id);
        };

        castRef.current = (move) => {
          if (!fxEnabled()) setFxEnabled(true);
          queued = move;
        };

        const step = (dt: number): Pose | undefined => {
          clock += dt;
          if (act) {
            act.update(dt);
            if (!act.done() && !(queued && act.t > actEnd)) return;
            act = null;
            dummy = new px.Target(0);
            rest = REST;
            setCasting(null);
            return;
          }
          dummy.step(dt);
          if (!present || entrance) {
            // he comes in on a bolt of lightning
            entrance ??= createFx(strike, { x, y: floor, palette: px.PAL.volt });
            entrance.update(dt);
            if (clock > 1.05) present = true;
            if (entrance.done()) entrance = null;
            return;
          }
          if (loading) return;
          if (!queued) {
            rest -= dt;
            if (rest > 0) return;
            const options = MOVES.filter((m) => fits(m, frame.w));
            if (!options.length) return;
            queued = options[next++ % options.length];
          }
          const gap = tx - queued.reach - x;
          if (Math.abs(gap) < 1.5) {
            const move = queued;
            queued = null;
            void perform(move);
            return;
          }
          x += Math.sign(gap) * Math.min(Math.abs(gap), WALK_SPEED * dt);
          return walkPose(Math.sign(gap));
        };

        // ---- run only while the hero is on screen; moves draw at 60 fps at most, standing about at 12
        let raf = 0;
        let last = 0;
        let drawn = 0;
        let visible = false;
        const loop = (now: number) => {
          const dt = Math.min((now - last) / 1000, 0.05);
          last = now;
          const pose = step(dt);
          if (now - drawn > (act || entrance ? 14 : 80)) {
            drawn = now;
            draw(pose);
          }
          raf = requestAnimationFrame(loop);
        };
        const sync = () => {
          const run = visible && fxEnabled();
          if (run && !raf) {
            last = performance.now();
            raf = requestAnimationFrame(loop);
          } else if (!run && raf) {
            cancelAnimationFrame(raf);
            raf = 0;
          }
        };
        const offToggle = onFxChange(() => {
          setOn(fxEnabled());
          if (!fxEnabled()) {
            act = entrance = queued = null;
            present = true;
            setCasting(null);
            draw();
          }
          sync();
        });
        const seen = new IntersectionObserver(([e]) => {
          visible = e.isIntersecting;
          sync();
        });
        const sized = new ResizeObserver(layout);
        layout();
        seen.observe(section);
        sized.observe(section);
        sized.observe(hud); // its buttons wrap, and drop out when a move doesn't fit
        teardown = () => {
          cancelAnimationFrame(raf);
          offToggle();
          seen.disconnect();
          sized.disconnect();
        };
      },
    );

    return () => {
      dead = true;
      teardown();
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="pixel-stage" aria-hidden="true"></canvas>
      <div ref={hudRef} className="pixel-hud" role="group" aria-label="Play with the pixel hero">
        <div className="pixel-moves">
          {MOVES.filter((m) => fits(m, width)).map((m) => (
            <button
              key={m.id}
              type="button"
              className={`pixel-btn${casting === m.id ? " is-casting" : ""}`}
              onClick={() => castRef.current(m)}
            >
              <i className={m.icon} aria-hidden="true"></i> {m.label}
            </button>
          ))}
        </div>
        <button type="button" className="pixel-btn pixel-toggle" aria-pressed={on} onClick={() => setFxEnabled(!on)}>
          FX {on ? "on" : "off"}
        </button>
      </div>
    </>
  );
}
