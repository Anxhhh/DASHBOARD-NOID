import { useState } from 'react';
import { Check, Radio, RefreshCw, Shield, Sliders } from 'lucide-react';
import { CARD_FINISHES } from '../../data/orbitData';
import { noidAudio } from '../../lib/audio';
import type { CardFinishId, OrbitProfile } from '../../types/orbit';
import { SectionEyebrow, StatusBadge } from '../HudPrimitives';
import { NfcCardStudio3D } from '../three/NfcCardStudio3D';

interface CardStudioViewProps {
  profile: OrbitProfile;
  onUpdateProfile: (patch: Partial<OrbitProfile>) => void;
  onNotify: (msg: string) => void;
}

export function CardStudioView({ profile, onUpdateProfile, onNotify }: CardStudioViewProps) {
  const [flipSignal, setFlipSignal] = useState(0);
  const [pulseSignal, setPulseSignal] = useState(0);

  const finishOrder: CardFinishId[] = ['obsidian', 'crimson', 'titanium', 'chrome'];
  const activeFinish = CARD_FINISHES[profile.finish];

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <SectionEyebrow>MY ORBIT // 3D CARD STUDIO</SectionEyebrow>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Smart Metal Card Configurator<span className="noid-dot">.</span>
          </h1>
          <p className="mt-1 font-mono text-xs text-[#8b8f9e]">
            Physically based WebGL studio · Live laser-etched engraving & NTAG424 NFC wave preview
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setFlipSignal((f) => f + 1);
              noidAudio.playClick();
            }}
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-2 rounded border border-white/14 bg-white/5 px-3.5 py-2 font-mono text-[11px] tracking-[0.14em] uppercase text-[#e4e6ed] hover:border-[#ff1e2d]/50 hover:text-white cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" />
            <span>Flip Card</span>
          </button>
          <button
            onClick={() => {
              setPulseSignal((p) => p + 1);
              noidAudio.playNfcTap();
              onNotify('NFC pulse emitted from embedded antenna');
            }}
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-2 rounded border border-[#ff1e2d]/55 bg-[#ff1e2d]/18 px-4 py-2 font-mono text-[11px] font-medium tracking-[0.14em] uppercase text-white hover:bg-[#ff1e2d] hover:shadow-[0_0_24px_rgba(255,30,45,0.45)] cursor-pointer"
          >
            <Radio className="h-3.5 w-3.5 shrink-0 animate-pulse" />
            <span>Test NFC Pulse</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Main Interactive 3D Stage */}
        <section className="hud-panel-crimson noid-top-stripe overflow-hidden rounded-xl xl:col-span-7 flex flex-col">
          <div className="flex items-center justify-between border-b border-white/8 px-5 py-3">
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-[#ff1e2d] animate-beacon" />
              <span className="font-mono text-[11px] tracking-[0.18em] uppercase text-[#f4f4f6]">
                {activeFinish.name}
              </span>
            </div>
            <StatusBadge label={activeFinish.tag} tone="crimson" />
          </div>

          <div className="relative h-[380px] sm:h-[460px] w-full dot-matrix-red-bg">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,30,45,0.16)_0%,transparent_62%)]" />
            <NfcCardStudio3D
              profile={profile}
              finishId={profile.finish}
              flipSignal={flipSignal}
              pulseSignal={pulseSignal}
            />
            <div className="pointer-events-none absolute left-4 top-4 hud-reticle">+</div>
            <div className="pointer-events-none absolute right-4 top-4 hud-reticle">+</div>
            <div className="pointer-events-none absolute bottom-4 left-4 hud-reticle">+</div>
            <div className="pointer-events-none absolute bottom-4 right-4 hud-reticle">+</div>
            <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded border border-white/10 bg-[#07070b]/80 px-3 py-1 font-mono text-[9px] tracking-[0.2em] uppercase text-[#9a9eab] backdrop-blur-md">
              DRAG 360° TO INSPECT · DOUBLE-CLICK TO FLIP
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 bg-[#09090d]/80 px-5 py-3.5">
            <p className="text-xs text-[#9a9eab] max-w-md">{activeFinish.description}</p>
            <div className="flex items-center gap-2 font-mono text-[10px] text-[#7c808f]">
              <Shield className="h-3.5 w-3.5 text-[#ff3b49]" />
              <span>ISO CR80 · 85.6 × 53.98mm</span>
            </div>
          </div>
        </section>

        {/* Right Controls Inspector */}
        <section className="hud-panel rounded-xl p-5 xl:col-span-5 space-y-5">
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.18em] uppercase text-white">
              <Sliders className="h-3.5 w-3.5 text-[#ff3b49]" />
              <span>Material & Engraving</span>
            </div>
            <StatusBadge label="LIVE SYNC" tone="emerald" />
          </div>

          {/* Finish Swatches */}
          <div>
            <label className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#8b8f9e]">
              Alloy Finish
            </label>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              {finishOrder.map((id) => {
                const spec = CARD_FINISHES[id];
                const active = profile.finish === id;
                return (
                  <button
                    key={id}
                    onClick={() => {
                      onUpdateProfile({ finish: id });
                      noidAudio.playClick();
                      onNotify(`Applied ${spec.name} shader finish`);
                    }}
                    className={`flex items-center gap-3 rounded-lg border p-2.5 text-left transition cursor-pointer ${
                      active
                        ? 'border-[#ff1e2d] bg-[#ff1e2d]/12 shadow-[0_0_16px_rgba(255,30,45,0.2)]'
                        : 'border-white/10 bg-white/3 hover:border-white/25'
                    }`}
                  >
                    <span
                      className="h-8 w-8 shrink-0 rounded border border-white/20"
                      style={{ background: spec.swatch }}
                    />
                    <div className="min-w-0">
                      <div className="truncate font-mono text-[10px] font-medium text-white">
                        {spec.name}
                      </div>
                      <div className="font-mono text-[9px] text-[#7c808f]">{spec.tag}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Engraving Fields */}
          <div className="space-y-3">
            <div>
              <label className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#8b8f9e]">
                Embossed Name
              </label>
              <input
                type="text"
                value={profile.displayName}
                maxLength={24}
                onChange={(e) => onUpdateProfile({ displayName: e.target.value })}
                className="mt-1.5 w-full rounded border border-white/12 bg-[#07070b] px-3 py-2 text-sm text-white outline-none transition focus:border-[#ff1e2d]/70"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#8b8f9e]">
                  Orbit Handle
                </label>
                <input
                  type="text"
                  value={profile.handle}
                  maxLength={18}
                  onChange={(e) => onUpdateProfile({ handle: e.target.value })}
                  className="mt-1.5 w-full rounded border border-white/12 bg-[#07070b] px-3 py-2 font-mono text-xs text-[#ff5a66] outline-none transition focus:border-[#ff1e2d]/70"
                />
              </div>
              <div>
                <label className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#8b8f9e]">
                  Serial Engraving
                </label>
                <input
                  type="text"
                  value={profile.serial}
                  maxLength={16}
                  onChange={(e) => onUpdateProfile({ serial: e.target.value })}
                  className="mt-1.5 w-full rounded border border-white/12 bg-[#07070b] px-3 py-2 font-mono text-xs text-[#d4d6de] outline-none transition focus:border-[#ff1e2d]/70"
                />
              </div>
            </div>

            <div>
              <label className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#8b8f9e]">
                Front Role Line
              </label>
              <input
                type="text"
                value={profile.role}
                maxLength={32}
                onChange={(e) => onUpdateProfile({ role: e.target.value })}
                className="mt-1.5 w-full rounded border border-white/12 bg-[#07070b] px-3 py-2 text-sm text-white outline-none transition focus:border-[#ff1e2d]/70"
              />
            </div>

            <div>
              <label className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#8b8f9e]">
                Back Mantra
              </label>
              <input
                type="text"
                value={profile.tagline}
                maxLength={42}
                onChange={(e) => onUpdateProfile({ tagline: e.target.value })}
                className="mt-1.5 w-full rounded border border-white/12 bg-[#07070b] px-3 py-2 text-sm text-white outline-none transition focus:border-[#ff1e2d]/70"
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-2.5 border-t border-white/8 pt-4">
            <button
              onClick={() => {
                onUpdateProfile({ showSerialFront: !profile.showSerialFront });
                noidAudio.playClick();
              }}
              className="flex w-full items-center justify-between rounded-md border border-white/10 bg-white/3 px-3.5 py-2.5 text-left transition hover:border-[#ff1e2d]/40 cursor-pointer"
            >
              <div>
                <div className="text-xs font-medium text-white">Engrave Serial ID on Front</div>
                <div className="font-mono text-[10px] text-[#7c808f]">Display {profile.serial}</div>
              </div>
              <span
                className={`flex h-5 w-9 items-center rounded-full border p-0.5 transition ${
                  profile.showSerialFront
                    ? 'border-[#ff1e2d] bg-[#ff1e2d]/30 justify-end'
                    : 'border-white/15 bg-white/5 justify-start'
                }`}
              >
                <span className="h-3.5 w-3.5 rounded-full bg-white shadow" />
              </span>
            </button>

            <button
              onClick={() => {
                onUpdateProfile({ showQrBack: !profile.showQrBack });
                noidAudio.playClick();
              }}
              className="flex w-full items-center justify-between rounded-md border border-white/10 bg-white/3 px-3.5 py-2.5 text-left transition hover:border-[#ff1e2d]/40 cursor-pointer"
            >
              <div>
                <div className="text-xs font-medium text-white">Laser QR Matrix on Back</div>
                <div className="font-mono text-[10px] text-[#7c808f]">Fallback for non-NFC devices</div>
              </div>
              <span
                className={`flex h-5 w-9 items-center rounded-full border p-0.5 transition ${
                  profile.showQrBack
                    ? 'border-[#ff1e2d] bg-[#ff1e2d]/30 justify-end'
                    : 'border-white/15 bg-white/5 justify-start'
                }`}
              >
                <span className="h-3.5 w-3.5 rounded-full bg-white shadow" />
              </span>
            </button>
          </div>

          <button
            onClick={() => {
              noidAudio.playNfcTap();
              onNotify(`Saved 3D engraving config for ${profile.serial}`);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-[#ff1e2d]/60 bg-[#ff1e2d] py-2.5 font-mono text-xs font-medium tracking-[0.16em] uppercase text-white shadow-[0_0_24px_rgba(255,30,45,0.35)] transition hover:bg-[#ff3b49] cursor-pointer"
          >
            <Check className="h-4 w-4" />
            <span>Save Card Specification</span>
          </button>
        </section>
      </div>
    </div>
  );
}
