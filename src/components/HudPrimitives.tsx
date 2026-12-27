import type { ReactNode } from 'react';

export function ReticleFrame() {
  return (
    <div className="pointer-events-none fixed inset-0 z-30 hidden sm:block" aria-hidden="true">
      <div className="hud-reticle absolute left-5 top-20">+</div>
      <div className="hud-reticle absolute right-5 top-20">+</div>
      <div className="hud-reticle absolute left-5 top-1/2 -translate-y-1/2">+</div>
      <div className="hud-reticle absolute right-5 top-1/2 -translate-y-1/2">+</div>
      <div className="hud-reticle absolute bottom-5 left-5">+</div>
      <div className="hud-reticle absolute bottom-5 right-5">+</div>
      {/* Subtle outer secondary dimmed reticles matching frame_10.jpg */}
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

export function StatCard({
  label,
  value,
  delta,
  sublabel,
  accent = false,
  icon,
}: {
  label: string;
  value: string;
  delta?: string;
  sublabel?: string;
  accent?: boolean;
  icon?: ReactNode;
}) {
  return (
    <div
      className={`rounded-lg p-4 sm:p-5 transition-all duration-200 ${
        accent
          ? 'hud-panel-crimson noid-top-stripe'
          : 'hud-panel hud-panel-interactive'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#8c909e]">
          {label}
        </span>
        {icon && (
          <span
            className={`flex h-7 w-7 items-center justify-center rounded border ${
              accent
                ? 'border-[#ff1e2d]/45 bg-[#ff1e2d]/15 text-[#ff3b49]'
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
      {sublabel && (
        <p className="mt-1.5 font-mono text-[10px] tracking-[0.1em] uppercase text-[#6e727f]">
          {sublabel}
        </p>
      )}
    </div>
  );
}
