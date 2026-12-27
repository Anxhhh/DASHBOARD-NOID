import { KeyRound, Monitor, ShieldCheck, Volume2 } from 'lucide-react';
import { noidAudio } from '../../lib/audio';
import type { GraphicsSettings, OrbitProfile } from '../../types/orbit';
import { SectionEyebrow, StatusBadge } from '../HudPrimitives';

interface SettingsViewProps {
  profile: OrbitProfile;
  graphics: GraphicsSettings;
  onUpdateGraphics: (patch: Partial<GraphicsSettings>) => void;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  profile,
  graphics,
  onUpdateGraphics,
  onNotify,
}: SettingsViewProps) {
  const toggles: Array<{
    key: keyof GraphicsSettings;
    title: string;
    desc: string;
  }> = [
    {
      key: 'highQuality3D',
      title: 'High-DPI WebGL Rendering',
      desc: 'Full antialiasing, crisp PBR reflections & dense particle fields',
    },
    {
      key: 'ambientOrbits',
      title: 'Persistent Orbital Backdrop',
      desc: 'Render real-time Three.js wireframe globe & rings behind HUD panels',
    },
    {
      key: 'scanlines',
      title: 'NOID CRT Scanline Texture',
      desc: 'Ultra-subtle horizontal display scanlines across the obsidian viewport',
    },
    {
      key: 'soundEnabled',
      title: 'Tactile Web Audio FX',
      desc: 'Synthesized interface clicks, NFC chimes & NOID-80 arcade audio',
    },
    {
      key: 'reducedMotion',
      title: 'Reduced Motion Mode',
      desc: 'Slows orbital rotation speeds and minimizes camera parallax',
    },
  ];

  return (
    <div className="space-y-5 animate-fade-up max-w-4xl">
      <div>
        <SectionEyebrow>SYSTEM // CONFIGURATION</SectionEyebrow>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Engine & Account Settings<span className="noid-dot">.</span>
        </h1>
        <p className="mt-1 font-mono text-xs text-[#8b8f9e]">
          Control Three.js WebGL fidelity, CRT visual overlays, audio feedback & Orbit access keys
        </p>
      </div>

      {/* Graphics & Experience */}
      <section className="hud-panel rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-white/8 pb-3">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.18em] uppercase text-white">
            <Monitor className="h-4 w-4 text-[#ff3b49]" />
            <span>3D Viewport & Design System</span>
          </div>
          <StatusBadge label="THREE.JS WEBGL" tone="crimson" />
        </div>

        <div className="space-y-2.5">
          {toggles.map((item) => {
            const on = graphics[item.key];
            return (
              <button
                key={item.key}
                onClick={() => {
                  onUpdateGraphics({ [item.key]: !on });
                  if (item.key === 'soundEnabled') {
                    noidAudio.enabled = !on;
                  }
                  noidAudio.playClick();
                  onNotify(`${item.title}: ${!on ? 'Enabled' : 'Disabled'}`);
                }}
                className="flex w-full items-center justify-between gap-4 rounded-lg border border-white/8 bg-[#09090d]/70 px-4 py-3 text-left transition hover:border-[#ff1e2d]/40 cursor-pointer"
              >
                <div>
                  <div className="text-sm font-medium text-white flex items-center gap-2">
                    {item.key === 'soundEnabled' && <Volume2 className="h-3.5 w-3.5 text-[#ff3b49]" />}
                    <span>{item.title}</span>
                  </div>
                  <div className="font-mono text-[11px] text-[#7c808f]">{item.desc}</div>
                </div>
                <span
                  className={`flex h-5 w-10 shrink-0 items-center rounded-full border p-0.5 transition ${
                    on
                      ? 'border-[#ff1e2d] bg-[#ff1e2d]/30 justify-end'
                      : 'border-white/15 bg-white/5 justify-start'
                  }`}
                >
                  <span className="h-3.5 w-3.5 rounded-full bg-white shadow" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Account & Security */}
      <section className="hud-panel rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/8 pb-3">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.18em] uppercase text-white">
            <ShieldCheck className="h-4 w-4 text-[#ff3b49]" />
            <span>Orbit Account & API Access</span>
          </div>
          <StatusBadge label="ENCRYPTED" tone="emerald" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-white/8 bg-[#07070b] p-3.5">
            <div className="font-mono text-[10px] uppercase text-[#6e727f]">Primary Handle</div>
            <div className="mt-1 font-mono text-sm text-[#ff5a66]">
              wearenoid.com/{profile.handle}
            </div>
          </div>
          <div className="rounded-lg border border-white/8 bg-[#07070b] p-3.5">
            <div className="font-mono text-[10px] uppercase text-[#6e727f]">Hardware Auth</div>
            <div className="mt-1 font-mono text-sm text-white">NTAG424 DNA · 2FA Active</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.02] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-4 w-4 text-[#ff3b49]" />
            <div>
              <div className="text-sm font-medium text-white">Webhook Signing Secret</div>
              <div className="font-mono text-[11px] text-[#7c808f]">
                noid_live_••••••••••••••••842a
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              noidAudio.playClick();
              onNotify('Rotated Orbit webhook signing key');
            }}
            className="rounded border border-white/14 bg-white/5 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#e4e6ed] hover:border-[#ff1e2d]/50 hover:text-white cursor-pointer"
          >
            Rotate Key
          </button>
        </div>
      </section>
    </div>
  );
}
