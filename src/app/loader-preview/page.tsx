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

export default function LoaderPreviewPage() {
  const router = useRouter();
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const textCanvasRef = useRef<HTMLCanvasElement | null>(null);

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
    if (!bgCanvas || !textCanvas) return;

    const bgCtx = bgCanvas.getContext("2d");
    const txCtx = textCanvas.getContext("2d");
    if (!bgCtx || !txCtx) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let rafId = 0;
    let w = 0;
    let h = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Pure black space + twinkling & fast-moving stars inside letters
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

    // Ambient backdrop stars
    const bgStars = Array.from({ length: 180 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.4 + Math.random() * 1.4,
      twinkle: Math.random() * Math.PI * 2,
      speed: 0.01 + Math.random() * 0.025,
    }));

    // Revolving cosmic orbital lines
    const rings: OrbitRing[] = [
      {
        rxFactor: 0.41,
        ryFactor: 0.145,
        tilt: -0.24,
        speed: 0.95,
        phase: 0.2,
        color: "#0080c8",
        lineWidth: 1.6,
        arcSpan: 1.55,
      },
      {
        rxFactor: 0.46,
        ryFactor: 0.175,
        tilt: 0.21,
        speed: -0.72,
        phase: 2.4,
        color: "#2dd4bf",
        lineWidth: 1.3,
        arcSpan: 1.25,
      },
      {
        rxFactor: 0.35,
        ryFactor: 0.115,
        tilt: 0.05,
        speed: 1.35,
        phase: 4.1,
        color: "#a855f7",
        lineWidth: 1.2,
        arcSpan: 1.05,
      },
      {
        rxFactor: 0.5,
        ryFactor: 0.21,
        tilt: -0.09,
        speed: -0.48,
        phase: 1.1,
        color: "#38bdf8",
        lineWidth: 1.0,
        arcSpan: 0.95,
      },
    ];

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      bgCanvas.width = Math.floor(w * dpr);
      bgCanvas.height = Math.floor(h * dpr);
      bgCanvas.style.width = `${w}px`;
      bgCanvas.style.height = `${h}px`;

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

    const drawSpaceship = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      angle: number,
      scale: number,
      thrustBoost: number,
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(scale, scale);

      // Ion exhaust plume
      const plumeLen = 28 + thrustBoost * 34 + Math.sin(performance.now() * 0.04) * 5;
      const plumeGrad = ctx.createLinearGradient(-16, 0, -16 - plumeLen, 0);
      plumeGrad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
      plumeGrad.addColorStop(0.25, "rgba(45, 212, 191, 0.9)");
      plumeGrad.addColorStop(0.65, "rgba(0, 128, 200, 0.45)");
      plumeGrad.addColorStop(1, "rgba(0, 128, 200, 0)");

      ctx.beginPath();
      ctx.moveTo(-14, -4.2);
      ctx.lineTo(-16 - plumeLen, 0);
      ctx.lineTo(-14, 4.2);
      ctx.closePath();
      ctx.fillStyle = plumeGrad;
      ctx.fill();

      // Glow halo around ship
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
      halo.addColorStop(0, "rgba(45, 212, 191, 0.35)");
      halo.addColorStop(1, "rgba(0, 128, 200, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();

      // Sleek orbital spacecraft hull
      ctx.beginPath();
      ctx.moveTo(22, 0); // nose cone
      ctx.quadraticCurveTo(10, -7, -10, -7.5);
      ctx.lineTo(-16, -12); // upper wing fin
      ctx.lineTo(-13, -4);
      ctx.lineTo(-15, 0);
      ctx.lineTo(-13, 4);
      ctx.lineTo(-16, 12); // lower wing fin
      ctx.lineTo(-10, 7.5);
      ctx.quadraticCurveTo(10, 7, 22, 0);
      ctx.closePath();

      const hullGrad = ctx.createLinearGradient(-14, -10, 22, 8);
      hullGrad.addColorStop(0, "#94a3b8");
      hullGrad.addColorStop(0.55, "#f8fafc");
      hullGrad.addColorStop(1, "#38bdf8");
      ctx.fillStyle = hullGrad;
      ctx.fill();

      // Cockpit canopy accent
      ctx.beginPath();
      ctx.ellipse(6, 0, 5.5, 2.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#0080c8";
      ctx.fill();

      ctx.restore();
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(now - lastTime, 50);
      lastTime = now;

      const spd = reduceMotion ? 2 : speedRef.current;
      virtualElapsed += dt * spd;

      const rawT = Math.min(virtualElapsed / TOTAL_MS, 1);
      // Smooth aerospace easing for 0 -> 100 counter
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

      // 1. Background canvas: deep space + revolving cosmic lines + spaceship
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bgCtx.clearRect(0, 0, w, h);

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

      // Draw revolving cosmic lines around center
      rings.forEach((ring, idx) => {
        const rx = baseDim * ring.rxFactor;
        const ry = baseDim * ring.ryFactor * portraitStretch;

        bgCtx.save();
        bgCtx.translate(cx, cy);
        bgCtx.rotate(ring.tilt);

        // Faint full orbital track
        bgCtx.beginPath();
        bgCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        bgCtx.strokeStyle = "rgba(148, 163, 184, 0.10)";
        bgCtx.lineWidth = 1;
        bgCtx.stroke();

        // Revolving glowing cosmic arc
        const head = ring.phase + timeSec * ring.speed;
        const steps = 28;
        const dir = ring.speed >= 0 ? 1 : -1;

        for (let i = 0; i < steps; i++) {
          const a0 = head - dir * (i / steps) * ring.arcSpan;
          const a1 = head - dir * ((i + 1) / steps) * ring.arcSpan;
          const segAlpha = Math.pow(1 - i / steps, 1.8) * 0.9;

          bgCtx.beginPath();
          bgCtx.ellipse(0, 0, rx, ry, 0, a0, a1, dir > 0);
          bgCtx.strokeStyle = ring.color;
          bgCtx.globalAlpha = segAlpha;
          bgCtx.lineWidth = ring.lineWidth * (1 - (i / steps) * 0.55);
          bgCtx.stroke();
        }
        bgCtx.globalAlpha = 1;

        // Bright node at head of every ring (except ring 0 which carries spaceship)
        if (idx !== 0) {
          const hx = Math.cos(head) * rx;
          const hy = Math.sin(head) * ry;
          bgCtx.beginPath();
          bgCtx.arc(hx, hy, 2.6, 0, Math.PI * 2);
          bgCtx.fillStyle = "#ffffff";
          bgCtx.shadowColor = ring.color;
          bgCtx.shadowBlur = 12;
          bgCtx.fill();
          bgCtx.shadowBlur = 0;
        }

        bgCtx.restore();
      });

      // Spaceship flying along primary cosmic ring (ring 0) -> surges forward on reveal
      const shipRing = rings[0];
      const shipRx = baseDim * shipRing.rxFactor;
      const shipRy = baseDim * shipRing.ryFactor * portraitStretch;
      const shipAngleParam = shipRing.phase + timeSec * shipRing.speed * 1.15;

      const localX = Math.cos(shipAngleParam) * shipRx;
      const localY = Math.sin(shipAngleParam) * shipRy;
      const cosT = Math.cos(shipRing.tilt);
      const sinT = Math.sin(shipRing.tilt);
      let shipX = cx + localX * cosT - localY * sinT;
      let shipY = cy + localX * sinT + localY * cosT;

      // Tangent velocity vector for ship heading
      const vxLocal = -Math.sin(shipAngleParam) * shipRx * shipRing.speed;
      const vyLocal = Math.cos(shipAngleParam) * shipRy * shipRing.speed;
      const vx = vxLocal * cosT - vyLocal * sinT;
      const vy = vxLocal * sinT + vyLocal * cosT;
      const heading = Math.atan2(vy, vx);
      const depthScale = 0.8 + 0.35 * ((Math.sin(shipAngleParam) + 1) / 2);

      if (currentPhase === "revealing") {
        const revT = Math.min((now - startTime) / REVEAL_MS, 1);
        shipX += Math.cos(heading) * revT * revT * w * 0.6;
        shipY += Math.sin(heading) * revT * revT * w * 0.6;
      }

      if (currentPhase !== "revealed") {
        drawSpaceship(
          bgCtx,
          shipX,
          shipY,
          heading,
          depthScale * (w < 640 ? 0.72 : 1),
          rawT,
        );
      }

      // 2. Wordmark canvas: ORIGINAL "GaiaSpace." WORDMARK WITH BLACK SPACE & TWINKLING STARS INSIDE
      txCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      txCtx.globalCompositeOperation = "source-over";
      txCtx.globalAlpha = 1;
      txCtx.clearRect(0, 0, tw, th);

      // Pure black deep space inside the letters
      const warpSpeed = reduceMotion ? 0.35 : 0.9 + rawT * 1.9;
      txCtx.fillStyle = "#000000";
      txCtx.fillRect(0, 0, tw, th);

      // Twinkling & fast-moving stars inside the black letters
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

        // Subtle fast-motion star streak
        const streak = st.len * st.z * (0.4 + rawT * 0.65);
        const sg = txCtx.createLinearGradient(sx, sy, sx + streak, sy - streak * 0.12);
        sg.addColorStop(0, `rgba(255, 255, 255, ${starAlpha * 0.85})`);
        sg.addColorStop(1, "rgba(255, 255, 255, 0)");
        txCtx.strokeStyle = sg;
        txCtx.lineWidth = Math.max(0.7, st.size * 0.75);
        txCtx.beginPath();
        txCtx.moveTo(sx, sy);
        txCtx.lineTo(sx + streak, sy - streak * 0.12);
        txCtx.stroke();

        // Crisp twinkling star point
        txCtx.fillStyle = `rgba(255, 255, 255, ${starAlpha})`;
        txCtx.beginPath();
        txCtx.arc(sx, sy, st.size * (0.8 + 0.35 * pulse), 0, Math.PI * 2);
        txCtx.fill();

        // 4-point diamond twinkle glint on brightest stars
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

      // Match original GaiaSpace. wordmark typography (text-[15vw] md:text-[10vw], tracking-[-2px]/-4px/-8px, weight 700)
      const label = "GaiaSpace.";
      let fontSize = w < 768 ? w * 0.15 : w * 0.1;
      const trackingPx = w < 768 ? -2 : w < 1024 ? -4 : -8;
      if ("letterSpacing" in txCtx) {
        (txCtx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${trackingPx}px`;
      }
      txCtx.font = `700 ${fontSize}px ${fontStack}`;
      const measured = txCtx.measureText(label).width;
      if (measured > tw * 0.94 && measured > 0) {
        fontSize = Math.floor(fontSize * ((tw * 0.94) / measured));
        txCtx.font = `700 ${fontSize}px ${fontStack}`;
      }
      txCtx.textAlign = "center";
      txCtx.textBaseline = "middle";

      // Clip black twinkling starfield inside the GaiaSpace. letterforms
      txCtx.globalCompositeOperation = "destination-in";
      txCtx.globalAlpha = 1;
      txCtx.fillStyle = "#ffffff";
      txCtx.fillText(label, tw / 2, th / 2);

      // Draw original lavender-white (#f6e9fe) stroke outline with animated draw-in
      txCtx.globalCompositeOperation = "source-over";
      txCtx.globalAlpha = 1;
      txCtx.lineWidth = Math.max(1.8, Math.min(3, fontSize * 0.022));
      txCtx.strokeStyle = "#f6e9fe";
      txCtx.shadowColor = "rgba(246, 233, 254, 0.45)";
      txCtx.shadowBlur = 10;
      if (rawT < 0.55) {
        const dashProg = rawT / 0.55;
        txCtx.setLineDash([Math.max(8, dashProg * 280), Math.max(0, (1 - dashProg) * 140)]);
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
          ? "PROPULSION LOCKED"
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
          Opening Variation Preview
        </span>
        <h1 className="max-w-3xl text-4xl font-light tracking-tight text-[#ececec] sm:text-6xl">
          Propelling to{" "}
          <span className="text-[#0080c8]">the Beyond</span>
        </h1>
        <p className="mt-4 max-w-xl text-sm text-[#bababd] sm:text-base">
          Reveal complete. This preview demonstrates the combined Manastu-style
          orbital reveal, numeric telemetry loader, revolving cosmic lines,
          spacecraft flyby, and fast-moving warp space inside{" "}
          <span className="text-white">GaiaSpace.</span>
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
        <canvas
          ref={bgCanvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0"
        />

        {/* Centerpiece: fast-moving space inside GaiaSpace. letters */}
        <div className="relative z-10 flex flex-col items-center px-4">
          <div className="mb-2 text-[11px] tracking-[0.22em] text-[#0080c8] uppercase">
            [ MISSION CONTROL // GAIA SPACE ]
          </div>

          <canvas
            ref={textCanvasRef}
            aria-label="GaiaSpace."
            className="max-w-full"
          />

          {/* Numeric loading counter + progress track */}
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
      </div>

      {/* Subtle top-right test controls */}
      <div className="fixed top-4 right-4 z-30 flex flex-wrap items-center gap-2 rounded-full border border-[#28282a] bg-[#0a0b0e]/85 px-3 py-1.5 text-xs text-[#bababd] backdrop-blur-md">
        <span className="rounded-full bg-[#0080c8]/25 px-2.5 py-1 text-white">
          V1 Spaceship
        </span>
        <Link
          href="/loader-preview-v2"
          className="rounded-full px-2.5 py-1 transition hover:bg-white/10"
        >
          V2 Satellite
        </Link>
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
          onClick={() =>
            setSpeedMultiplier((s) => (s === 1 ? 0.5 : 1))
          }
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
