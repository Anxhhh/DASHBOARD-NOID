import { useCallback, useEffect, useState } from 'react';
import { AuthPage, type AuthMode } from './components/auth/AuthPage';
import { DashboardShell } from './components/DashboardShell';
import { ReticleFrame } from './components/HudPrimitives';
import { AmbientOrbitBackground } from './components/three/AmbientOrbitBackground';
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

function readInitialAuthMode(): AuthMode | null {
  const h = window.location.hash.toLowerCase();
  if (h === '#login' || h === '#signin') return 'login';
  if (h === '#signup' || h === '#register') return 'signup';
  return null;
}

export function App() {
  const [authMode, setAuthMode] = useState<AuthMode | null>(readInitialAuthMode);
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

  useEffect(() => {
    const onHash = () => setAuthMode(readInitialAuthMode());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const openAuth = useCallback((mode: AuthMode) => {
    setAuthMode(mode);
    window.history.replaceState(null, '', `#${mode}`);
  }, []);

  const closeAuth = useCallback(() => {
    setAuthMode(null);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, []);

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

  const handleAuthenticated = useCallback(
    ({ firstName, lastName, email }: { firstName?: string; lastName?: string; email: string }) => {
      if (firstName) {
        const full = [firstName, lastName].filter(Boolean).join(' ').trim();
        const initials = [firstName[0], lastName?.[0] || firstName[1] || '']
          .join('')
          .toUpperCase();
        const handle = `@${firstName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'user'}`;
        setProfile((prev) => ({
          ...prev,
          displayName: full,
          avatarInitials: initials || prev.avatarInitials,
          handle,
        }));
      } else if (email) {
        const slug = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
        if (slug && slug !== 'ansh') {
          setProfile((prev) => ({
            ...prev,
            displayName: slug.charAt(0).toUpperCase() + slug.slice(1),
            handle: `@${slug}`,
            avatarInitials: slug.slice(0, 2).toUpperCase(),
          }));
        }
      }
      setRoute('overview');
      closeAuth();
    },
    [closeAuth]
  );

  return (
    <div className="relative min-h-screen bg-[#050507]">
      {/* Subtle CRT Scanlines overlay (controlled via Settings) */}
      {graphics.scanlines && (
        <div className="pointer-events-none fixed inset-0 z-50 crt-scanlines opacity-75" aria-hidden="true" />
      )}

      {authMode ? (
        <>
          <div className="pointer-events-none fixed inset-0 z-0 noid-ambient-aura" />
          <AmbientOrbitBackground
            enabled={graphics.ambientOrbits}
            highQuality={graphics.highQuality3D}
            reducedMotion={graphics.reducedMotion}
            route="overview"
            warpSignal={warpSignal}
            variant="auth"
          />
          <div className="hidden xl:block">
            <ReticleFrame />
          </div>
          <AuthPage
            initialMode={authMode}
            onAuthenticated={handleAuthenticated}
            onBackToDashboard={closeAuth}
            onNotify={notify}
            onTriggerWarp={triggerWarp}
          />
        </>
      ) : (
        <DashboardShell
          route={route}
          profile={profile}
          graphics={graphics}
          warpSignal={warpSignal}
          onNavigate={setRoute}
          onTriggerWarp={() => {
            triggerWarp();
            noidAudio.playNfcTap();
            notify('Meteor shower drifting across orbital sky');
          }}
          onToggleSound={toggleSound}
          onOpenAuth={openAuth}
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
      )}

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
