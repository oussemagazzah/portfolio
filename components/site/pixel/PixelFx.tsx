"use client";

import { useEffect } from "react";
import { PAL } from "pixelfx";
import { burst, burstOn, clearBursts, fxEnabled, onFxChange, type EffectName } from "./engine";

/** Skill cards, in order: each category has its element. */
const SKILL_FX: EffectName[] = ["zap", "snowflake", "mana", "splash"];

/** A project's effect follows what it is about; the first match wins. */
const PROJECT_FX: Array<[RegExp, EffectName]> = [
  [/leaf|plant|garden|farm/i, "bloom"],
  [/\brag\b|llm|chatbot|\bagent/i, "mana"],
  [/diabet|health|medic|predict/i, "heal"],
  [/ticket|event|festival/i, "confetti"],
  [/scan|ocr|vision|detect/i, "emp"],
  [/cafe|coffee|restaurant|food/i, "poof"],
  [/impact|charity|ngo|volunteer/i, "feathers"],
];

const FUSE_COLORS = ["#ffffff", "#fff3a6", "#ffcd42", "#ff8a2a", "#c9281f"];

/** Pixel art effects tied to what happens on the page. The hero has its own stage (PixelStage). */
export default function PixelFx() {
  useEffect(() => {
    const cleanups: Array<() => void> = [];
    const on = (target: EventTarget, type: string, fn: (e: Event) => void) => {
      target.addEventListener(type, fn, { passive: true });
      cleanups.push(() => target.removeEventListener(type, fn));
    };

    const root = document.documentElement;
    const syncClass = () => root.classList.toggle("pixelfx-on", fxEnabled());
    syncClass();
    cleanups.push(onFxChange(syncClass), () => root.classList.remove("pixelfx-on"), clearBursts);

    // Section titles are cut in: a golden slash, and the rule under the title opens behind it
    const headers = new IntersectionObserver(
      (entries) =>
        entries.forEach(({ isIntersecting, target }) => {
          if (!isIntersecting) return;
          headers.unobserve(target);
          target.classList.add("is-cut");
          const title = target.querySelector("h2");
          if (title) burstOn(title, "slash", { palette: PAL.gold });
        }),
      { threshold: 0.6 },
    );
    document.querySelectorAll(".section-header").forEach((el) => headers.observe(el));
    cleanups.push(() => headers.disconnect());

    // Cards answer when you reach them, at most once every so often
    const onEnter = (selector: string, play: (el: HTMLElement, i: number) => void) =>
      document.querySelectorAll<HTMLElement>(selector).forEach((el, i) => {
        let ready = 0;
        on(el, "pointerenter", (e) => {
          if (e.timeStamp < ready) return;
          ready = e.timeStamp + 1800;
          play(el, i);
        });
      });
    onEnter(".skill-category", (el, i) =>
      burstOn(el.querySelector(".skill-category-icon") ?? el, SKILL_FX[i % SKILL_FX.length]),
    );
    onEnter(".project-card", (el) => {
      const title = el.querySelector("h3")?.textContent ?? "";
      const about = `${title} ${el.querySelector(".project-details p")?.textContent ?? ""}`;
      const find = (text: string) => PROJECT_FX.find(([re]) => re.test(text))?.[1];
      burstOn(el.querySelector(".project-thumb") ?? el, find(title) ?? find(about) ?? "crit");
    });
    onEnter(".cert-card", (el) => burstOn(el.querySelector(".cert-icon") ?? el, "collect", { palette: PAL.gold }));

    // Theme switch: night falls in violet, day breaks in gold
    const themeSwitch = document.getElementById("switch");
    if (themeSwitch)
      on(themeSwitch, "change", () => {
        const label = document.querySelector(".toggle-icons");
        const dark = (themeSwitch as HTMLInputElement).checked;
        if (label) burstOn(label, "mana", { fixed: true, palette: dark ? PAL.arcane : PAL.gold });
      });

    // Contact form
    on(window, "pixelfx:contact", (e) => {
      const form = document.querySelector(".contact-form");
      if (!form) return;
      if ((e as CustomEvent<string>).detail !== "success") return void burstOn(form, "poof");
      burstOn(form, "confetti", { scale: 3 });
      burstOn(form, "quest", { text: "MESSAGE SENT" });
    });

    // The scroll bar is a lit fuse, and the end of the page is what it was attached to
    const fuse = document.createElement("canvas");
    fuse.width = 48;
    fuse.height = 32;
    fuse.className = "pixelfx-fuse";
    fuse.setAttribute("aria-hidden", "true");
    document.body.appendChild(fuse);
    const ctx = fuse.getContext("2d");
    type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number };
    let sparks: Spark[] = [];
    let raf = 0;
    let last = 0;
    let litUntil = 0;
    let armed = true;
    const timers = new Set<number>();

    const burn = (now: number) => {
      if (!ctx) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const lit = now < litUntil;
      if (lit)
        for (let i = 0; i < 2; i++)
          sparks.push({
            x: 24,
            y: 1,
            vx: -10 - Math.random() * 50,
            vy: -12 + Math.random() * 45,
            age: 0,
            life: 0.15 + Math.random() * 0.4,
          });
      sparks = sparks.filter((s) => (s.age += dt) < s.life);
      ctx.clearRect(0, 0, 48, 32);
      for (const s of sparks) {
        s.vy += 60 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        ctx.fillStyle = FUSE_COLORS[Math.floor((s.age / s.life) * FUSE_COLORS.length)];
        ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
      }
      if (lit) {
        ctx.fillStyle = "#ffcd42";
        ctx.fillRect(22, 0, 5, 3);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(23, 0, 3, 2);
      }
      raf = lit || sparks.length ? requestAnimationFrame(burn) : 0;
    };

    on(window, "scroll", () => {
      if (!fxEnabled()) return;
      const range = root.scrollHeight - window.innerHeight;
      if (range <= 0) return;
      const done = Math.min(1, window.scrollY / range);
      fuse.style.transform = `translateX(${Math.round(done * root.clientWidth) - 48}px)`;
      litUntil = performance.now() + 250;
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(burn);
      }
      if (done < 0.7) armed = true;
      if (done > 0.99 && armed) {
        armed = false;
        const palettes = [PAL.gold, PAL.electric, PAL.neon, PAL.gold, PAL.heal];
        const spots = [0.5, 0.2, 0.8, 0.35, 0.65];
        spots.forEach((at, i) => {
          const id = window.setTimeout(() => {
            timers.delete(id);
            burst("firework", root.clientWidth * at, window.innerHeight * (0.35 + (i % 3) * 0.1), {
              fixed: true,
              palette: palettes[i],
              seed: 9 + i,
            });
          }, i * 320);
          timers.add(id);
        });
      }
    });
    cleanups.push(() => {
      cancelAnimationFrame(raf);
      timers.forEach((id) => clearTimeout(id));
      fuse.remove();
    });

    return () => cleanups.forEach((fn) => fn());
  }, []);

  return null;
}
