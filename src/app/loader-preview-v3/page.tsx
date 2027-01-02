"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoaderPreviewV3Page() {
  const router = useRouter();
  const [progress, setProgress] = useState(0);
  const [orbitDeg, setOrbitDeg] = useState(-90); // start at 12 o'clock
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
    setOrbitDeg(-90);
    setPhase("loading");
    setRunKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let rafId = 0;
    const TOTAL_MS = 4300;
    const HOLD_AT_100_MS = 260;
    const REVEAL_MS = 750;

    let lastTime = performance.now();
    let virtualElapsed = 0;
    let revealStartedAt = 0;
    let currentPhase: "loading" | "revealing" | "revealed" = "loading";
    let lastReportedPct = -1;

    // Realistic stepped aerospace counter curve similar to reference video
    const easeCounter = (t: number) => {
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      if (t < 0.35) return (t / 0.35) * 0.42;
      if (t < 0.72) return 0.42 + ((t - 0.35) / 0.37) * 0.38;
      if (t < 0.88) return 0.8 + ((t - 0.72) / 0.16) * 0.08;
      return 0.88 + ((t - 0.88) / 0.12) * 0.12;
    };

    const tick = (now: number) => {
      const dt = Math.min(now - lastTime, 50);
      lastTime = now;

      const spd = reduceMotion ? 2 : speedRef.current;
      virtualElapsed += dt * spd;

      const rawT = Math.min(virtualElapsed / TOTAL_MS, 1);
      const pct = Math.min(100, Math.round(easeCounter(rawT) * 100));

      if (pct !== lastReportedPct) {
        lastReportedPct = pct;
        setProgress(pct);
      }

      // Smooth continuous revolution around the circle (starts at -90deg = top 12 o'clock)
      if (!reduceMotion) {
        setOrbitDeg(-90 + (virtualElapsed / 1000) * 68);
      }

      if (
        virtualElapsed >= TOTAL_MS + HOLD_AT_100_MS &&
        currentPhase === "loading"
      ) {
        currentPhase = "revealing";
        setPhase("revealing");
        revealStartedAt = now;
      } else if (
        currentPhase === "revealing" &&
        now - revealStartedAt >= REVEAL_MS
      ) {
        currentPhase = "revealed";
        setPhase("revealed");
        if (autoRedirectRef.current) {
          router.push("/home");
          return;
        }
      }

      if (currentPhase !== "revealed") {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [runKey, router]);

  // Circle radius in px for revolving dot calculation inside 360x360 SVG / container
  const rad = (orbitDeg * Math.PI) / 180;
  const dotXPct = 50 + 50 * Math.cos(rad);
  const dotYPct = 50 + 50 * Math.sin(rad);

  // Fast travel progress (normalized to SVG pathLength="1000") for 2 clockwise + 2 anticlockwise arcs
  const elapsedOrb = orbitDeg + 90;
  const cwOffset1 = -(elapsedOrb * 3.8);
  const cwOffset2 = -(elapsedOrb * 3.1 + 240);
  const ccwOffset1 = elapsedOrb * 3.6 + 120;
  const ccwOffset2 = elapsedOrb * 2.9 + 380;

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#030612] text-[#e0e0e0] select-none">
      {/* Revealed destination preview beneath the loader */}
      <main
        className={`relative z-10 flex min-h-screen flex-col items-center justify-center px-6 text-center transition-all duration-700 ease-out ${
          phase === "revealed"
            ? "scale-100 opacity-100 blur-0"
            : phase === "revealing"
              ? "scale-[0.98] opacity-60 blur-[2px]"
              : "pointer-events-none scale-95 opacity-0 blur-md"
        }`}
      >
        {/* Top-left mark revealed like in reference video */}
        <div className="fixed top-6 left-8 z-20 flex items-center gap-3">
          <img
            src="/icon/GIcon.png"
            alt="GAIA SPACE"
            className="h-9 w-auto opacity-90"
          />
        </div>

        <div className="pointer-events-none absolute bottom-[-55vh] left-1/2 h-[90vh] w-[170vw] max-w-[2200px] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(circle_at_50%_0%,#0d3150_0%,#061624_22%,#000407_62%)] shadow-[0_-10px_120px_rgba(0,128,200,0.45)]" />

        <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#28282a] bg-[#0a0b0e]/80 px-4 py-1 text-xs tracking-[0.16em] text-[#0080c8] uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2dd4bf] shadow-[0_0_8px_#2dd4bf]" />
          Opening Variation V3 — Orbital Reveal
        </span>
        <h1 className="max-w-3xl text-4xl font-light tracking-tight text-[#ececec] sm:text-6xl">
          Propelling to <span className="text-[#0080c8]">the Beyond</span>
        </h1>
        <p className="mt-4 max-w-xl text-sm text-[#bababd] sm:text-base">
          Reveal complete. This V3 loader combines the sweeping orbital tracks,
          center ring with revolving satellite node,{" "}
          <span className="text-white">GAIA SPACE</span> wordmark, numeric
          countdown, and progress bar.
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
        className={`fixed inset-0 z-20 flex items-center justify-center bg-[radial-gradient(ellipse_at_50%_48%,#081024_0%,#030612_60%,#02040a_100%)] transition-all duration-700 ease-in-out ${
          phase === "loading"
            ? "scale-100 opacity-100 blur-0"
            : phase === "revealing"
              ? "scale-105 opacity-0 blur-sm"
              : "pointer-events-none scale-110 opacity-0"
        }`}
      >
        {/* Sweeping thin orbital curves across the backdrop (explicit 100vw/100vh overrides globals.css svg{width:90vw}) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 810"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none fixed top-0 left-0"
          style={{ width: "100vw", height: "100vh" }}
        >
          <defs>
            <radialGradient id="orbitStroke" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.16)" />
              <stop offset="75%" stopColor="rgba(255,255,255,0.24)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.16)" />
            </radialGradient>
          </defs>

          {/* 2 lines moving clockwise along -15° / -9° diagonal ellipses (curves visible inside viewport) */}
          <ellipse
            cx="720"
            cy="405"
            rx="650"
            ry="215"
            transform="rotate(-15 720 405)"
            pathLength={1000}
            fill="none"
            stroke="url(#orbitStroke)"
            strokeWidth="1.25"
            strokeDasharray="780 220"
            strokeDashoffset={cwOffset1}
          />
          <ellipse
            cx="720"
            cy="405"
            rx="585"
            ry="175"
            transform="rotate(-9 720 405)"
            pathLength={1000}
            fill="none"
            stroke="url(#orbitStroke)"
            strokeWidth="1.1"
            strokeDasharray="740 260"
            strokeDashoffset={cwOffset2}
          />

          {/* 2 lines moving anticlockwise along +15° / +9° diagonal ellipses (curves visible inside viewport) */}
          <ellipse
            cx="720"
            cy="405"
            rx="650"
            ry="215"
            transform="rotate(15 720 405)"
            pathLength={1000}
            fill="none"
            stroke="url(#orbitStroke)"
            strokeWidth="1.25"
            strokeDasharray="780 220"
            strokeDashoffset={ccwOffset1}
          />
          <ellipse
            cx="720"
            cy="405"
            rx="585"
            ry="175"
            transform="rotate(9 720 405)"
            pathLength={1000}
            fill="none"
            stroke="url(#orbitStroke)"
            strokeWidth="1.1"
            strokeDasharray="740 260"
            strokeDashoffset={ccwOffset2}
          />
        </svg>

        {/* Center orbital ring + revolving white node + GAIA SPACE stack locked at exact 50vw, 50vh */}
        <div className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          {/* Circular track centered on (50vw, 50vh) */}
          <div className="relative h-[min(360px,82vw)] w-[min(360px,82vw)] rounded-full border border-white/15">
            {/* Revolving white satellite dot on the circle */}
            <span
              aria-hidden="true"
              className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#e2e8f0] shadow-[0_0_12px_2px_rgba(255,255,255,0.65)]"
              style={{
                left: `${dotXPct}%`,
                top: `${dotYPct}%`,
              }}
            />

            {/* Logo anchored dead-center on the circle's horizontal & vertical midpoint */}
            <div className="pointer-events-auto absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <img
                src="/icon/SvgLogo.svg"
                alt="GAIA SPACE"
                className="block w-[min(440px,84vw)] max-w-none drop-shadow-[0_0_24px_rgba(255,255,255,0.12)]"
              />
            </div>

            {/* Tagline, numeric counter, progress bar & label cleanly aligned in lower half */}
            <div className="pointer-events-auto absolute top-[calc(50%+24px)] left-1/2 flex w-full -translate-x-1/2 flex-col items-center text-center">
              <p className="text-[11px] font-light tracking-[0.04em] text-[#b0b8c8] sm:text-xs">
                We benefit Earth from space
              </p>

              {/* Blue numeric counter */}
              <div className="mt-2 text-3xl leading-none font-normal tracking-tight text-[#3382c4] tabular-nums sm:text-[40px]">
                {progress}
              </div>

              {/* Thin horizontal progress bar */}
              <div className="mt-2.5 h-[2px] w-36 overflow-hidden rounded-full bg-white/15 sm:w-44">
                <div
                  className="h-full rounded-full bg-[#e5e7eb] transition-[width] duration-75"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <span className="mt-2 text-[10px] font-light tracking-[0.08em] text-[#7a8496]">
                Loading...
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Top-right preview switcher & replay controls */}
      <div className="fixed top-4 right-4 z-30 flex flex-wrap items-center gap-2 rounded-full border border-[#28282a] bg-[#0a0b0e]/85 px-3 py-1.5 text-xs text-[#bababd] backdrop-blur-md">
        <Link
          href="/loader-preview"
          className="rounded-full px-2.5 py-1 transition hover:bg-white/10"
        >
          V1
        </Link>
        <Link
          href="/loader-preview-v2"
          className="rounded-full px-2.5 py-1 transition hover:bg-white/10"
        >
          V2
        </Link>
        <span className="rounded-full bg-[#0080c8]/25 px-2.5 py-1 text-white">
          V3
        </span>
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
