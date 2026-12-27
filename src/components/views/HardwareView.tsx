import { Lock, MapPin, QrCode, Radio, ShieldCheck, Unlock } from 'lucide-react';
import { CARD_FINISHES } from '../../data/orbitData';
import { noidAudio } from '../../lib/audio';
import type { HardwareCardUnit } from '../../types/orbit';
import { SectionEyebrow, StatusBadge } from '../HudPrimitives';

interface HardwareViewProps {
  units: HardwareCardUnit[];
  onToggleLock: (id: string) => void;
  onNotify: (msg: string) => void;
}

export function HardwareView({
  units,
  onToggleLock,
  onNotify,
}: HardwareViewProps) {
  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <SectionEyebrow>FLEET // HARDWARE & DROPS</SectionEyebrow>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Smart Cards & WAVE 01 Drops<span className="noid-dot">.</span>
          </h1>
          <p className="mt-1 font-mono text-xs text-[#8b8f9e]">
            Remote NFC security lock, encrypted handshake status & exclusive NOID drop transmissions
          </p>
        </div>

        <StatusBadge label={`${units.filter((u) => u.status === 'ACTIVE').length} ACTIVE CARDS`} tone="emerald" />
      </div>

      {/* Hardware Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {units.map((unit) => {
          const finish = CARD_FINISHES[unit.finish];
          const isLocked = unit.status === 'LOCKED';
          const isTransit = unit.status === 'IN TRANSIT';

          return (
            <article
              key={unit.id}
              className={`rounded-xl p-5 transition ${
                isLocked ? 'hud-panel opacity-85' : 'hud-panel-crimson noid-top-stripe'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="h-11 w-16 rounded-md border border-white/20 shadow-lg flex items-end justify-between p-1.5"
                    style={{ background: finish.swatch }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#ff1e2d]" />
                    <span className="font-mono text-[7px] font-bold text-white/85">NOID.</span>
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-white">{unit.label}</h2>
                    <div className="font-mono text-[10px] tracking-[0.14em] text-[#ff5a66]">
                      {unit.edition}
                    </div>
                  </div>
                </div>
                <StatusBadge
                  label={unit.status}
                  tone={isLocked ? 'muted' : isTransit ? 'amber' : 'emerald'}
                />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-lg border border-white/8 bg-[#07070b]/80 p-3.5 font-mono text-[10px]">
                <div className="min-w-0">
                  <div className="uppercase text-[#6e727f]">Serial ID</div>
                  <div className="mt-0.5 truncate text-white">{unit.serial}</div>
                </div>
                <div className="min-w-0">
                  <div className="uppercase text-[#6e727f]">Total Taps</div>
                  <div className="mt-0.5 text-white font-display text-sm">
                    {unit.totalTaps.toLocaleString()}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="uppercase text-[#6e727f]">Security Chip</div>
                  <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[#c7c9d1]">
                    <ShieldCheck className="h-3 w-3 shrink-0 text-[#ff3b49]" />
                    <span className="truncate">{unit.batteryOrChip}</span>
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="uppercase text-[#6e727f]">Last Signal</div>
                  <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[#c7c9d1]">
                    <MapPin className="h-3 w-3 shrink-0 text-[#ff3b49]" />
                    <span className="truncate">
                      {unit.lastLocation} · {unit.lastSeen}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 font-mono text-[10px] text-[#9a9eab]">
                  <span className="inline-flex items-center gap-1">
                    <Radio className={`h-3 w-3 ${unit.nfcEnabled ? 'text-[#ff3b49]' : 'text-[#555]'}`} />
                    NFC {unit.nfcEnabled ? 'ON' : 'OFF'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <QrCode className={`h-3 w-3 ${unit.qrFallback ? 'text-emerald-400' : 'text-[#555]'}`} />
                    QR {unit.qrFallback ? 'ON' : 'OFF'}
                  </span>
                </div>

                {!isTransit && (
                  <button
                    onClick={() => {
                      onToggleLock(unit.id);
                      noidAudio.playClick();
                      onNotify(
                        isLocked
                          ? `Unlocked NFC chip for ${unit.serial}`
                          : `Remote-locked NFC chip for ${unit.serial}`
                      );
                    }}
                    className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase transition cursor-pointer ${
                      isLocked
                        ? 'border-emerald-400/45 bg-emerald-500/12 text-emerald-300 hover:bg-emerald-500/25'
                        : 'border-[#ff1e2d]/45 bg-[#ff1e2d]/12 text-[#ff5a66] hover:bg-[#ff1e2d] hover:text-white'
                    }`}
                  >
                    {isLocked ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                    <span>{isLocked ? 'Unlock Card' : 'Remote Lock'}</span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* WAVE 01 Drop Banner */}
      <section className="hud-panel-crimson rounded-xl p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between dot-matrix-red-bg">
        <div>
          <SectionEyebrow>UPCOMING TRANSMISSION // 01 JAN 2027</SectionEyebrow>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-wide text-white">
            WAVE 01 — <span className="text-[#ff3b49] text-crimson-glow">ORBITAL LOCK</span>
          </h2>
          <p className="mt-1 text-sm text-[#b8bcc9] max-w-xl">
            Grade-5 aerospace titanium and Ghost Chrome serialized drops engineered by NOID® / TEQDESK. Crew members receive priority allocation before public launch.
          </p>
        </div>

        <button
          onClick={() => {
            noidAudio.playNfcTap();
            onNotify('Priority slot reserved · WAVE 01 waitlist confirmed');
          }}
          className="shrink-0 rounded-md border border-[#ff1e2d] bg-[#ff1e2d] px-5 py-3 font-mono text-xs font-medium tracking-[0.16em] uppercase text-white shadow-[0_0_28px_rgba(255,30,45,0.45)] transition hover:bg-[#ff3b49] cursor-pointer"
        >
          Reserve Priority Slot
        </button>
      </section>
    </div>
  );
}
