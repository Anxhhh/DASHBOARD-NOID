import { useCallback, useState } from 'react';
import { DashboardShell } from './components/DashboardShell';
import { AnalyticsView } from './components/views/AnalyticsView';
import { CardStudioView } from './components/views/CardStudioView';
import { ConnectionsView } from './components/views/ConnectionsView';
import { HardwareView } from './components/views/HardwareView';
import { OverviewView } from './components/views/OverviewView';
import { ProfileBuilderView } from './components/views/ProfileBuilderView';
import { SettingsView } from './components/views/SettingsView';
import { INITIAL_HARDWARE, INITIAL_LEADS, INITIAL_PROFILE } from './data/orbitData';
import { noidAudio } from './lib/audio';
import type {
  ConnectionLead,
  DashboardRoute,
  GraphicsSettings,
  HardwareCardUnit,
  OrbitProfile,
} from './types/orbit';

export function App() {
  const [route, setRoute] = useState<DashboardRoute>('overview');
  const [profile, setProfile] = useState<OrbitProfile>(INITIAL_PROFILE);
  const [leads, setLeads] = useState<ConnectionLead[]>(INITIAL_LEADS);
  const [hardware, setHardware] = useState<HardwareCardUnit[]>(INITIAL_HARDWARE);
  const [toast, setToast] = useState<string | null>(null);
  const [warpSignal, setWarpSignal] = useState(0);
  const [graphics, setGraphics] = useState<GraphicsSettings>({
    scanlines: true,
    highQuality3D: true,
    ambientOrbits: true,
    reducedMotion: false,
    soundEnabled: true,
  });

  const notify = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout((window as unknown as { __noidToast?: number }).__noidToast);
    (window as unknown as { __noidToast?: number }).__noidToast = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  const updateProfile = useCallback((patch: Partial<OrbitProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateGraphics = useCallback((patch: Partial<GraphicsSettings>) => {
    setGraphics((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleSound = useCallback(() => {
    setGraphics((prev) => {
      const next = !prev.soundEnabled;
      noidAudio.enabled = next;
      if (next) noidAudio.playClick();
      return { ...prev, soundEnabled: next };
    });
  }, []);

  const toggleHardwareLock = useCallback((id: string) => {
    setHardware((prev) =>
      prev.map((unit) => {
        if (unit.id !== id) return unit;
        const locked = unit.status === 'LOCKED';
        return {
          ...unit,
          status: locked ? 'ACTIVE' : 'LOCKED',
          nfcEnabled: locked,
        };
      })
    );
  }, []);

  const updateLeadStatus = useCallback((id: string, status: ConnectionLead['status']) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
  }, []);

  const addLead = useCallback((lead: ConnectionLead) => {
    setLeads((prev) => [lead, ...prev]);
  }, []);

  const triggerWarp = useCallback(() => {
    setWarpSignal((w) => w + 1);
  }, []);

  return (
    <div className="relative min-h-screen bg-[#050507]">
      {/* Subtle CRT Scanlines overlay (controlled via Settings) */}
      {graphics.scanlines && (
        <div className="pointer-events-none fixed inset-0 z-50 crt-scanlines opacity-75" aria-hidden="true" />
      )}

      <DashboardShell
        route={route}
        profile={profile}
        graphics={graphics}
        warpSignal={warpSignal}
        onNavigate={setRoute}
        onTriggerWarp={() => {
          triggerWarp();
          noidAudio.playNfcTap();
          notify('Spatial warp shockwave emitted across orbital core');
        }}
        onToggleSound={toggleSound}
      >
        {route === 'overview' && (
          <OverviewView
            profile={profile}
            totalLeads={leads.length}
            onNavigate={setRoute}
            onTriggerWarp={triggerWarp}
            onNotify={notify}
          />
        )}
        {route === 'card-studio' && (
          <CardStudioView
            profile={profile}
            onUpdateProfile={updateProfile}
            onNotify={notify}
          />
        )}
        {route === 'profile' && (
          <ProfileBuilderView
            profile={profile}
            onUpdateProfile={updateProfile}
            onNotify={notify}
          />
        )}
        {route === 'analytics' && <AnalyticsView profile={profile} />}
        {route === 'connections' && (
          <ConnectionsView
            leads={leads}
            onUpdateStatus={updateLeadStatus}
            onAddLead={addLead}
            onNotify={notify}
          />
        )}
        {route === 'hardware' && (
          <HardwareView
            units={hardware}
            onToggleLock={toggleHardwareLock}
            onNotify={notify}
          />
        )}
        {route === 'settings' && (
          <SettingsView
            profile={profile}
            graphics={graphics}
            onUpdateGraphics={updateGraphics}
            onNotify={notify}
          />
        )}
      </DashboardShell>

      {/* Tactical HUD Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[60] flex items-center gap-2.5 rounded-lg border border-[#ff1e2d]/55 bg-[#0c0709]/92 px-4 py-2.5 font-mono text-[11px] tracking-[0.08em] text-white shadow-[0_0_28px_rgba(255,30,45,0.28)] backdrop-blur-xl animate-fade-up">
          <span className="h-2 w-2 rounded-full bg-[#ff1e2d] animate-beacon" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
