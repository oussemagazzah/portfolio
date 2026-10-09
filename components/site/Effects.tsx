"use client";

import { useEffect } from "react";

/** Page-wide animations and interactions (ported from the original script.js). */
export default function Effects() {
  useEffect(() => {
    const cleanups: Array<() => void> = [];
    const on = <K extends keyof WindowEventMap>(
      target: Window | Document | HTMLElement,
      type: K | string,
      fn: (e: any) => void,
    ) => {
      target.addEventListener(type, fn, { passive: true });
      cleanups.push(() => target.removeEventListener(type, fn));
    };
    const observe = (
      els: Iterable<Element>,
      threshold: number,
      onVisible: (el: Element) => void,
    ) => {
      const obs = new IntersectionObserver(
        (entries) =>
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            onVisible(entry.target);
            obs.unobserve(entry.target);
          }),
        { threshold },
      );
      for (const el of els) obs.observe(el);
      cleanups.push(() => obs.disconnect());
    };
    const timers = new Set<number>();
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
    };
    cleanups.push(() => timers.forEach((id) => clearTimeout(id)));

    // Typewriter
    const typed = document.querySelector<HTMLElement>(".typed-text");
    const words: string[] = typed ? JSON.parse(typed.dataset.words || "[]") : [];
    if (typed && words.length) {
      let wordIndex = 0;
      let charIndex = 0;
      let deleting = false;
      const tick = () => {
        const current = words[wordIndex];
        charIndex += deleting ? -1 : 1;
        typed.textContent = current.substring(0, charIndex);
        if (!deleting && charIndex === current.length) {
          deleting = true;
          later(tick, 2000);
        } else if (deleting && charIndex === 0) {
          deleting = false;
          wordIndex = (wordIndex + 1) % words.length;
          later(tick, 500);
        } else {
          later(tick, deleting ? 50 : 100);
        }
      };
      tick();
    }

    // Scroll progress + back to top
    const progress = document.getElementById("scroll-progress");
    const backToTop = document.getElementById("back-to-top");
    on(window, "scroll", () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (progress) progress.style.width = (docHeight > 0 ? (window.scrollY / docHeight) * 100 : 0) + "%";
      backToTop?.classList.toggle("visible", window.scrollY > 500);
    });
    if (backToTop) on(backToTop, "click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

    // Staggered card reveal
    observe(document.querySelectorAll(".project-grid, .cert-grid"), 0.1, (grid) =>
      grid.querySelectorAll(".project-card, .cert-card").forEach((card, i) => later(() => card.classList.add("revealed"), i * 100)),
    );

    // Magnetic social icons
    document.querySelectorAll<HTMLElement>(".hero-social a, .contact-social a, .footer-social a").forEach((el) => {
      on(el, "mousemove", (e: MouseEvent) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.3}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
      });
      on(el, "mouseleave", () => (el.style.transform = "translate(0, 0)"));
    });

    // 3D tilt on hero image
    const heroWrapper = document.querySelector<HTMLElement>(".hero-image-wrapper");
    const heroInner = heroWrapper?.querySelector<HTMLElement>(".hero-image-inner");
    if (heroWrapper && heroInner) {
      on(heroWrapper, "mousemove", (e: MouseEvent) => {
        const r = heroWrapper.getBoundingClientRect();
        const cx = r.width / 2;
        const cy = r.height / 2;
        const rx = ((e.clientY - r.top - cy) / cy) * -15;
        const ry = ((e.clientX - r.left - cx) / cx) * 15;
        heroInner.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
      });
      on(heroWrapper, "mouseleave", () => (heroInner.style.transform = "rotateX(0deg) rotateY(0deg)"));
    }

    // Particles
    const canvas = document.getElementById("particles-canvas") as HTMLCanvasElement | null;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (canvas && !reducedMotion) {
      const ctx = canvas.getContext("2d")!;
      const mouse = { x: null as number | null, y: null as number | null, radius: 150 };
      type P = { x: number; y: number; size: number; bx: number; by: number; vx: number; vy: number; o: number };
      let particles: P[] = [];

      const make = (): P => {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 0.4 + 0.2;
        const bx = Math.cos(angle) * speed;
        const by = Math.sin(angle) * speed;
        return {
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          size: Math.random() * 2.5 + 0.5,
          bx, by, vx: bx, vy: by,
          o: Math.random() * 0.5 + 0.2,
        };
      };
      const resize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        const count = Math.min(150, Math.floor((canvas.width * canvas.height) / 8000));
        particles = Array.from({ length: count }, make);
      };

      on(document, "mousemove", (e: MouseEvent) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
      });
      on(document, "mouseleave", () => {
        mouse.x = null;
        mouse.y = null;
      });
      on(window, "resize", resize);
      resize();

      let frame = 0;
      const animate = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const p of particles) {
          if (mouse.x !== null && mouse.y !== null) {
            const dx = mouse.x - p.x;
            const dy = mouse.y - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < mouse.radius) {
              const force = (mouse.radius - dist) / mouse.radius;
              const a = Math.atan2(dy, dx);
              p.vx -= Math.cos(a) * force * 1.2;
              p.vy -= Math.sin(a) * force * 1.2;
            }
          }
          p.vx += (p.bx - p.vx) * 0.02;
          p.vy += (p.by - p.vy) * 0.02;
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > canvas.width) {
            p.vx *= -1;
            p.bx *= -1;
            p.x = p.x < 0 ? 0 : canvas.width;
          }
          if (p.y < 0 || p.y > canvas.height) {
            p.vy *= -1;
            p.by *= -1;
            p.y = p.y < 0 ? 0 : canvas.height;
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 205, 66, ${p.o})`;
          ctx.fill();
        }
        const maxDist = 160;
        ctx.lineWidth = 0.5;
        for (let i = 0; i < particles.length; i++) {
          for (let j = i + 1; j < particles.length; j++) {
            const dist = Math.hypot(particles[i].x - particles[j].x, particles[i].y - particles[j].y);
            if (dist < maxDist) {
              ctx.beginPath();
              ctx.strokeStyle = `rgba(255, 205, 66, ${0.1 * (1 - dist / maxDist)})`;
              ctx.moveTo(particles[i].x, particles[i].y);
              ctx.lineTo(particles[j].x, particles[j].y);
              ctx.stroke();
            }
          }
        }
        frame = requestAnimationFrame(animate);
      };
      animate();
      cleanups.push(() => cancelAnimationFrame(frame));
    }

    // Split-text heading reveal
    observe(document.querySelectorAll(".split-text"), 0.5, (el) => {
      const text = el as HTMLElement;
      const original = text.textContent ?? "";
      text.textContent = "";
      [...original].forEach((char, i) => {
        const span = document.createElement("span");
        span.className = "split-char";
        span.textContent = char === " " ? " " : char;
        span.style.animationDelay = `${i * 0.035}s`;
        text.appendChild(span);
      });
    });

    // Fade-in on scroll
    observe(document.querySelectorAll(".fade-in, .fade-left, .fade-right, .fade-up"), 0.1, (el) =>
      el.classList.add("visible"),
    );

    // Skill chips
    observe(document.querySelectorAll(".skills-content"), 0.2, (el) =>
      el.querySelectorAll(".skill-chip").forEach((chip, i) => later(() => chip.classList.add("chip-visible"), 60 * i)),
    );

    // Animated counters
    observe(document.querySelectorAll<HTMLElement>(".stat-number"), 0.5, (el) => {
      const target = parseInt((el as HTMLElement).dataset.count || "0", 10);
      if (target <= 0) {
        el.textContent = "0";
        return;
      }
      let count = 0;
      const speed = Math.max(50, Math.floor(2000 / target));
      const step = () => {
        count++;
        el.textContent = count + "+";
        if (count < target) later(step, speed);
      };
      step();
    });

    return () => cleanups.forEach((fn) => fn());
  }, []);

  return null;
}
