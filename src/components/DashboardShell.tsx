import { useState, type ReactNode } from 'react';
import {
  BarChart3,
  Box,
  Cpu,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  UserCircle2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { noidAudio } from '../lib/audio';
import type { DashboardRoute, GraphicsSettings, OrbitProfile } from '../types/orbit';
import { NoidWordmark, ReticleFrame, SignalWaveform } from './HudPrimitives';
import { AmbientOrbitBackground } from './three/AmbientOrbitBackground';

interface DashboardShellProps {
  route: DashboardRoute;
  profile: OrbitProfile;
  graphics: GraphicsSettings;
  warpSignal: number;
  onNavigate: (route: DashboardRoute) => void;
  onTriggerWarp: () => void;
  onToggleSound: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  id: DashboardRoute;
  code: string;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', code: '01', label: 'Overview', icon: LayoutDashboard },
  { id: 'card-studio', code: '02', label: '3D Card Studio', icon: Box },
  { id: 'profile', code: '03', label: 'Profile Builder', icon: UserCircle2 },
  { id: 'analytics', code: '04', label: 'Analytics Globe', icon: BarChart3 },
  { id: 'connections', code: '05', label: 'Connections', icon: Users },
  { id: 'hardware', code: '06', label: 'Hardware & Drops', icon: Cpu },
  { id: 'settings', code: '07', label: 'Settings', icon: Settings },
];

export function DashboardShell({
  route,
  profile,
  graphics,
  warpSignal,
  onNavigate,
  onTriggerWarp,
  onToggleSound,
  onOpenAuth,
  children,
}: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: DashboardRoute) => {
    onNavigate(id);
    setMobileOpen(false);
    noidAudio.playSwitchView();
  };

  return (
    <div className="relative min-h-screen w-full bg-[#050507] text-[#f4f4f6]">
      {/* Ambient NOID Crimson Aura */}
      <div className="pointer-events-none fixed inset-0 z-0 noid-ambient-aura" />

      {/* Calm Interactive Spatial Stardust & Meteor Sky (Dashboard) */}
      <AmbientOrbitBackground
        enabled={graphics.ambientOrbits}
        highQuality={graphics.highQuality3D}
        reducedMotion={graphics.reducedMotion}
        route={route}
        warpSignal={warpSignal}
        variant="dashboard"
      />

      {/* Corner Registration Reticles */}
      <div className="hidden xl:block">
        <ReticleFrame />
      </div>

      {/* Top Tactical Command Header */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-white/8 bg-[#060609]/82 px-4 backdrop-blur-xl sm:px-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded border border-white/12 bg-white/4 text-[#e4e6ed] lg:hidden cursor-pointer"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <button
            onClick={() => handleNav('overview')}
            className="flex items-center gap-3 cursor-pointer"
            title="NOID. ORBIT Overview"
          >
            <NoidWordmark size="md" />
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded border border-[#ff1e2d]/35 bg-[#ff1e2d]/10 px-2 py-0.5 font-mono text-[9px] tracking-[0.2em] uppercase text-[#ff4c59]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff1e2d] animate-beacon" />
              ORBIT v2.4
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            onClick={onTriggerWarp}
            className="hidden sm:inline-flex items-center gap-1.5 rounded border border-[#ff1e2d]/42 bg-[#ff1e2d]/12 px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase text-[#ff5a66] transition hover:bg-[#ff1e2d] hover:text-white hover:shadow-[0_0_20px_rgba(255,30,45,0.45)] cursor-pointer"
            title="Trigger interactive meteor shower across the sky"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Meteor Shower</span>
          </button>

          <button
            onClick={onToggleSound}
            className="flex h-8 w-8 items-center justify-center rounded border border-white/12 bg-white/4 text-[#c7c9d1] hover:border-[#ff1e2d]/45 hover:text-white cursor-pointer"
            aria-label="Toggle sound"
          >
            {graphics.soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 opacity-60" />}
          </button>

          <button
            type="button"
            onClick={() => {
              noidAudio.playSwitchView();
              onOpenAuth('login');
            }}
            className="flex items-center gap-2 rounded-md border border-white/10 bg-[#0b0b12]/90 px-2.5 py-1.5 transition hover:border-[#ff1e2d]/50 cursor-pointer"
            title="Switch account or sign in"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded bg-[#ff1e2d]/20 border border-[#ff1e2d]/45 font-display text-[10px] font-bold text-white">
              {profile.avatarInitials}
            </span>
            <span className="hidden md:inline font-mono text-[11px] text-[#e4e6ed]">
              {profile.handle}
            </span>
            <LogOut className="h-3 w-3 text-[#7c808f]" />
          </button>
        </div>
      </header>

      <div className="relative z-10 flex min-h-[calc(100vh-4rem)]">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-white/8 bg-[#07070b]/72 p-4 backdrop-blur-xl lg:flex">
          <div className="mb-3 px-2 font-mono text-[9px] tracking-[0.22em] uppercase text-[#6e727f]">
            Navigation // Systems
          </div>

          <nav className="space-y-1 flex-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  onMouseEnter={() => noidAudio.playHover()}
                  className={`group flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition cursor-pointer ${
                    active
                      ? 'border-[#ff1e2d]/50 bg-[#ff1e2d]/14 text-white shadow-[0_0_20px_rgba(255,30,45,0.14)]'
                      : 'border-transparent text-[#9a9eab] hover:border-white/10 hover:bg-white/[0.03] hover:text-white'
                  }`}
                >
                  <span
                    className={`font-mono text-[10px] ${
                      active ? 'text-[#ff3b49]' : 'text-[#5b5f6d] group-hover:text-[#9a9eab]'
                    }`}
                  >
                    {item.code}
                  </span>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-[#ff3b49]' : 'text-[#7c808f] group-hover:text-white'
                    }`}
                  />
                  <span className="text-sm font-medium">{item.label}</span>
                  {active && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#ff1e2d] animate-beacon" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Orbital Status Footer Card */}
          <div className="mt-4 rounded-xl border border-[#ff1e2d]/32 bg-[#12080a]/70 p-3.5 backdrop-blur-xl shadow-[0_0_24px_rgba(255,30,45,0.08)]">
            <div className="flex items-center justify-between font-mono text-[9px] tracking-[0.2em] uppercase text-[#ff5a66]">
              <span>SPATIAL CORE</span>
              <SignalWaveform />
            </div>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-[88%] rounded-full bg-gradient-to-r from-[#ff1e2d] to-[#ff606e] shadow-[0_0_12px_rgba(255,30,45,0.75)]" />
            </div>
            <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#8b8f9e]">
              <span>SIGNAL // 98%</span>
              <span className="text-[#ff5a66]">WAVE 01</span>
            </div>
          </div>
        </aside>

        {/* Mobile Drawer Navigation */}
        {mobileOpen && (
          <div className="fixed inset-0 z-[70] flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative z-10 flex w-72 flex-col border-r border-[#ff1e2d]/35 bg-[#08080c] p-5">
              <div className="mb-6 flex items-center justify-between">
                <NoidWordmark size="md" />
                <button
                  onClick={() => setMobileOpen(false)}
                  className="rounded border border-white/15 p-1.5 text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="space-y-1.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = route === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNav(item.id)}
                      className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition cursor-pointer ${
                        active
                          ? 'border-[#ff1e2d]/55 bg-[#ff1e2d]/16 text-white'
                          : 'border-transparent text-[#9a9eab] hover:text-white'
                      }`}
                    >
                      <span className="font-mono text-[10px] text-[#ff3b49]">{item.code}</span>
                      <Icon className="h-4 w-4" />
                      <span className="text-sm font-medium">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </aside>
          </div>
        )}

        {/* Active View Content */}
        <main className="flex-1 min-w-0 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          <div className="mx-auto max-w-[1380px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
