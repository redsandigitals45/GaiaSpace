"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface Star {
  x: number;
  y: number;
  z: number;
  len: number;
  size: number;
  twinkle: number;
  twinkleSpeed: number;
  sparkle: boolean;
  alpha: number;
}

interface OrbitRing {
  rxFactor: number;
  ryFactor: number;
  tilt: number;
  speed: number;
  phase: number;
  color: string;
  lineWidth: number;
  arcSpan: number;
}

export default function LoaderPreviewV2Page() {
  const router = useRouter();
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const textCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<"loading" | "revealing" | "revealed">(
    "loading",
  );
  const [autoRedirect, setAutoRedirect] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 0.5>(1);
  const [runKey, setRunKey] = useState(0);

  const speedRef = useRef(speedMultiplier);
  speedRef.current = speedMultiplier;

  const autoRedirectRef = useRef(autoRedirect);
  autoRedirectRef.current = autoRedirect;

  const replay = useCallback(() => {
    setProgress(0);
    setPhase("loading");
    setRunKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const bgCanvas = bgCanvasRef.current;
    const textCanvas = textCanvasRef.current;
    const fgCanvas = fgCanvasRef.current;
    if (!bgCanvas || !textCanvas || !fgCanvas) return;

    const bgCtx = bgCanvas.getContext("2d");
    const txCtx = textCanvas.getContext("2d");
    const fgCtx = fgCanvas.getContext("2d");
    if (!bgCtx || !txCtx || !fgCtx) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // Load GAIA SPACE satellite render
    const satImg = new Image();
    satImg.src = "/blog/assets/img/satellite.webp";
    let satLoaded = false;
    satImg.onload = () => {
      satLoaded = true;
    };

    let rafId = 0;
    let w = 0;
    let h = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let tw = 0;
    let th = 0;
    const innerStars: Star[] = Array.from({ length: 280 }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: 0.35 + Math.random() * 1.9,
      len: 4 + Math.random() * 18,
      size: 0.6 + Math.random() * 1.55,
      twinkle: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.04 + Math.random() * 0.12,
      sparkle: Math.random() < 0.14,
      alpha: 0.4 + Math.random() * 0.6,
    }));

    const bgStars = Array.from({ length: 180 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.4 + Math.random() * 1.4,
      twinkle: Math.random() * Math.PI * 2,
      speed: 0.01 + Math.random() * 0.025,
    }));

    // Revolving cosmic orbital lines (ring 0 carries the 3D satellite)
    const rings: OrbitRing[] = [
      {
        rxFactor: 0.43,
        ryFactor: 0.155,
        tilt: -0.22,
        speed: 1.05,
        phase: 0.55,
        color: "#0080c8",
        lineWidth: 1.7,
        arcSpan: 1.75,
      },
      {
        rxFactor: 0.47,
        ryFactor: 0.185,
        tilt: 0.2,
        speed: -0.7,
        phase: 2.6,
        color: "#2dd4bf",
        lineWidth: 1.3,
        arcSpan: 1.3,
      },
      {
        rxFactor: 0.36,
        ryFactor: 0.12,
        tilt: 0.05,
        speed: 1.3,
        phase: 4.3,
        color: "#a855f7",
        lineWidth: 1.2,
        arcSpan: 1.05,
      },
      {
        rxFactor: 0.51,
        ryFactor: 0.215,
        tilt: -0.09,
        speed: -0.45,
        phase: 1.3,
        color: "#38bdf8",
        lineWidth: 1.0,
        arcSpan: 0.95,
      },
    ];

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      for (const c of [bgCanvas, fgCanvas]) {
        c.width = Math.floor(w * dpr);
        c.height = Math.floor(h * dpr);
        c.style.width = `${w}px`;
        c.style.height = `${h}px`;
      }

      tw = Math.min(w * 0.92, 1120);
      th = Math.max(150, Math.min(w * 0.24, 270));
      textCanvas.width = Math.floor(tw * dpr);
      textCanvas.height = Math.floor(th * dpr);
      textCanvas.style.width = `${tw}px`;
      textCanvas.style.height = `${th}px`;
    };

    resize();
    window.addEventListener("resize", resize);

    let fontStack =
      getComputedStyle(document.documentElement).fontFamily ||
      '"Space Grotesk", sans-serif';
    document.fonts?.ready.then(() => {
      fontStack =
        getComputedStyle(document.documentElement).fontFamily || fontStack;
    });

    const TOTAL_MS = 4600;
    const REVEAL_MS = 950;
    let startTime = performance.now();
    let lastTime = startTime;
    let currentPhase: "loading" | "revealing" | "revealed" = "loading";
    let lastReportedPct = -1;
    let virtualElapsed = 0;

    const drawSatellite = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      tiltAngle: number,
      scale: number,
      depthAlpha: number,
      nowMs: number,
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tiltAngle);
      ctx.scale(scale, scale);
      ctx.globalAlpha = depthAlpha;

      const satW = 148;
      const satH = satW * (256 / 456); // ~83px

      // Subtle telemetry signal pulse ring
      const pulsePhase = (nowMs * 0.0022) % 1;
      const pulseR = 14 + pulsePhase * 36;
      ctx.beginPath();
      ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(45, 212, 191, ${(1 - pulsePhase) * 0.35})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (satLoaded) {
        // Draw satellite render
        ctx.drawImage(satImg, -satW / 2, -satH / 2, satW, satH);

        // Ion thruster glow at exact rear nozzle (67.7%, 72.5% of satellite.webp)
        const nx = -satW / 2 + satW * 0.677;
        const ny = -satH / 2 + satH * 0.725;
        const flicker = 0.75 + 0.25 * Math.sin(nowMs * 0.018);
        const tg = ctx.createRadialGradient(nx, ny, 1, nx, ny, 22 * flicker);
        tg.addColorStop(0, "rgba(224, 248, 255, 0.98)");
        tg.addColorStop(0.35, "rgba(0, 128, 200, 0.7)");
        tg.addColorStop(1, "rgba(0, 128, 200, 0)");
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.arc(nx, ny, 22 * flicker, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Crisp fallback vector satellite until webp finishes decoding
        ctx.fillStyle = "#0080c8";
        ctx.fillRect(-34, -8, 22, 16);
        ctx.fillRect(12, -8, 22, 16);
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(-10, -10, 20, 20);
      }

      ctx.restore();
    };

    const drawRingHalf = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      ring: OrbitRing,
      rx: number,
      ry: number,
      timeSec: number,
      frontHalf: boolean,
      drawHeadDot: boolean,
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ring.tilt);

      // Clip to front (y >= 0) or back (y < 0) half of tilted ellipse
      ctx.beginPath();
      if (frontHalf) {
        ctx.rect(-rx - 40, 0, (rx + 40) * 2, ry + 40);
      } else {
        ctx.rect(-rx - 40, -ry - 40, (rx + 40) * 2, ry + 40);
      }
      ctx.clip();

      // Faint full orbital track
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = frontHalf
        ? "rgba(148, 163, 184, 0.14)"
        : "rgba(148, 163, 184, 0.07)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Revolving glowing cosmic arc
      const head = ring.phase + timeSec * ring.speed;
      const steps = 28;
      const dir = ring.speed >= 0 ? 1 : -1;

      for (let i = 0; i < steps; i++) {
        const a0 = head - dir * (i / steps) * ring.arcSpan;
        const a1 = head - dir * ((i + 1) / steps) * ring.arcSpan;
        const segAlpha =
          Math.pow(1 - i / steps, 1.8) * (frontHalf ? 0.92 : 0.45);

        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, a0, a1, dir > 0);
        ctx.strokeStyle = ring.color;
        ctx.globalAlpha = segAlpha;
        ctx.lineWidth = ring.lineWidth * (1 - (i / steps) * 0.55);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      if (drawHeadDot) {
        const hx = Math.cos(head) * rx;
        const hy = Math.sin(head) * ry;
        const inThisHalf = frontHalf ? hy >= 0 : hy < 0;
        if (inThisHalf) {
          ctx.beginPath();
          ctx.arc(hx, hy, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.shadowColor = ring.color;
          ctx.shadowBlur = 12;
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }

      ctx.restore();
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(now - lastTime, 50);
      lastTime = now;

      const spd = reduceMotion ? 2 : speedRef.current;
      virtualElapsed += dt * spd;

      const rawT = Math.min(virtualElapsed / TOTAL_MS, 1);
      const easedT =
        rawT < 0.85
          ? (rawT / 0.85) * 0.92
          : 0.92 + ((rawT - 0.85) / 0.15) * 0.08;
      const pct = Math.min(100, Math.round(easedT * 100));

      if (pct !== lastReportedPct) {
        lastReportedPct = pct;
        setProgress(pct);
      }

      if (rawT >= 1 && currentPhase === "loading") {
        currentPhase = "revealing";
        setPhase("revealing");
        startTime = now;
      } else if (
        currentPhase === "revealing" &&
        now - startTime >= REVEAL_MS
      ) {
        currentPhase = "revealed";
        setPhase("revealed");
        if (autoRedirectRef.current) {
          router.push("/home");
          return;
        }
      }

      const timeSec = virtualElapsed / 1000;

      // Clear bg and fg canvases
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bgCtx.clearRect(0, 0, w, h);
      fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fgCtx.clearRect(0, 0, w, h);

      // Deep nebula atmosphere
      const atm = bgCtx.createRadialGradient(
        w / 2,
        h / 2,
        20,
        w / 2,
        h / 2,
        Math.max(w, h) * 0.65,
      );
      atm.addColorStop(0, "rgba(0, 128, 200, 0.14)");
      atm.addColorStop(0.45, "rgba(126, 34, 206, 0.06)");
      atm.addColorStop(1, "rgba(0, 4, 7, 0)");
      bgCtx.fillStyle = atm;
      bgCtx.fillRect(0, 0, w, h);

      // Backdrop stars
      for (const s of bgStars) {
        s.twinkle += s.speed * spd;
        const op = 0.2 + Math.abs(Math.sin(s.twinkle)) * 0.65;
        bgCtx.fillStyle = `rgba(224, 238, 255, ${op})`;
        bgCtx.beginPath();
        bgCtx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        bgCtx.fill();
      }

      const cx = w / 2;
      const cy = h / 2 - 14;
      const baseDim = Math.min(w, h * 1.35);
      const portraitStretch = w < 640 ? 1.55 : 1;

      // Back halves of cosmic rings (behind GaiaSpace.)
      rings.forEach((ring, idx) => {
        const rx = baseDim * ring.rxFactor;
        const ry = baseDim * ring.ryFactor * portraitStretch;
        drawRingHalf(bgCtx, cx, cy, ring, rx, ry, timeSec, false, idx !== 0);
      });

      // Front halves of cosmic rings (in front of GaiaSpace.)
      rings.forEach((ring, idx) => {
        const rx = baseDim * ring.rxFactor;
        const ry = baseDim * ring.ryFactor * portraitStretch;
        drawRingHalf(fgCtx, cx, cy, ring, rx, ry, timeSec, true, idx !== 0);
      });

      // Satellite revolving in 3D around GaiaSpace. along ring 0
      const satRing = rings[0];
      const satRx = baseDim * satRing.rxFactor;
      const satRy = baseDim * satRing.ryFactor * portraitStretch;
      const satParam = satRing.phase + timeSec * satRing.speed;

      const localX = Math.cos(satParam) * satRx;
      const localY = Math.sin(satParam) * satRy;
      const cosT = Math.cos(satRing.tilt);
      const sinT = Math.sin(satRing.tilt);
      const satX = cx + localX * cosT - localY * sinT;
      const satY = cy + localX * sinT + localY * cosT;

      const depthSin = Math.sin(satParam); // < 0 behind wordmark, >= 0 in front
      const depthNorm = (depthSin + 1) / 2; // 0 (far back) .. 1 (closest front)
      const mobileScale = w < 640 ? 0.65 : 1;
      const satScale = (0.58 + 0.56 * depthNorm) * mobileScale;
      const satAlpha = 0.55 + 0.45 * depthNorm;
      const bankTilt = -0.08 + 0.08 * Math.cos(satParam);

      if (currentPhase !== "revealed") {
        const targetCtx = depthSin >= 0 ? fgCtx : bgCtx;
        drawSatellite(
          targetCtx,
          satX,
          satY,
          bankTilt,
          satScale,
          satAlpha,
          now,
        );
      }

      // 2. Wordmark canvas: ORIGINAL "GaiaSpace." WORDMARK WITH BLACK SPACE & TWINKLING STARS INSIDE
      txCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      txCtx.globalCompositeOperation = "source-over";
      txCtx.globalAlpha = 1;
      txCtx.clearRect(0, 0, tw, th);

      const warpSpeed = reduceMotion ? 0.35 : 0.9 + rawT * 1.9;
      txCtx.fillStyle = "#000000";
      txCtx.fillRect(0, 0, tw, th);

      for (const st of innerStars) {
        if (!reduceMotion) {
          st.x -= (0.0085 * st.z * warpSpeed * dt) / 16;
          st.y += (0.0012 * st.z * warpSpeed * dt) / 16;
          st.twinkle += st.twinkleSpeed * spd * (dt / 16);
          if (st.x < -0.1) {
            st.x = 1.1;
            st.y = Math.random();
          }
          if (st.y > 1.1) st.y = -0.1;
        }
        const sx = st.x * tw;
        const sy = st.y * th;
        const pulse = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(st.twinkle));
        const starAlpha = Math.min(1, st.alpha * pulse * 1.15);

        const streak = st.len * st.z * (0.4 + rawT * 0.65);
        const sg = txCtx.createLinearGradient(
          sx,
          sy,
          sx + streak,
          sy - streak * 0.12,
        );
        sg.addColorStop(0, `rgba(255, 255, 255, ${starAlpha * 0.85})`);
        sg.addColorStop(1, "rgba(255, 255, 255, 0)");
        txCtx.strokeStyle = sg;
        txCtx.lineWidth = Math.max(0.7, st.size * 0.75);
        txCtx.beginPath();
        txCtx.moveTo(sx, sy);
        txCtx.lineTo(sx + streak, sy - streak * 0.12);
        txCtx.stroke();

        txCtx.fillStyle = `rgba(255, 255, 255, ${starAlpha})`;
        txCtx.beginPath();
        txCtx.arc(sx, sy, st.size * (0.8 + 0.35 * pulse), 0, Math.PI * 2);
        txCtx.fill();

        if (st.sparkle && pulse > 0.78) {
          const r = st.size * 3.1 * pulse;
          txCtx.strokeStyle = `rgba(246, 233, 254, ${starAlpha * 0.8})`;
          txCtx.lineWidth = 0.8;
          txCtx.beginPath();
          txCtx.moveTo(sx - r, sy);
          txCtx.lineTo(sx + r, sy);
          txCtx.moveTo(sx, sy - r);
          txCtx.lineTo(sx, sy + r);
          txCtx.stroke();
        }
      }

      const label = "GaiaSpace.";
      let fontSize = w < 768 ? w * 0.15 : w * 0.1;
      const trackingPx = w < 768 ? -2 : w < 1024 ? -4 : -8;
      if ("letterSpacing" in txCtx) {
        (
          txCtx as CanvasRenderingContext2D & { letterSpacing: string }
        ).letterSpacing = `${trackingPx}px`;
      }
      txCtx.font = `700 ${fontSize}px ${fontStack}`;
      const measured = txCtx.measureText(label).width;
      if (measured > tw * 0.94 && measured > 0) {
        fontSize = Math.floor(fontSize * ((tw * 0.94) / measured));
        txCtx.font = `700 ${fontSize}px ${fontStack}`;
      }
      txCtx.textAlign = "center";
      txCtx.textBaseline = "middle";

      txCtx.globalCompositeOperation = "destination-in";
      txCtx.globalAlpha = 1;
      txCtx.fillStyle = "#ffffff";
      txCtx.fillText(label, tw / 2, th / 2);

      txCtx.globalCompositeOperation = "source-over";
      txCtx.globalAlpha = 1;
      txCtx.lineWidth = Math.max(1.8, Math.min(3, fontSize * 0.022));
      txCtx.strokeStyle = "#f6e9fe";
      txCtx.shadowColor = "rgba(246, 233, 254, 0.45)";
      txCtx.shadowBlur = 10;
      if (rawT < 0.55) {
        const dashProg = rawT / 0.55;
        txCtx.setLineDash([
          Math.max(8, dashProg * 280),
          Math.max(0, (1 - dashProg) * 140),
        ]);
      } else {
        txCtx.setLineDash([]);
      }
      txCtx.strokeText(label, tw / 2, th / 2);
      txCtx.setLineDash([]);
      txCtx.shadowBlur = 0;

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [runKey, router]);

  const statusText =
    progress < 30
      ? "CALIBRATING TELEMETRY"
      : progress < 70
        ? "ORBITAL INSERTION"
        : progress < 100
          ? "SATELLITE LOCKED"
          : "LAUNCH SEQUENCE READY";

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#000407] text-[#e0e0e0] select-none">
      {/* Revealed destination preview beneath the loader */}
      <main
        className={`relative z-10 flex min-h-screen flex-col items-center justify-center px-6 text-center transition-all duration-700 ease-out ${
          phase === "revealed"
            ? "scale-100 opacity-100 blur-0"
            : "pointer-events-none scale-95 opacity-0 blur-md"
        }`}
      >
        <div className="pointer-events-none absolute bottom-[-55vh] left-1/2 h-[90vh] w-[170vw] max-w-[2200px] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(circle_at_50%_0%,#0d3150_0%,#061624_22%,#000407_62%)] shadow-[0_-10px_120px_rgba(0,128,200,0.45)]" />

        <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#28282a] bg-[#0a0b0e]/80 px-4 py-1 text-xs tracking-[0.16em] text-[#0080c8] uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2dd4bf] shadow-[0_0_8px_#2dd4bf]" />
          Opening Variation V2 — Satellite Orbit
        </span>
        <h1 className="max-w-3xl text-4xl font-light tracking-tight text-[#ececec] sm:text-6xl">
          Propelling to <span className="text-[#0080c8]">the Beyond</span>
        </h1>
        <p className="mt-4 max-w-xl text-sm text-[#bababd] sm:text-base">
          Reveal complete. This V2 preview features the GAIA SPACE satellite
          revolving in 3D behind and in front of{" "}
          <span className="text-white">GaiaSpace.</span> with twinkling black
          space inside the letters.
        </p>
        <div className="relative z-20 mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={replay}
            className="cursor-pointer rounded bg-linear-65 from-purple-700 to-teal-400 px-6 py-2.5 text-sm font-normal text-white transition hover:shadow-[0_0_28px_rgba(126,34,206,0.45)]"
          >
            Replay Opening Animation
          </button>
          <Link
            href="/loader-preview"
            className="rounded border border-[#28282a] bg-[#0a0b0e] px-6 py-2.5 text-sm text-[#e0e0e0] transition hover:border-[#0080c8] hover:text-white"
          >
            Compare V1 (Spaceship)
          </Link>
          <Link
            href="/home"
            className="rounded border border-[#28282a] bg-[#0a0b0e] px-6 py-2.5 text-sm text-[#e0e0e0] transition hover:border-[#0080c8] hover:text-white"
          >
            Continue to /home →
          </Link>
        </div>
      </main>

      {/* Opening Loader Overlay */}
      <div
        className={`fixed inset-0 z-20 flex flex-col items-center justify-center transition-all duration-700 ease-in-out ${
          phase === "loading"
            ? "scale-100 opacity-100 blur-0"
            : phase === "revealing"
              ? "scale-110 opacity-0 blur-lg"
              : "pointer-events-none scale-115 opacity-0"
        }`}
      >
        {/* Back layer: stars + rear orbit halves + satellite when behind */}
        <canvas
          ref={bgCanvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0"
        />

        {/* Centerpiece: black twinkling space inside GaiaSpace. letters */}
        <div className="relative z-10 flex flex-col items-center px-4">
          <div className="mb-2 text-[11px] tracking-[0.22em] text-[#0080c8] uppercase">
            [ MISSION CONTROL // GAIA SPACE ]
          </div>

          <canvas
            ref={textCanvasRef}
            aria-label="GaiaSpace."
            className="max-w-full"
          />

          <div className="mt-4 flex w-[min(360px,82vw)] flex-col items-center gap-2.5">
            <div className="flex w-full items-baseline justify-between font-mono text-xs tracking-[0.14em] text-[#8a8b90]">
              <span>{statusText}</span>
              <span className="text-2xl font-light tracking-tight text-white tabular-nums">
                {String(progress).padStart(2, "0")}
                <span className="text-sm text-[#0080c8]">%</span>
              </span>
            </div>

            <div className="h-[2px] w-full overflow-hidden rounded-full bg-[#1a1c20]">
              <div
                className="h-full rounded-full bg-linear-to-r from-[#7e22ce] via-[#0080c8] to-[#2dd4bf] transition-[width] duration-100"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Front layer: front orbit halves + satellite when passing in front */}
        <canvas
          ref={fgCanvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-20"
        />
      </div>

      {/* Subtle top-right test controls */}
      <div className="fixed top-4 right-4 z-30 flex flex-wrap items-center gap-2 rounded-full border border-[#28282a] bg-[#0a0b0e]/85 px-3 py-1.5 text-xs text-[#bababd] backdrop-blur-md">
        <Link
          href="/loader-preview"
          className="rounded-full px-2.5 py-1 transition hover:bg-white/10"
        >
          V1 Spaceship
        </Link>
        <span className="rounded-full bg-[#0080c8]/25 px-2.5 py-1 text-white">
          V2 Satellite
        </span>
        <Link
          href="/loader-preview-v3"
          className="rounded-full px-2.5 py-1 transition hover:bg-white/10"
        >
          V3
        </Link>
        <button
          type="button"
          onClick={replay}
          className="cursor-pointer rounded-full px-2.5 py-1 text-white transition hover:bg-[#0080c8]/20"
        >
          ↻ Replay
        </button>
        <button
          type="button"
          onClick={() => setSpeedMultiplier((s) => (s === 1 ? 0.5 : 1))}
          className="cursor-pointer rounded-full px-2.5 py-1 transition hover:bg-white/10"
        >
          Speed: {speedMultiplier}x
        </button>
        <button
          type="button"
          onClick={() => setAutoRedirect((v) => !v)}
          className="cursor-pointer rounded-full px-2.5 py-1 transition hover:bg-white/10"
        >
          Auto `/home`: {autoRedirect ? "On" : "Off"}
        </button>
        <Link
          href="/home"
          className="rounded-full bg-[#0080c8]/20 px-2.5 py-1 text-[#38bdf8] transition hover:bg-[#0080c8]/35"
        >
          Skip →
        </Link>
      </div>
    </div>
  );
}
