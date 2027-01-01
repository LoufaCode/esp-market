"use client";

import { useEffect, useRef } from "react";

const COLORS = ["#ffc21a", "#ff6b1a", "#ffffff", "#5fa0ff", "#ff5d8f", "#4fe08a"];

type Rocket = { x: number; y: number; vx: number; vy: number; top: number; color: string; kind: number };
type Spark = { x: number; y: number; px: number; py: number; vx: number; vy: number; life: number; age: number; size: number; color: string; fall: number; drag: number; blink: boolean };

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

/**
 * De vrais feux d'artifice, dessinés à la volée : ça monte, ça éclate, ça retombe.
 * Le dessin s'arrête dès que la diapo n'est plus à l'écran. Toucher le ciel en lance un de plus.
 */
export function Fireworks() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const box = cv?.parentElement;
    const g = cv?.getContext("2d");
    if (!cv || !box || !g) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0;
    let H = 0;
    let rockets: Rocket[] = [];
    let sparks: Spark[] = [];
    let raf = 0;
    let last = 0;
    let next = 0;
    let seen = false;

    const size = () => {
      const r = box.getBoundingClientRect();
      const d = Math.min(devicePixelRatio || 1, 1.5);
      W = r.width;
      H = r.height;
      cv.width = Math.round(W * d);
      cv.height = Math.round(H * d);
      g.setTransform(d, 0, 0, d, 0, 0);
      g.lineCap = "round";
    };

    const burst = (x: number, y: number, color: string, kind: number) => {
      const big = Math.min(W, H * 1.5);
      const n = W < 768 ? 70 : 110;
      const power = big * (0.42 + Math.random() * 0.18);
      const second = pick(COLORS);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.12;
        // 0 : boule pleine, 1 : saule doré qui retombe, 2 : anneau avec un cœur
        const ring = kind === 2 && i % 3 > 0;
        const v = power * (ring ? 1 : kind === 2 ? 0.42 * Math.random() : Math.sqrt(Math.random()) * (kind === 1 ? 0.85 : 1));
        sparks.push({
          x, y, px: x, py: y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          age: 0,
          life: kind === 1 ? 2 + Math.random() * 1.1 : 1.4 + Math.random() * 0.9,
          size: kind === 1 ? 2.1 : 3,
          color: kind === 1 ? "#ffcf5a" : kind === 2 && !ring ? second : Math.random() < 0.14 ? "#ffffff" : color,
          fall: kind === 1 ? 95 : 60,
          drag: kind === 1 ? 1.5 : 1.9,
          blink: Math.random() < 0.3,
        });
      }
      // La lueur de l'explosion, une seule fois et douce.
      const glow = g.createRadialGradient(x, y, 0, x, y, big * 0.3);
      glow.addColorStop(0, color + "55");
      glow.addColorStop(1, color + "00");
      g.globalCompositeOperation = "lighter";
      g.fillStyle = glow;
      g.fillRect(0, 0, W, H);
    };

    const launch = (x = W * (0.08 + Math.random() * 0.84), top = H * (0.1 + Math.random() * 0.36)) => {
      const from = x + (Math.random() - 0.5) * W * 0.08;
      const t = 0.75;
      rockets.push({ x: from, y: H, vx: (x - from) / t, vy: -(H - top) / t, top, color: pick(COLORS), kind: pick([0, 0, 1, 1, 2]) });
    };

    const step = (dt: number) => {
      g.globalCompositeOperation = "destination-out";
      g.fillStyle = `rgb(0 0 0 / ${1 - Math.exp(-dt * 2.9)})`;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter";
      rockets = rockets.filter((r) => {
        const y = r.y;
        const x = r.x;
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        g.strokeStyle = "#ffe2a0";
        g.globalAlpha = 0.9;
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(r.x, r.y);
        g.stroke();
        if (r.y > r.top) return true;
        burst(r.x, r.y, r.color, r.kind);
        return false;
      });
      sparks = sparks.filter((s) => {
        s.age += dt;
        if (s.age >= s.life) return false;
        const k = Math.exp(-s.drag * dt);
        s.vx *= k;
        s.vy = s.vy * k + s.fall * dt;
        s.px = s.x;
        s.py = s.y;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const left = 1 - s.age / s.life;
        g.globalAlpha = s.blink && left < 0.45 ? left * (0.35 + Math.random() * 0.9) : Math.min(1, left * 1.5);
        g.strokeStyle = s.color;
        g.lineWidth = s.size * (0.5 + left * 0.7);
        g.beginPath();
        g.moveTo(s.px, s.py);
        g.lineTo(s.x + 0.1, s.y);
        g.stroke();
        return true;
      });
      g.globalAlpha = 1;
    };

    const frame = (t: number) => {
      raf = 0;
      if (!seen || document.hidden) return;
      const dt = Math.min((t - last) / 1000, 0.04);
      last = t;
      if (t > next && rockets.length + sparks.length < 700) {
        launch();
        if (Math.random() < 0.35) launch();
        next = t + 520 + Math.random() * 700;
      }
      step(dt);
      raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (still || raf || !seen || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    // Sans animation : un beau ciel figé.
    const photo = () => {
      [[0.16, 0.3, 0], [0.84, 0.26, 1], [0.66, 0.14, 2]].forEach(([x, y, k], i) => burst(W * x, H * y, COLORS[i], k));
      for (let i = 0; i < 26; i++) {
        step(1 / 60);
      }
    };

    size();
    if (still) photo();
    const ro = new ResizeObserver(() => {
      size();
      if (still) photo();
    });
    ro.observe(box);
    const io = new IntersectionObserver(
      ([e]) => {
        const was = seen;
        seen = e.isIntersecting;
        if (seen && !was && !still) {
          // L'ouverture : trois départs rapprochés, pour que ça éclate avec le titre.
          launch(W * 0.17, H * 0.26);
          launch(W * 0.83, H * 0.22);
          next = performance.now() + 500;
        }
        wake();
      },
      { threshold: 0.35 },
    );
    io.observe(box);
    const tap = (e: PointerEvent) => {
      if (still || (e.target as HTMLElement).closest("a")) return;
      const r = box.getBoundingClientRect();
      launch(e.clientX - r.left, Math.min(e.clientY - r.top, H * 0.6));
      wake();
    };
    box.addEventListener("pointerdown", tap);
    document.addEventListener("visibilitychange", wake);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      box.removeEventListener("pointerdown", tap);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);

  return <canvas ref={ref} className="fireworks" aria-hidden="true" />;
}
