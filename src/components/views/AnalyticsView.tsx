import { useState } from 'react';
import { Globe2, MapPin, Smartphone, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { GLOBAL_CITY_NODES, TAP_SERIES_7D } from '../../data/orbitData';
import { noidAudio } from '../../lib/audio';
import type { OrbitProfile } from '../../types/orbit';
import { SectionEyebrow, StatusBadge } from '../HudPrimitives';
import { TapGlobe3D } from '../three/TapGlobe3D';

interface AnalyticsViewProps {
  profile: OrbitProfile;
}

export function AnalyticsView({ profile }: AnalyticsViewProps) {
  const [selectedCityId, setSelectedCityId] = useState(GLOBAL_CITY_NODES[0].id);
  const selectedCity =
    GLOBAL_CITY_NODES.find((c) => c.id === selectedCityId) || GLOBAL_CITY_NODES[0];

  const topLinksData = profile.links
    .slice()
    .sort((a, b) => b.taps - a.taps)
    .slice(0, 5)
    .map((l) => ({
      name: l.title.replace(' (vCard)', '').replace(' // Shaders & Systems', '').replace(' Hardware Waitlist', ''),
      taps: l.taps,
    }));

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <SectionEyebrow>TELEMETRY // ANALYTICS</SectionEyebrow>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
            3D Global Tap Topology<span className="noid-dot">.</span>
          </h1>
          <p className="mt-1 font-mono text-xs text-[#8b8f9e]">
            Full meshy holographic world map · Touch/drag to spin, pinch/buttons to zoom, tap any hub beacon
          </p>
        </div>
        <StatusBadge label="8 ACTIVE HUBS" tone="crimson" />
      </div>

      {/* Full 3D World Globe + City Inspector */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <section className="hud-panel-crimson noid-top-stripe overflow-hidden rounded-xl xl:col-span-7 flex flex-col">
          <div className="flex items-center justify-between border-b border-white/8 px-4 sm:px-5 py-3">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] uppercase text-white">
              <Globe2 className="h-4 w-4 text-[#ff3b49]" />
              <span>Orbital Relay World Map</span>
            </div>
            <span className="hidden sm:inline font-mono text-[10px] text-[#8b8f9e]">
              DRAG TO SPIN · CLICK BEACON
            </span>
          </div>

          <div className="relative h-[340px] sm:h-[440px] lg:h-[470px] w-full dot-matrix-red-bg">
            <TapGlobe3D
              cities={GLOBAL_CITY_NODES}
              selectedCityId={selectedCityId}
              onSelectCity={(id) => {
                setSelectedCityId(id);
                noidAudio.playClick();
              }}
            />

            {/* Desktop overlay telemetry chip (hidden on mobile so full globe stays 100% unobstructed!) */}
            <div className="pointer-events-none hidden sm:block absolute bottom-4 left-4 rounded-lg border border-[#ff1e2d]/45 bg-[#09090d]/88 px-4 py-3 backdrop-blur-md">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#ff3b49]">
                <MapPin className="h-3 w-3" />
                <span>
                  {selectedCity.city}, {selectedCity.country}
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-3">
                <span className="font-display text-2xl font-bold text-white">
                  {selectedCity.taps.toLocaleString()}
                </span>
                <span className="font-mono text-[10px] text-emerald-400">{selectedCity.delta}</span>
                <span className="font-mono text-[10px] text-[#8b8f9e]">
                  {selectedCity.share}% share
                </span>
              </div>
              <div className="mt-1 flex flex-wrap gap-3 font-mono text-[10px] text-[#7c808f]">
                <span>Peak: {selectedCity.peakHour}</span>
                <span className="inline-flex items-center gap-1">
                  <Smartphone className="h-3 w-3" /> {selectedCity.topDevice}
                </span>
              </div>
            </div>
          </div>

          {/* Mobile-only clean stacked telemetry readout below the globe */}
          <div className="sm:hidden border-t border-[#ff1e2d]/28 bg-[#09090d]/92 px-4 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#ff3b49]">
                <MapPin className="h-3 w-3" />
                <span>
                  {selectedCity.city}, {selectedCity.country}
                </span>
              </div>
              <span className="font-mono text-[10px] text-emerald-400">{selectedCity.delta}</span>
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="font-display text-2xl font-bold text-white">
                {selectedCity.taps.toLocaleString()}
              </span>
              <span className="font-mono text-[10px] text-[#8b8f9e]">
                {selectedCity.share}% · {selectedCity.peakHour}
              </span>
            </div>
            <div className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] text-[#7c808f]">
              <Smartphone className="h-3 w-3" />
              <span>{selectedCity.topDevice}</span>
            </div>
          </div>
        </section>

        {/* City List Selector */}
        <section className="hud-panel rounded-xl p-4 sm:p-5 xl:col-span-5 flex flex-col">
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <h2 className="font-mono text-[11px] tracking-[0.18em] uppercase text-white">
              Signal Origin Nodes
            </h2>
            <span className="font-mono text-[10px] text-[#7c808f]">5,380 total</span>
          </div>

          <div className="mt-3 space-y-2 overflow-y-auto pr-1">
            {GLOBAL_CITY_NODES.map((city) => {
              const active = city.id === selectedCityId;
              return (
                <button
                  key={city.id}
                  onClick={() => {
                    setSelectedCityId(city.id);
                    noidAudio.playClick();
                  }}
                  className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition cursor-pointer ${
                    active
                      ? 'border-[#ff1e2d]/60 bg-[#ff1e2d]/14 shadow-[0_0_16px_rgba(255,30,45,0.14)]'
                      : 'border-white/6 bg-white/[0.02] hover:border-white/20'
                  }`}
                >
                  <div>
                    <div className="text-sm font-medium text-white">
                      {city.city}{' '}
                      <span className="font-mono text-[10px] text-[#7c808f]">{city.country}</span>
                    </div>
                    <div className="mt-1 h-1 w-32 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[#ff1e2d]"
                        style={{ width: `${Math.min(100, city.share * 2.8)}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-xs font-medium text-white">
                      {city.taps.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-[#ff5a66]">{city.delta}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="hud-panel rounded-xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#8b8f9e]">
                CONVERSION
              </div>
              <h2 className="mt-0.5 text-base font-semibold text-white">Top Performing Links</h2>
            </div>
            <TrendingUp className="h-4 w-4 text-[#ff3b49]" />
          </div>
          <div className="mt-4 h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topLinksData} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: '#767a87', fontSize: 10, fontFamily: 'DM Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={152}
                  tick={{ fill: '#d4d6de', fontSize: 10, fontFamily: 'DM Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,30,45,0.08)' }}
                  contentStyle={{
                    backgroundColor: '#0b0b11',
                    border: '1px solid rgba(255,30,45,0.45)',
                    borderRadius: '6px',
                    fontFamily: 'DM Mono, monospace',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="taps" name="Taps" fill="#FF1E2D" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="hud-panel rounded-xl p-5">
          <div className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#8b8f9e]">
            WEEKLY VOLUME
          </div>
          <h2 className="mt-0.5 text-base font-semibold text-white">Daily Taps vs Saves</h2>
          <div className="mt-4 h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={TAP_SERIES_7D} margin={{ top: 0, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#767a87', fontSize: 10, fontFamily: 'DM Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#767a87', fontSize: 10, fontFamily: 'DM Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    backgroundColor: '#0b0b11',
                    border: '1px solid rgba(255,30,45,0.45)',
                    borderRadius: '6px',
                    fontFamily: 'DM Mono, monospace',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="taps" name="Taps" fill="#FF1E2D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="saves" name="Saves" fill="#C7C9D1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
