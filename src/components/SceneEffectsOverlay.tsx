import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import type { CampaignTheme, SceneEffects } from '../types/vtt';
import { getSceneEffects, sanitizeSceneEffects } from '../lib/themes';

interface SceneEffectsStageProps {
  theme?: CampaignTheme | null;
  effects?: SceneEffects | null;
  sceneEffects?: SceneEffects | null;
  shakePulseMs?: number;
  className?: string;
  children: ReactNode;
}

function playSynthesizedThunder(intensity: number) {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const duration = 2.4;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.03 * white) / 1.03;
      const env = Math.pow(1 - i / bufferSize, 1.7);
      data[i] = lastOut * 3.2 * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(155, now);
    lowpass.frequency.exponentialRampToValueAtTime(48, now + duration);

    const gain = ctx.createGain();
    const vol = Math.min(0.28, Math.max(0.05, (intensity / 100) * 0.24));
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, Math.ceil(duration * 1000) + 200);
  } catch {
    // Ignore autoplay restriction
  }
}

export function buildColorFilterCss(fx: SceneEffects): string {
  const parts: string[] = [];

  if (fx.colorFilter === 'sepia') {
    parts.push('sepia(0.68)');
  } else if (fx.colorFilter === 'noir') {
    parts.push('grayscale(0.88)');
  } else if (fx.colorFilter === 'cold') {
    parts.push('hue-rotate(175deg) saturate(0.78)');
  } else if (fx.colorFilter === 'warm') {
    parts.push('sepia(0.28) saturate(1.18)');
  } else if (fx.colorFilter === 'high_contrast') {
    parts.push('contrast(1.22)');
  } else if (fx.colorFilter === 'night_vision') {
    parts.push('sepia(1) hue-rotate(72deg) saturate(2.5) contrast(1.22) brightness(0.95)');
  } else if (fx.colorFilter === 'thermal') {
    parts.push('invert(0.88) hue-rotate(175deg) saturate(2.6) contrast(1.32)');
  }

  if ((fx.nightVision || 0) > 0 && fx.colorFilter !== 'night_vision') {
    const nv = (fx.nightVision || 0) / 100;
    parts.push(
      `sepia(${(nv * 0.85).toFixed(2)}) hue-rotate(${Math.round(nv * 72)}deg) saturate(${(1 + nv * 1.4).toFixed(2)})`
    );
  }

  if ((fx.flashbackBlur || 0) > 0 && fx.colorFilter === 'none') {
    const fb = (fx.flashbackBlur || 0) / 100;
    parts.push(`sepia(${(fb * 0.52).toFixed(2)})`);
  }

  // PanicHeartbeat progressively drains saturation
  const panicLoss = ((fx.panicHeartbeat || 0) / 100) * 45;
  const effectiveSat = Math.max(0, fx.saturation - panicLoss);

  if (Math.round(effectiveSat) !== 100) {
    parts.push(`saturate(${(effectiveSat / 100).toFixed(2)})`);
  }
  if (fx.contrast !== 100) {
    parts.push(`contrast(${(fx.contrast / 100).toFixed(2)})`);
  }
  if ((fx.bloom || 0) > 0) {
    const b = (fx.bloom || 0) / 100;
    parts.push(`brightness(${(1 + b * 0.12).toFixed(2)})`);
  }

  return parts.join(' ');
}

interface CanvasParticle {
  kind: 'dust' | 'rain' | 'splash' | 'ember';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  life: number;
  maxLife: number;
}

export function SceneEffectsStage({
  theme,
  effects,
  sceneEffects,
  shakePulseMs,
  className = '',
  children,
}: SceneEffectsStageProps) {
  const fx = useMemo(
    () =>
      sceneEffects
        ? sanitizeSceneEffects(sceneEffects)
        : effects
          ? sanitizeSceneEffects(effects)
          : getSceneEffects(theme, sceneEffects),
    [theme, effects, sceneEffects]
  );
  const filterUid = useId().replace(/:/g, '');
  const warpFilterId = `vtt_warp_${filterUid}`;

  const [burstActive, setBurstActive] = useState(false);
  const [lightningFlash, setLightningFlash] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!shakePulseMs) return;
    if (Date.now() - shakePulseMs > 4000) return;
    setBurstActive(true);
    const t = window.setTimeout(() => setBurstActive(false), 750);
    return () => window.clearTimeout(t);
  }, [shakePulseMs]);

  // Lightning Storm random flash + camera jolt + subtle thunder
  useEffect(() => {
    const stormLevel = fx.lightningStorm || 0;
    if (stormLevel <= 0) {
      setLightningFlash(0);
      return;
    }
    let cancelled = false;
    let timerId: number;

    const scheduleNextStrike = () => {
      // Higher stormLevel = more frequent lightning (between 3.5s and 14s)
      const minDelay = Math.max(2800, 9500 - stormLevel * 65);
      const maxDelay = Math.max(5500, 16500 - stormLevel * 95);
      const delay = minDelay + Math.random() * (maxDelay - minDelay);

      timerId = window.setTimeout(() => {
        if (cancelled) return;
        const peak = 0.35 + (stormLevel / 100) * 0.55;
        setLightningFlash(peak);
        setBurstActive(true);
        playSynthesizedThunder(stormLevel);

        // Double flicker like real lightning
        window.setTimeout(() => {
          if (!cancelled) setLightningFlash(peak * 0.3);
        }, 90);
        window.setTimeout(() => {
          if (!cancelled) setLightningFlash(peak * 0.85);
        }, 170);
        window.setTimeout(() => {
          if (!cancelled) {
            setLightningFlash(0);
            setBurstActive(false);
          }
        }, 390);

        scheduleNextStrike();
      }, delay);
    };

    scheduleNextStrike();
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [fx.lightningStorm]);

  // Layer 2: Unified Lightweight HTML5 Canvas Weather & Particle Engine
  const hasCanvasParticles =
    (fx.dustSpores || 0) > 0 ||
    (fx.rainDrops || 0) > 0 ||
    (fx.embers || 0) > 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !hasCanvasParticles) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = canvas.clientWidth || 960);
    let height = (canvas.height = canvas.clientHeight || 540);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.clientWidth || 960;
      height = canvas.height = canvas.clientHeight || 540;
    };
    window.addEventListener('resize', handleResize);

    const dustCount = Math.round(((fx.dustSpores || 0) / 100) * 55);
    const rainCount = Math.round(((fx.rainDrops || 0) / 100) * 95);
    const splashCount = Math.round(((fx.rainDrops || 0) / 100) * 18);
    const emberCount = Math.round(((fx.embers || 0) / 100) * 52);

    const particles: CanvasParticle[] = [];

    for (let i = 0; i < dustCount; i++) {
      particles.push({
        kind: 'dust',
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28,
        vy: -0.12 - Math.random() * 0.25,
        size: 1.1 + Math.random() * 2.2,
        alpha: 0.2 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        life: Math.random() * 100,
        maxLife: 100,
      });
    }

    for (let i = 0; i < rainCount; i++) {
      particles.push({
        kind: 'rain',
        x: Math.random() * width,
        y: Math.random() * height,
        vx: -2.2 - Math.random() * 1.4,
        vy: 13 + Math.random() * 7,
        size: 14 + Math.random() * 14,
        alpha: 0.18 + Math.random() * 0.34,
        phase: 0,
        life: 0,
        maxLife: 100,
      });
    }

    for (let i = 0; i < splashCount; i++) {
      particles.push({
        kind: 'splash',
        x: Math.random() * width,
        y: Math.random() * height,
        vx: 0,
        vy: 0.08 + Math.random() * 0.14,
        size: 2.5 + Math.random() * 5.5,
        alpha: 0.15 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
        life: Math.random() * 180,
        maxLife: 180,
      });
    }

    for (let i = 0; i < emberCount; i++) {
      particles.push({
        kind: 'ember',
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.65,
        vy: -0.7 - Math.random() * 1.45,
        size: 1.4 + Math.random() * 2.8,
        alpha: 0.45 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        life: Math.random() * 120,
        maxLife: 120,
      });
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.phase += 0.03;

        if (p.kind === 'dust') {
          p.x += p.vx + Math.sin(p.phase) * 0.18;
          p.y += p.vy;
          if (p.y < -10) p.y = height + 10;
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;

          const pulse = 0.65 + 0.35 * Math.sin(p.phase * 1.3);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(244, 232, 198, ${(p.alpha * pulse).toFixed(3)})`;
          ctx.fill();
        } else if (p.kind === 'rain') {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y > height + 20) {
            p.y = -20;
            p.x = Math.random() * (width + 120);
          }
          if (p.x < -30) {
            p.x = width + 20;
          }
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 1.15, p.y + p.size);
          ctx.strokeStyle = `rgba(186, 218, 255, ${p.alpha.toFixed(3)})`;
          ctx.lineWidth = 1.15;
          ctx.stroke();
        } else if (p.kind === 'splash') {
          // Lens water droplet that slowly beads and fades
          p.y += p.vy;
          p.life += 1;
          if (p.life >= p.maxLife || p.y > height + 10) {
            p.x = Math.random() * width;
            p.y = Math.random() * height;
            p.life = 0;
          }
          const lifeRatio = Math.sin((p.life / p.maxLife) * Math.PI);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(210, 235, 255, ${(p.alpha * lifeRatio).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        } else if (p.kind === 'ember') {
          p.x += p.vx + Math.sin(p.phase * 1.8) * 0.45;
          p.y += p.vy;
          if (p.y < -12) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          const flicker = 0.6 + 0.4 * Math.sin(p.phase * 3);
          const grad = ctx.createRadialGradient(
            p.x,
            p.y,
            0.2,
            p.x,
            p.y,
            p.size * 2.4
          );
          grad.addColorStop(0, `rgba(255, 230, 140, ${(p.alpha * flicker).toFixed(3)})`);
          grad.addColorStop(0.5, `rgba(249, 115, 22, ${(p.alpha * 0.8 * flicker).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(220, 38, 38, 0)');
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 2.4, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();
        }
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [hasCanvasParticles, fx.dustSpores, fx.rainDrops, fx.embers]);

  const baseFilterCss = buildColorFilterCss(fx);
  const heatHazeVal = fx.heatHaze || 0;
  const filterCss =
    heatHazeVal > 0
      ? `${baseFilterCss} url(#${warpFilterId})`.trim()
      : baseFilterCss;

  const effectiveShake = burstActive ? Math.max(fx.shake, 85) : fx.shake;
  const shakeDurSec = Math.max(0.14, 0.58 - (effectiveShake / 100) * 0.42);

  const chromAb = Math.max(
    fx.chromaticAberration || 0,
    Math.round((fx.glitch || 0) * 0.65)
  );
  const letterboxPct = ((fx.letterbox || 0) / 100) * 11.5; // up to 11.5% top and bottom

  return (
    <div
      className={`relative overflow-hidden ${className} ${
        effectiveShake > 0 ? 'vtt-fx-shake-stage' : ''
      }`}
      style={{
        filter: filterCss || undefined,
        ['--vtt-shake-amp' as string]: `${((effectiveShake / 100) * 6.5).toFixed(2)}px`,
        ['--vtt-shake-dur' as string]: `${shakeDurSec.toFixed(2)}s`,
      }}
    >
      {/* Inline SVG Filter for Heat Haze / Liquid Hallucination Warp */}
      {heatHazeVal > 0 && (
        <svg
          className="pointer-events-none absolute w-0 h-0"
          aria-hidden="true"
        >
          <defs>
            <filter id={warpFilterId} x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence
                type="turbulence"
                baseFrequency="0.012 0.025"
                numOctaves="2"
                result="warpNoise"
              >
                <animate
                  attributeName="baseFrequency"
                  dur="7s"
                  values="0.012 0.025;0.018 0.035;0.012 0.025"
                  repeatCount="indefinite"
                />
              </feTurbulence>
              <feDisplacementMap
                in="SourceGraphic"
                in2="warpNoise"
                scale={Math.round((heatHazeVal / 100) * 26)}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}

      {/* Stage Content (wrapped in Heartbeat Pulse if Panic is active) */}
      <div
        className={`w-full h-full ${
          (fx.panicHeartbeat || 0) > 0 ? 'vtt-fx-heartbeat-stage' : ''
        }`}
        style={
          (fx.panicHeartbeat || 0) > 0
            ? {
                ['--vtt-heartbeat-scale' as string]: (
                  1 +
                  ((fx.panicHeartbeat || 0) / 100) * 0.028
                ).toFixed(4),
              }
            : undefined
        }
      >
        {children}
      </div>

      {/* LAYER 2: Lightweight HTML5 Canvas Weather Particles (Dust, Rain, Embers) */}
      {hasCanvasParticles && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[31] w-full h-full"
        />
      )}

      {/* LAYER 2: Ground Fog / Parallax Rolling Mist */}
      {(fx.groundFog || 0) > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[31] vtt-fx-ground-fog"
          style={{
            opacity: Math.min(0.82, ((fx.groundFog || 0) / 100) * 0.78),
          }}
        />
      )}

      {/* LAYER 1: Bloom / Soft Halation Diffusion */}
      {(fx.bloom || 0) > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[32]"
          style={{
            opacity: ((fx.bloom || 0) / 100) * 0.55,
            background:
              'radial-gradient(circle at 50% 42%, rgba(255, 245, 220, 0.26) 0%, rgba(255, 195, 130, 0.10) 48%, rgba(0, 0, 0, 0) 80%)',
            mixBlendMode: 'screen',
          }}
        />
      )}

      {/* LAYER 1: Dark Lens Vignette + Panic Tunnel Vision */}
      {(fx.vignette > 0 || (fx.panicHeartbeat || 0) > 0) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[32]"
          style={{
            opacity: Math.min(
              0.96,
              (fx.vignette / 100) * 0.85 + ((fx.panicHeartbeat || 0) / 100) * 0.55
            ),
            background:
              (fx.panicHeartbeat || 0) > 25
                ? 'radial-gradient(circle at center, rgba(0,0,0,0) 24%, rgba(0,0,0,0.68) 65%, rgba(0,0,0,0.96) 100%)'
                : 'radial-gradient(circle at center, rgba(0,0,0,0) 38%, rgba(0,0,0,0.55) 76%, rgba(0,0,0,0.92) 100%)',
          }}
        />
      )}

      {/* LAYER 3: Flashback Peripheral Dream Blur */}
      {(fx.flashbackBlur || 0) > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[32]"
          style={{
            opacity: Math.min(0.95, (fx.flashbackBlur || 0) / 100),
            backdropFilter: `blur(${(((fx.flashbackBlur || 0) / 100) * 6).toFixed(1)}px)`,
            WebkitBackdropFilter: `blur(${(((fx.flashbackBlur || 0) / 100) * 6).toFixed(1)}px)`,
            maskImage:
              'radial-gradient(circle at center, transparent 36%, black 86%)',
            WebkitMaskImage:
              'radial-gradient(circle at center, transparent 36%, black 86%)',
          }}
        />
      )}

      {/* LAYER 1 & 3: Blood / Danger Crimson Pulsing Border */}
      {fx.bloodDanger > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[33] vtt-fx-blood"
          style={{
            ['--vtt-blood-opacity' as string]: ((fx.bloodDanger / 100) * 0.88).toFixed(2),
          }}
        />
      )}

      {/* LAYER 3: Tactical Night Vision HUD Overlay */}
      {((fx.nightVision || 0) > 0 || fx.colorFilter === 'night_vision') && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[33]"
          style={{
            opacity:
              fx.colorFilter === 'night_vision'
                ? 0.48
                : ((fx.nightVision || 0) / 100) * 0.45,
            background:
              'radial-gradient(circle at center, rgba(16, 185, 129, 0.08) 0%, rgba(6, 78, 59, 0.35) 75%, rgba(0, 0, 0, 0.85) 100%)',
          }}
        />
      )}

      {/* LAYER 1: Analog Film Grain / Static Noise Overlay */}
      {fx.noise > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[34] vtt-fx-noise"
          style={{
            opacity: (fx.noise / 100) * 0.38,
          }}
        />
      )}

      {/* LAYER 1: CRT Scanlines & Phosphor Tube Curvature */}
      {fx.crt > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[35] vtt-fx-crt"
          style={{
            opacity: (fx.crt / 100) * 0.88,
          }}
        />
      )}

      {/* LAYER 1: Chromatic Aberration (RGB Split) & VHS Glitch Bands */}
      {(chromAb > 0 || fx.glitch > 0) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[36] vtt-fx-glitch"
          style={{
            opacity: Math.max((chromAb / 100) * 0.85, (fx.glitch / 100) * 0.85),
            boxShadow:
              chromAb > 0
                ? `inset ${Math.round((chromAb / 100) * 7)}px 0 ${Math.round((chromAb / 100) * 14)}px rgba(255, 0, 80, 0.28), inset -${Math.round((chromAb / 100) * 7)}px 0 ${Math.round((chromAb / 100) * 14)}px rgba(0, 230, 255, 0.28)`
                : undefined,
          }}
        />
      )}

      {/* LAYER 2: Lightning Storm Flash Overlay */}
      {lightningFlash > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[37] transition-opacity duration-75"
          style={{
            opacity: lightningFlash,
            background:
              'radial-gradient(circle at 50% 20%, rgba(240, 249, 255, 0.95), rgba(186, 230, 253, 0.55) 60%, rgba(56, 189, 248, 0.25) 100%)',
            mixBlendMode: 'screen',
          }}
        />
      )}

      {/* LAYER 1: Cinematic Letterbox 2.39:1 Widescreen Bars */}
      {letterboxPct > 0.2 && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 z-[38] bg-black transition-all duration-300"
            style={{ height: `${letterboxPct.toFixed(2)}%` }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 inset-x-0 z-[38] bg-black transition-all duration-300"
            style={{ height: `${letterboxPct.toFixed(2)}%` }}
          />
        </>
      )}
    </div>
  );
}
