"use client";

import React, { useEffect, useRef } from "react";
import { useTheme } from "@/components/providers/AppProviders";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  baseAlpha: number;
  phase: number;
  speed: number;
  hue: string;
}

/**
 * Ambient Base Blue dotted particles canvas.
 * Drifts smoothly at 60fps behind the dashboard and landing page without intercepting pointer events.
 */
export function BlueDottedParticles({ density = 46 }: { density?: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;

    const paletteLight = ["0, 71, 255", "0, 82, 255", "59, 130, 246", "96, 165, 250"];
    const paletteDark = ["59, 130, 246", "96, 165, 250", "0, 82, 255", "147, 197, 253"];
    const palette = theme === "dark" ? paletteDark : paletteLight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const particles: Particle[] = Array.from({ length: density }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.32,
      vy: -0.14 - Math.random() * 0.28,
      radius: 1.4 + Math.random() * 2.3,
      baseAlpha: theme === "dark" ? 0.16 + Math.random() * 0.24 : 0.14 + Math.random() * 0.24,
      phase: (i / density) * Math.PI * 2,
      speed: 0.012 + Math.random() * 0.016,
      hue: palette[i % palette.length]!,
    }));

    const pointer = { x: -9999, y: -9999 };
    const onMove = (e: MouseEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    const onLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseleave", onLeave);

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      // Subtle dotted blue lattice in background
      const gridStep = 44;
      const gridAlpha = theme === "dark" ? 0.06 : 0.055;
      ctx.fillStyle = `rgba(0, 71, 255, ${gridAlpha})`;
      for (let gx = 22; gx < width; gx += gridStep) {
        for (let gy = 22; gy < height; gy += gridStep) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Update & draw floating blue dotted particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!;
        if (!prefersReduced) {
          p.phase += p.speed;
          p.x += p.vx + Math.sin(p.phase) * 0.14;
          p.y += p.vy;

          // Gentle cursor repulsion so dots feel tactile
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 120 * 120 && distSq > 1) {
            const dist = Math.sqrt(distSq);
            const push = ((120 - dist) / 120) * 0.45;
            p.x += (dx / dist) * push;
            p.y += (dy / dist) * push;
          }

          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;
        }

        const pulseAlpha = p.baseAlpha * (0.65 + 0.35 * Math.sin(p.phase));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.hue}, ${pulseAlpha.toFixed(3)})`;
        ctx.fill();

        // Delicate dotted link between very close particles
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j]!;
          const lx = p.x - q.x;
          const ly = p.y - q.y;
          const d2 = lx * lx + ly * ly;
          if (d2 < 115 * 115) {
            const lineAlpha = (1 - Math.sqrt(d2) / 115) * (theme === "dark" ? 0.14 : 0.11);
            ctx.beginPath();
            ctx.setLineDash([2, 5]);
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(0, 82, 255, ${lineAlpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
    };
  }, [density, theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
