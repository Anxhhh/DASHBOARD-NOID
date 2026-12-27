import { useRef, type PointerEvent, type ReactNode } from 'react';

export function ReticleFrame() {
  return (
    <div className="pointer-events-none fixed inset-0 z-30 hidden sm:block" aria-hidden="true">
      <div className="hud-reticle absolute left-5 top-20">+</div>
      <div className="hud-reticle absolute right-5 top-20">+</div>
      <div className="hud-reticle absolute left-5 top-1/2 -translate-y-1/2">+</div>
      <div className="hud-reticle absolute right-5 top-1/2 -translate-y-1/2">+</div>
      <div className="hud-reticle absolute bottom-5 left-5">+</div>
      <div className="hud-reticle absolute bottom-5 right-5">+</div>
      <div className="hud-reticle absolute left-14 top-32 opacity-30">+</div>
      <div className="hud-reticle absolute right-14 top-32 opacity-30">+</div>
      <div className="hud-reticle absolute bottom-20 left-14 opacity-30">+</div>
      <div className="hud-reticle absolute bottom-20 right-14 opacity-30">+</div>
    </div>
  );
}

export function NoidWordmark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const cls =
    size === 'lg'
      ? 'text-3xl sm:text-4xl'
      : size === 'sm'
        ? 'text-lg'
        : 'text-xl';
  return (
    <span className={`inline-flex items-baseline font-sans leading-none select-none ${cls}`}>
      <span className="noid-wordmark">NOID</span>
      <span className="noid-dot ml-[1px] font-bold">.</span>
    </span>
  );
}

export function SectionEyebrow({
  children,
  dot = true,
  className = '',
}: {
  children: ReactNode;
  dot?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.2em] uppercase text-[#ff3b49] ${className}`}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-[1px] bg-[#ff1e2d] animate-beacon" />}
      <span>{children}</span>
    </div>
  );
}

export function StatusBadge({
  label,
  tone = 'crimson',
}: {
  label: string;
  tone?: 'crimson' | 'silver' | 'emerald' | 'amber' | 'muted';
}) {
  const styles: Record<typeof tone, string> = {
    crimson: 'border-[#ff1e2d]/45 bg-[#ff1e2d]/12 text-[#ff5a66]',
    silver: 'border-white/20 bg-white/8 text-[#e4e6ed]',
    emerald: 'border-emerald-400/35 bg-emerald-500/12 text-emerald-300',
    amber: 'border-amber-400/35 bg-amber-500/12 text-amber-300',
    muted: 'border-white/10 bg-white/4 text-[#8c909e]',
  };
  return (
    <span
      className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-[4px] border px-2 py-0.5 font-mono text-[10px] tracking-[0.14em] uppercase ${styles[tone]}`}
    >
      {label}
    </span>
  );
}

export function SignalWaveform({ className = '' }: { className?: string }) {
  return (
    <div className={`inline-flex h-4 items-end gap-[2.5px] ${className}`} aria-hidden="true">
      <span className="w-[2.5px] h-full origin-bottom rounded-full bg-[#ff1e2d] animate-eq-1" />
      <span className="w-[2.5px] h-full origin-bottom rounded-full bg-[#ff3b49] animate-eq-2" />
      <span className="w-[2.5px] h-full origin-bottom rounded-full bg-[#ff1e2d] animate-eq-3" />
      <span className="w-[2.5px] h-full origin-bottom rounded-full bg-[#e4e6ed] animate-eq-4" />
      <span className="w-[2.5px] h-full origin-bottom rounded-full bg-[#ff1e2d] animate-eq-5" />
    </div>
  );
}

export function SpatialCard({
  children,
  className = '',
  intensity = 5.5,
  crimsonGlare = false,
}: {
  children: ReactNode;
  className?: string;
  intensity?: number;
  crimsonGlare?: boolean;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * intensity;
    const ry = (px - 0.5) * intensity;
    el.style.transform = `perspective(950px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(4px)`;
    if (glareRef.current) {
      const gx = (px * 100).toFixed(1);
      const gy = (py * 100).toFixed(1);
      glareRef.current.style.background = crimsonGlare
        ? `radial-gradient(280px circle at ${gx}% ${gy}%, rgba(255,30,45,0.22), transparent 62%)`
        : `radial-gradient(260px circle at ${gx}% ${gy}%, rgba(255,255,255,0.09), transparent 60%)`;
    }
  };

  const handleLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = 'perspective(950px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`spatial-card overflow-hidden ${className}`}
    >
      <div ref={glareRef} className="spatial-glare" aria-hidden="true" />
      {children}
    </div>
  );
}

function MiniSparkline({ points, accent }: { points: number[]; accent: boolean }) {
  const w = 110;
  const h = 28;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = Math.max(1, max - min);
  const coords = points.map((p, i) => {
    const x = (i / Math.max(1, points.length - 1)) * w;
    const y = h - 3 - ((p - min) / range) * (h - 6);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const stroke = accent ? '#ff3b49' : '#c7c9d1';
  const line = coords.join(' ');
  const area = `0,${h} ${line} ${w},${h}`;

  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="overflow-visible">
      <defs>
        <linearGradient id={accent ? 'spRed' : 'spSilver'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity={accent ? 0.42 : 0.22} />
          <stop offset="100%" stopColor={stroke} stopOpacity={0} />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${accent ? 'spRed' : 'spSilver'})`} />
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={line}
      />
    </svg>
  );
}

export function StatCard({
  label,
  value,
  delta,
  sublabel,
  accent = false,
  icon,
  sparkline,
}: {
  label: string;
  value: string;
  delta?: string;
  sublabel?: string;
  accent?: boolean;
  icon?: ReactNode;
  sparkline?: number[];
}) {
  return (
    <SpatialCard
      crimsonGlare={accent}
      intensity={6.5}
      className={`rounded-xl p-4 sm:p-5 ${
        accent
          ? 'hud-panel-crimson noid-top-stripe'
          : 'hud-panel hud-panel-interactive'
      }`}
    >
      <div className="relative z-10">
        <div className="flex items-start justify-between gap-2">
          <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#8c909e]">
            {label}
          </span>
          {icon && (
            <span
              className={`flex h-7 w-7 items-center justify-center rounded border ${
                accent
                  ? 'border-[#ff1e2d]/45 bg-[#ff1e2d]/15 text-[#ff3b49] shadow-[0_0_12px_rgba(255,30,45,0.28)]'
                  : 'border-white/10 bg-white/5 text-[#c7c9d1]'
              }`}
            >
              {icon}
            </span>
          )}
        </div>
        <div className="mt-3 flex items-baseline gap-2.5">
          <span
            className={`font-display text-2xl sm:text-3xl font-semibold tracking-tight ${
              accent ? 'text-[#ff3b49] text-crimson-glow' : 'text-white'
            }`}
          >
            {value}
          </span>
          {delta && (
            <span className="rounded-[3px] border border-[#ff1e2d]/30 bg-[#ff1e2d]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#ff5a66]">
              {delta}
            </span>
          )}
        </div>
        {sparkline && sparkline.length > 1 && (
          <div className="mt-2.5 opacity-90">
            <MiniSparkline points={sparkline} accent={accent} />
          </div>
        )}
        {sublabel && (
          <p className="mt-1.5 font-mono text-[10px] tracking-[0.1em] uppercase text-[#6e727f]">
            {sublabel}
          </p>
        )}
      </div>
    </SpatialCard>
  );
}
