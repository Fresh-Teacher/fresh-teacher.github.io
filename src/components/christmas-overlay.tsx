import { useEffect, useRef, useState } from 'react';
import { getCelebration, type Celebration } from '@/lib/seasonal';
import { useSeasonalEnabled } from '@/lib/seasonal-preference';

// Christmas artwork adapted from Init HTML's MIT-licensed Init Seasonal v1.0.0,
// the decoration used by munowatch.com. Only lights, crystals and snowdots.
const bulbColors = ['#ff4d4d', '#ffd54a', '#4caf50', '#40c4ff', '#ff80ab'];

/** Missing device hints preserve the normal mode; known constrained devices get steady artwork. */
export function preferSteadyDecoration(device: { hardwareConcurrency?: number; deviceMemory?: number; connection?: { saveData?: boolean } }) {
  return device.connection?.saveData === true
    || (device.hardwareConcurrency !== undefined && device.hardwareConcurrency <= 4)
    || (device.deviceMemory !== undefined && device.deviceMemory <= 2);
}

function decorationSprite(size: number, pad: number, draw: (ctx: CanvasRenderingContext2D, radius: number) => void) {
  const canvas = document.createElement('canvas');
  const width = size + 2 * Math.ceil(size * pad);
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = canvas.height = Math.ceil(width * ratio);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(ratio, 0, 0, ratio, width / 2 * ratio, width / 2 * ratio);
    draw(ctx, size / 2);
  }
  return { canvas, width };
}

function crystalSprite() {
  return decorationSprite(26, 0.15, (ctx, radius) => {
    const arm = 0.92 * radius;
    ctx.shadowColor = 'rgba(140,190,255,0.85)';
    ctx.shadowBlur = 0.3 * radius;
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1, 0.1 * radius);
    for (let branch = 0; branch < 6; branch++) {
      ctx.save();
      ctx.rotate(Math.PI / 3 * branch);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(0, -arm);
      ctx.moveTo(0, -0.42 * arm); ctx.lineTo(-0.24 * arm, -0.64 * arm);
      ctx.moveTo(0, -0.42 * arm); ctx.lineTo(0.24 * arm, -0.64 * arm);
      ctx.moveTo(0, -0.7 * arm); ctx.lineTo(-0.15 * arm, -0.86 * arm);
      ctx.moveTo(0, -0.7 * arm); ctx.lineTo(0.15 * arm, -0.86 * arm);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, 0.14 * radius, 0, Math.PI * 2); ctx.fill();
  });
}

function snowdotSprite() {
  return decorationSprite(Math.round(26 * 0.35), 0, (ctx, radius) => {
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.45, 'rgba(255,255,255,0.95)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
  });
}

function bulbSprite(color: string, scale: number) {
  return decorationSprite(Math.round(34 * scale), 0.1, (ctx, radius) => {
    const glow = ctx.createRadialGradient(0, 0.15 * radius, 0, 0, 0.15 * radius, radius);
    glow.addColorStop(0, color); glow.addColorStop(0.25, color);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0.15 * radius, radius, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(-0.1 * radius, -0.42 * radius, 0.2 * radius, 0.2 * radius);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(0, 0.08 * radius, 0.17 * radius, 0.27 * radius, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.ellipse(-0.05 * radius, 0, 0.05 * radius, 0.1 * radius, 0, 0, Math.PI * 2); ctx.fill();
  });
}

/** Self-contained decoration: no remote scripts, images or media requests. */
export function SeasonalOverlay() {
  const enabled = useSeasonalEnabled();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState<Celebration | null>(null);
  const [reducedMotion, setReducedMotion] = useState(true);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection;
    const updateMotion = () => setReducedMotion(motion.matches || preferSteadyDecoration(navigator));
    const updateSeason = () => setActive(getCelebration(new Date()));
    updateSeason();
    updateMotion();
    motion.addEventListener('change', updateMotion);
    connection?.addEventListener('change', updateMotion);
    const timer = window.setInterval(updateSeason, 60_000);
    return () => {
      window.clearInterval(timer);
      motion.removeEventListener('change', updateMotion);
      connection?.removeEventListener('change', updateMotion);
    };
  }, []);

  useEffect(() => {
    if (!active || !enabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const eid = active !== 'christmas';
    let width = 0;
    let height = 0;
    let frame = 0;
    let previous = 0;
    let elapsed = 0;
    let lightScale = 1;
    let lightSprites: ReturnType<typeof bulbSprite>[] = [];
    let wire: ReturnType<typeof decorationSprite> | null = null;
    let bulbs: { x: number; y: number; phase: number; speed: number }[] = [];
    const snowSprites = !eid && !reducedMotion ? [crystalSprite(), snowdotSprite()] : [];
    let flakes: { x: number; y: number; size: number; speed: number; phase: number; crystal: boolean; rotation: number; spin: number; alpha: number; swing: number }[] = [];
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (!eid) {
        lightScale = Math.max(0.6, Math.min(1, width / 1200));
        const span = Math.max(220, Math.min(420, width / 4));
        const wireY = (x: number) => 4 + 22 * lightScale * Math.sin(Math.PI * ((x % span) / span));
        const wireCanvas = document.createElement('canvas');
        wireCanvas.width = Math.ceil(width * ratio);
        wireCanvas.height = Math.ceil((22 * lightScale + 40) * ratio);
        const wireCtx = wireCanvas.getContext('2d');
        if (wireCtx) {
          wireCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
          wireCtx.strokeStyle = 'rgba(40,50,40,0.85)';
          wireCtx.lineWidth = 1.6;
          wireCtx.beginPath();
          for (let x = 0; x <= width; x += 4) {
            if (x === 0) wireCtx.moveTo(x, wireY(x)); else wireCtx.lineTo(x, wireY(x));
          }
          wireCtx.stroke();
        }
        wire = { canvas: wireCanvas, width };
        lightSprites = bulbColors.map(color => bulbSprite(color, lightScale));
        bulbs = [];
        for (let x = 23 * lightScale; x < width; x += 46 * lightScale) {
          bulbs.push({ x, y: wireY(x) + 6 * lightScale, phase: Math.random() * Math.PI * 2, speed: 1.2 + Math.random() * 1.8 });
        }
      }
      const count = eid ? Math.min(32, Math.round(width / 30)) : Math.max(6, Math.round(56 * Math.max(0.35, Math.min(1, width * height / 1_296_000))));
      flakes = Array.from({ length: reducedMotion ? 0 : count }, () => ({
        x: Math.random() * width, y: Math.random() * height,
        size: eid ? 1.5 + Math.random() * 3 : 0.6 + Math.random() * 0.4,
        speed: eid ? 14 + Math.random() * 24 : 35 + Math.random() * 35,
        phase: Math.random() * Math.PI * 2, crystal: Math.random() < 4 / 11,
        rotation: Math.random() * Math.PI * 2, spin: Math.random() * 1.8 - 0.9,
        alpha: 0.9 * (0.75 + Math.random() * 0.25), swing: 12 + Math.random() * 22,
      }));
      draw(0);
    };
    const draw = (delta: number) => {
      ctx.clearRect(0, 0, width, height);
      // Measure the real plank so the lights follow every section and viewport.
      const barElement = Array.from(document.querySelectorAll<HTMLElement>('.wooden-top-bar'))
        .find(element => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.bottom > 0 && rect.top < height;
        });
      if (barElement) {
        const bar = barElement.getBoundingClientRect();
        if (!eid && wire) {
          // Lift the tie points onto the plank while keeping the rounded swags below it.
          // Sprites and wire are cached at resize, not redrawn for every frame.
          const wireTop = bar.bottom - 10 * lightScale;
          ctx.globalAlpha = 0.9;
          ctx.drawImage(wire.canvas, bar.left, wireTop, width, 22 * lightScale + 40);
          const span = Math.max(220, Math.min(420, width / 4));
          ctx.fillStyle = '#706454';
          ctx.strokeStyle = '#e2d3b8';
          ctx.lineWidth = 0.8;
          for (let x = 0; x <= bar.width; x += span) {
            ctx.beginPath();
            ctx.arc(bar.left + x, wireTop + 4, 2 * lightScale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          bulbs.forEach((bulb, index) => {
            const sprite = lightSprites[index % lightSprites.length];
            if (!sprite) return;
            ctx.globalAlpha = reducedMotion ? 0.9 : 0.9 * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * bulb.speed + bulb.phase)));
            ctx.drawImage(sprite.canvas, bar.left + bulb.x - sprite.width / 2, wireTop + bulb.y - sprite.width / 2, sprite.width, sprite.width);
          });
        } else {
        const sloganElement = barElement.querySelector<HTMLElement>('.library-brand-caption, .ff-brand-slogan');
        const sloganRange = document.createRange();
        if (sloganElement) sloganRange.selectNodeContents(sloganElement);
        // Measure lettering, not the wide rotated brand container.
        const slogan = sloganElement ? sloganRange.getBoundingClientRect() : undefined;
        // Leave room for the shallow drape and the bulbs below the lettering.
        const baseline = slogan && slogan.height > 0 ? slogan.bottom + 3 : bar.bottom - 20;
        const lightScale = Math.max(0, Math.min(1, (bar.bottom - baseline - 1) / 18.5));
        const start = bar.left;
        const end = bar.right;
        const wireY = (x: number) => baseline + Math.sin(((x - start) / 150) * Math.PI) ** 2 * 4 * lightScale;
        // Keep the decoration and its glow on the wood, clear of page content.
        ctx.save();
        ctx.beginPath();
        ctx.rect(bar.left, bar.top, bar.width, bar.height);
        ctx.clip();
        ctx.strokeStyle = eid ? '#b38b42' : '#284435';
        ctx.lineWidth = 1.5;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = 3;
        ctx.shadowOffsetY = 2;
        ctx.beginPath();
        for (let x = start; x <= end; x += 2) {
          if (x === start) ctx.moveTo(x, wireY(x));
          else ctx.lineTo(x, wireY(x));
        }
        ctx.stroke();
        // Tiny retaining loops fasten the string to the plank.
        for (let x = start; x < end; x += 150) {
          ctx.beginPath();
          ctx.ellipse(x, baseline, 3, 2, 0, Math.PI, Math.PI * 2);
          ctx.stroke();
        }
        ctx.shadowOffsetY = 0;
        ctx.shadowBlur = 0;
        for (let x = start + 18, i = 0; x < end; x += eid ? 48 : 34, i++) {
          const y = wireY(x);
          const color = eid ? (i % 3 === 0 ? '#52c99b' : '#ffd978') : bulbColors[i % bulbColors.length] ?? '#ffd54a';
          ctx.globalAlpha = reducedMotion ? 0.9 : 0.72 + Math.sin(elapsed * 1.4 + i) * 0.22;
          ctx.fillStyle = '#284435';
          ctx.fillRect(x - 2, y, 4, 5 * lightScale);
          ctx.shadowColor = color;
          ctx.shadowBlur = 12;
          ctx.fillStyle = color;
          if (eid) {
            const center = y + 10 * lightScale;
            if (i % 3 === 1) {
              // Two arcs form a true crescent without painting over the wood.
              ctx.beginPath();
              ctx.arc(x, center, 5 * lightScale, Math.PI * 0.3, Math.PI * 1.7);
              ctx.arc(x + 3 * lightScale, center, 4.5 * lightScale, Math.PI * 1.5, Math.PI * 0.5, true);
              ctx.closePath();
              ctx.fill();
            } else if (i % 3 === 2) {
              ctx.beginPath();
              for (let point = 0; point < 16; point++) {
                const angle = point * Math.PI / 8 - Math.PI / 2;
                const radius = (point % 2 === 0 ? 5 : 2.5) * lightScale;
                const px = x + Math.cos(angle) * radius;
                const py = center + Math.sin(angle) * radius;
                if (point === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
              }
              ctx.closePath();
              ctx.fill();
            } else {
              // Faceted lantern with brass roof, warm window and emerald ribs.
              ctx.beginPath();
              ctx.moveTo(x, y + 4 * lightScale);
              ctx.lineTo(x + 5 * lightScale, y + 7 * lightScale);
              ctx.lineTo(x + 4 * lightScale, y + 13 * lightScale);
              ctx.lineTo(x, y + 16 * lightScale);
              ctx.lineTo(x - 4 * lightScale, y + 13 * lightScale);
              ctx.lineTo(x - 5 * lightScale, y + 7 * lightScale);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#ffe8a3';
              ctx.fillRect(x - 2 * lightScale, y + 8 * lightScale, 4 * lightScale, 5 * lightScale);
            }
            ctx.shadowBlur = 0;
            continue;
          }
          ctx.beginPath();
          ctx.ellipse(x, y + 9 * lightScale, 3.5 * lightScale, 5.5 * lightScale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
        ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      // Reduced motion keeps only steady lights, not a frozen snow curtain.
      if (reducedMotion) return;
      ctx.fillStyle = eid ? '#ffe0a0' : '#ffffff';
      ctx.strokeStyle = eid ? '#ffe0a0' : '#ffffff';
      ctx.lineWidth = 1;
      for (const flake of flakes) {
        if (!eid) {
          flake.y += flake.speed * (0.6 + 0.6 * flake.size) * delta;
          flake.x += Math.sin(elapsed + flake.phase) * flake.swing * delta;
          flake.rotation += flake.crystal ? flake.spin * delta : 0;
          if (flake.y > height + 39) flake.y = -39;
          if (flake.x > width + 78) flake.x = -39;
          if (flake.x < -78) flake.x = width + 39;
          const sprite = snowSprites[flake.crystal ? 0 : 1];
          if (sprite) {
            ctx.save();
            ctx.globalAlpha = flake.alpha;
            ctx.translate(flake.x, flake.y);
            ctx.rotate(flake.rotation);
            const size = sprite.width * flake.size;
            ctx.drawImage(sprite.canvas, -size / 2, -size / 2, size, size);
            ctx.restore();
          }
          continue;
        }
        flake.y += flake.speed * delta * (eid ? 0.35 : 1);
        flake.x += Math.sin(elapsed * 0.6 + flake.phase) * 7 * delta;
        if (flake.y > height + 8) flake.y = -8;
        if (flake.x > width + 8) flake.x = -8;
        if (flake.x < -8) flake.x = width + 8;
        ctx.globalAlpha = eid ? 0.18 + (Math.sin(elapsed + flake.phase) + 1) * 0.1 : flake.crystal ? 0.65 : 0.4;
        ctx.beginPath();
        if (flake.crystal) {
          for (let branch = 0; branch < (eid ? 2 : 3); branch++) {
            const angle = (branch * Math.PI) / (eid ? 2 : 3);
            const dx = Math.cos(angle) * flake.size;
            const dy = Math.sin(angle) * flake.size;
            ctx.moveTo(flake.x - dx, flake.y - dy);
            ctx.lineTo(flake.x + dx, flake.y + dy);
          }
          ctx.stroke();
        } else {
          ctx.arc(flake.x, flake.y, flake.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };
    const tick = (time: number) => {
      if (time - previous >= 1000 / 30) {
        const delta = previous ? Math.min((time - previous) / 1000, 0.08) : 0;
        previous = time;
        elapsed += delta;
        draw(delta);
      }
      frame = window.requestAnimationFrame(tick);
    };
    const syncVisibility = () => {
      window.cancelAnimationFrame(frame);
      previous = 0;
      if (!document.hidden && !reducedMotion) frame = window.requestAnimationFrame(tick);
      else draw(0);
    };
    resize();
    syncVisibility();
    const redraw = () => draw(0);
    const observer = new MutationObserver(redraw);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('scroll', redraw, { passive: true, capture: true });
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', redraw, true);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, [active, reducedMotion, enabled]);

  if (!active || !enabled) return null;
  return <canvas ref={canvasRef} className="christmas-canvas" data-testid="christmas-decoration" data-celebration={active} aria-hidden="true" />;
}

export const ChristmasOverlay = SeasonalOverlay;
