import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Check,
  Copy,
  CreditCard,
  Eye,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ACTIVITY_FEED,
  CARD_FINISHES,
  CHANNEL_SPLIT,
  TAP_SERIES_30D,
  TAP_SERIES_7D,
} from '../../data/orbitData';
import { noidAudio } from '../../lib/audio';
import type { DashboardRoute, OrbitProfile } from '../../types/orbit';
import { SectionEyebrow, SignalWaveform, StatCard, StatusBadge } from '../HudPrimitives';
import { NfcCardStudio3D } from '../three/NfcCardStudio3D';

interface OverviewViewProps {
  profile: OrbitProfile;
  totalLeads: number;
  onNavigate: (route: DashboardRoute) => void;
  onTriggerWarp: () => void;
  onNotify: (msg: string) => void;
}

export function OverviewView({
  profile,
  totalLeads,
  onNavigate,
  onTriggerWarp,
  onNotify,
}: OverviewViewProps) {
  const [range, setRange] = useState<'7D' | '30D'>('7D');
  const [copied, setCopied] = useState(false);
  const [flipSignal, setFlipSignal] = useState(0);
  const [pulseSignal, setPulseSignal] = useState(0);
  const [liveTaps, setLiveTaps] = useState(5380);
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString('en-IN', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(
        new Date().toLocaleTimeString('en-IN', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const chartData = range === '7D' ? TAP_SERIES_7D : TAP_SERIES_30D;
  const finish = CARD_FINISHES[profile.finish];

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(`https://wearenoid.com/${profile.handle}`).catch(() => {});
    setCopied(true);
    noidAudio.playClick();
    onNotify(`Copied wearenoid.com/${profile.handle}`);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleSimulateTap = () => {
    setPulseSignal((s) => s + 1);
    setLiveTaps((t) => t + 1);
    onTriggerWarp();
    noidAudio.playNfcTap();
    onNotify('Simulated encrypted NFC tap · Spatial shockwave emitted');
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Top Greeting / Command Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <SectionEyebrow>ORBIT // COMMAND CENTER</SectionEyebrow>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Welcome back, <span className="noid-wordmark">{profile.displayName.split(' ')[0]}</span>
            <span className="noid-dot">.</span>
          </h1>
          <p className="mt-1 font-mono text-xs text-[#8b8f9e]">
            {profile.handle} · {profile.tagline} · Active card: {profile.serial}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleCopyUrl}
            className="inline-flex items-center gap-2 rounded border border-white/14 bg-white/5 px-3.5 py-2 font-mono text-[11px] tracking-[0.12em] uppercase text-[#e4e6ed] transition hover:border-[#ff1e2d]/50 hover:text-white cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'COPIED' : `wearenoid.com/${profile.handle}`}</span>
          </button>

          <button
            onClick={handleSimulateTap}
            className="inline-flex items-center gap-2 rounded border border-[#ff1e2d]/55 bg-[#ff1e2d]/16 px-4 py-2 font-mono text-[11px] font-medium tracking-[0.14em] uppercase text-white transition hover:bg-[#ff1e2d] hover:shadow-[0_0_24px_rgba(255,30,45,0.45)] cursor-pointer"
          >
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            <span>Simulate NFC Tap</span>
          </button>
        </div>
      </div>

      {/* Live Spatial Telemetry Ribbon */}
      <div className="hud-panel-crimson rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] tracking-[0.16em] uppercase">
          <SignalWaveform />
          <span className="text-[#ff5a66] font-medium">ORBITAL RELAY LIVE</span>
          <span className="hidden sm:inline h-3 w-px bg-white/15" />
          <span className="hidden sm:inline text-[#c7c9d1]">8 GLOBAL HUBS</span>
          <span className="hidden md:inline h-3 w-px bg-white/15" />
          <span className="hidden md:inline text-emerald-400">99.98% UPTIME</span>
        </div>
        <div className="font-mono text-[10px] tracking-[0.2em] text-[#e4e6ed]">
          IST // <span className="text-[#ff3b49] font-display text-xs">{clock}</span>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Total Taps"
          value={liveTaps.toLocaleString()}
          delta="+24.8%"
          sublabel="3,214 via primary metal card"
          accent
          sparkline={[340, 418, 389, 526, 694, 842, 760]}
          icon={<Zap className="h-4 w-4" />}
        />
        <StatCard
          label="Profile Views"
          value="9,412"
          delta="+18.2%"
          sublabel="Unique reach across 14 cities"
          sparkline={[620, 710, 690, 840, 920, 1080, 1140]}
          icon={<Eye className="h-4 w-4" />}
        />
        <StatCard
          label="Contacts Captured"
          value={String(totalLeads + 241)}
          delta="+31.0%"
          sublabel="Direct vCard & crew syncs"
          sparkline={[18, 26, 22, 34, 41, 48, 52]}
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Tap Conversion"
          value="38.4%"
          delta="+6.2%"
          sublabel="Avg link depth: 2.3 actions"
          sparkline={[29, 31, 30, 34, 36, 37, 38.4]}
          icon={<Activity className="h-4 w-4" />}
        />
      </div>

      {/* Main Split: 3D Metal Card Live Stage + Tap Velocity Chart */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Embedded Interactive 3D Metal Card Stage */}
        <section className="hud-panel-crimson noid-top-stripe overflow-hidden rounded-xl xl:col-span-5 flex flex-col">
          <div className="flex items-center justify-between border-b border-white/8 px-4 py-3 sm:px-5">
            <div>
              <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#ff3b49]">
                LIVE 3D HARDWARE
              </div>
              <div className="text-sm font-semibold text-white mt-0.5">{finish.name}</div>
            </div>
            <StatusBadge label={profile.wave} tone="crimson" />
          </div>

          <div className="relative h-[280px] sm:h-[310px] w-full dot-matrix-red-bg">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,30,45,0.16)_0%,transparent_65%)]" />
            <NfcCardStudio3D
              profile={profile}
              finishId={profile.finish}
              flipSignal={flipSignal}
              pulseSignal={pulseSignal}
            />
            <div className="pointer-events-none absolute bottom-2.5 left-3 font-mono text-[9px] tracking-[0.18em] uppercase text-[#8b8f9e]">
              DRAG TO ORBIT · DOUBLE-CLICK TO FLIP
            </div>
          </div>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-white/8 bg-[#09090d]/70 px-4 py-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setFlipSignal((f) => f + 1);
                  noidAudio.playClick();
                }}
                className="inline-flex items-center gap-1.5 rounded border border-white/14 bg-white/5 px-2.5 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase text-[#d4d6de] hover:border-[#ff1e2d]/50 hover:text-white cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Flip</span>
              </button>
              <button
                onClick={handleSimulateTap}
                className="inline-flex items-center gap-1.5 rounded border border-[#ff1e2d]/40 bg-[#ff1e2d]/12 px-2.5 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase text-[#ff5a66] hover:bg-[#ff1e2d] hover:text-white cursor-pointer"
              >
                <Radio className="h-3 w-3" />
                <span>Pulse</span>
              </button>
            </div>

            <button
              onClick={() => {
                noidAudio.playSwitchView();
                onNavigate('card-studio');
              }}
              className="inline-flex items-center gap-1 font-mono text-[10px] tracking-[0.16em] uppercase text-[#ff3b49] hover:text-white cursor-pointer"
            >
              <span>Open 3D Studio</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        {/* Tap Velocity Chart */}
        <section className="hud-panel rounded-xl p-4 sm:p-5 xl:col-span-7 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#8c909e]">
                SIGNAL TELEMETRY
              </div>
              <h2 className="mt-0.5 text-base sm:text-lg font-semibold text-white">
                Tap Velocity & Contact Saves
              </h2>
            </div>

            <div className="flex items-center rounded border border-white/10 bg-[#07070b] p-0.5">
              {(['7D', '30D'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => {
                    setRange(r);
                    noidAudio.playClick();
                  }}
                  className={`rounded-[3px] px-3 py-1 font-mono text-[10px] tracking-[0.16em] transition cursor-pointer ${
                    range === r
                      ? 'bg-[#ff1e2d] text-white shadow-[0_0_12px_rgba(255,30,45,0.5)]'
                      : 'text-[#8b8f9e] hover:text-white'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 h-[270px] min-h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="noidTapGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FF1E2D" stopOpacity={0.42} />
                    <stop offset="100%" stopColor="#FF1E2D" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="noidUniqueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C7C9D1" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#C7C9D1" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#767a87', fontSize: 10, fontFamily: 'DM Mono, monospace' }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#767a87', fontSize: 10, fontFamily: 'DM Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0b0b11',
                    border: '1px solid rgba(255, 30, 45, 0.45)',
                    borderRadius: '6px',
                    fontFamily: 'DM Mono, monospace',
                    fontSize: '11px',
                    color: '#f4f4f6',
                    boxShadow: '0 0 24px rgba(255,30,45,0.18)',
                  }}
                  itemStyle={{ color: '#e4e6ed' }}
                />
                <Area
                  type="monotone"
                  dataKey="taps"
                  name="Total Taps"
                  stroke="#FF1E2D"
                  strokeWidth={2}
                  fill="url(#noidTapGrad)"
                  activeDot={{ r: 5, fill: '#ff3b49', stroke: '#fff', strokeWidth: 1.5 }}
                />
                <Area
                  type="monotone"
                  dataKey="unique"
                  name="Unique"
                  stroke="#C7C9D1"
                  strokeWidth={1.5}
                  fill="url(#noidUniqueGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="saves"
                  name="vCard Saves"
                  stroke="#ff7a84"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                  fill="none"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-3 font-mono text-[10px] text-[#8b8f9e]">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-[1px] bg-[#ff1e2d]" /> Total Taps
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-[1px] bg-[#c7c9d1]" /> Unique
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-[1px] bg-[#ff7a84]" /> Saves
              </span>
            </div>
            <button
              onClick={() => {
                noidAudio.playSwitchView();
                onNavigate('analytics');
              }}
              className="inline-flex items-center gap-1 text-[#ff3b49] hover:text-white cursor-pointer"
            >
              <span>3D Tap Globe</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
        </section>
      </div>

      {/* Bottom Row: Activity Feed + Channel Breakdown & Quick Links */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Live Activity Feed */}
        <section className="hud-panel rounded-xl p-4 sm:p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#8c909e]">
                LIVE STREAM
              </div>
              <h2 className="mt-0.5 text-base font-semibold text-white">Recent Signal Activity</h2>
            </div>
            <StatusBadge label="SYNCED" tone="emerald" />
          </div>

          <div className="mt-4 divide-y divide-white/6">
            {ACTIVITY_FEED.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#ff1e2d]/30 bg-[#ff1e2d]/10 text-[#ff3b49]">
                    {item.type === 'tap' && <Radio className="h-3.5 w-3.5" />}
                    {item.type === 'save' && <Users className="h-3.5 w-3.5" />}
                    {item.type === 'drop' && <Sparkles className="h-3.5 w-3.5" />}
                    {item.type === 'security' && <ShieldCheck className="h-3.5 w-3.5" />}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-[#f4f4f6]">{item.title}</div>
                    <div className="truncate font-mono text-[11px] text-[#7c808f]">{item.detail}</div>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-[#6d7180]">{item.time}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Channel Split & Quick Actions */}
        <section className="hud-panel rounded-xl p-4 sm:p-5 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#8c909e]">
              ENTRY CHANNELS
            </div>
            <h2 className="mt-0.5 text-base font-semibold text-white">Hardware vs Matrix Share</h2>

            <div className="mt-4 space-y-3.5">
              {CHANNEL_SPLIT.map((ch) => (
                <div key={ch.name}>
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-[#d4d6de]">{ch.name}</span>
                    <span className="text-white font-medium">{ch.value}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/8">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${ch.value}%`,
                        backgroundColor: ch.color,
                        boxShadow: ch.color === '#FF1E2D' ? '0 0 10px rgba(255,30,45,0.65)' : undefined,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2.5 border-t border-white/8 pt-4">
            <button
              onClick={() => {
                noidAudio.playSwitchView();
                onNavigate('profile');
              }}
              className="flex items-center justify-between rounded-md border border-white/12 bg-white/4 px-3 py-2.5 text-left transition hover:border-[#ff1e2d]/45 hover:bg-[#ff1e2d]/10 cursor-pointer"
            >
              <div>
                <div className="font-mono text-[9px] tracking-[0.18em] uppercase text-[#8b8f9e]">
                  Edit Page
                </div>
                <div className="text-xs font-medium text-white mt-0.5">Profile Builder</div>
              </div>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#ff3b49]" />
            </button>
            <button
              onClick={() => {
                noidAudio.playSwitchView();
                onNavigate('hardware');
              }}
              className="flex items-center justify-between rounded-md border border-white/12 bg-white/4 px-3 py-2.5 text-left transition hover:border-[#ff1e2d]/45 hover:bg-[#ff1e2d]/10 cursor-pointer"
            >
              <div>
                <div className="font-mono text-[9px] tracking-[0.18em] uppercase text-[#8b8f9e]">
                  Fleet (4)
                </div>
                <div className="text-xs font-medium text-white mt-0.5 inline-flex items-center gap-1">
                  <CreditCard className="h-3 w-3 text-[#c7c9d1]" />
                  <span>Hardware</span>
                </div>
              </div>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#ff3b49]" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
