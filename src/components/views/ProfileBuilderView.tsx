import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Plus,
  Trash2,
} from 'lucide-react';
import { noidAudio } from '../../lib/audio';
import type { OrbitProfile, ProfileLinkBlock } from '../../types/orbit';
import { NoidWordmark, SectionEyebrow, StatusBadge } from '../HudPrimitives';

interface ProfileBuilderViewProps {
  profile: OrbitProfile;
  onUpdateProfile: (patch: Partial<OrbitProfile>) => void;
  onNotify: (msg: string) => void;
}

export function ProfileBuilderView({
  profile,
  onUpdateProfile,
  onNotify,
}: ProfileBuilderViewProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [adding, setAdding] = useState(false);

  const toggleLink = (id: string) => {
    const next = profile.links.map((l) => (l.id === id ? { ...l, enabled: !l.enabled } : l));
    onUpdateProfile({ links: next });
    noidAudio.playClick();
  };

  const moveLink = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= profile.links.length) return;
    const next = [...profile.links];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    onUpdateProfile({ links: next });
    noidAudio.playClick();
  };

  const deleteLink = (id: string) => {
    onUpdateProfile({ links: profile.links.filter((l) => l.id !== id) });
    noidAudio.playClick();
    onNotify('Removed signal block from profile');
  };

  const handleAddLink = () => {
    if (!newTitle.trim()) return;
    const block: ProfileLinkBlock = {
      id: `lnk-${Date.now()}`,
      title: newTitle.trim(),
      subtitle: newUrl.trim() || 'Direct Orbit signal link',
      url: newUrl.trim() || `https://wearenoid.com/${profile.handle}`,
      category: 'social',
      taps: 0,
      enabled: true,
    };
    onUpdateProfile({ links: [block, ...profile.links] });
    setNewTitle('');
    setNewUrl('');
    setAdding(false);
    noidAudio.playNfcTap();
    onNotify(`Added "${block.title}" to public Orbit profile`);
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <SectionEyebrow>IDENTITY // PROFILE BUILDER</SectionEyebrow>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Public Orbit Card Editor<span className="noid-dot">.</span>
          </h1>
          <p className="mt-1 font-mono text-xs text-[#8b8f9e]">
            Live preview of what loads instantly when someone taps your card → wearenoid.com/{profile.handle}
          </p>
        </div>

        <button
          onClick={() => {
            setAdding((v) => !v);
            noidAudio.playClick();
          }}
          className="inline-flex items-center gap-2 rounded border border-[#ff1e2d]/55 bg-[#ff1e2d]/18 px-4 py-2 font-mono text-[11px] font-medium tracking-[0.14em] uppercase text-white hover:bg-[#ff1e2d] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Link Block</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Editor Panel */}
        <div className="xl:col-span-7 space-y-4">
          {/* Identity Card */}
          <section className="hud-panel rounded-xl p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-[11px] tracking-[0.18em] uppercase text-white">
                01 // Identity Header
              </h2>
              <StatusBadge label="PUBLIC" tone="crimson" />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#8b8f9e]">
                  Display Name
                </label>
                <input
                  value={profile.displayName}
                  onChange={(e) => onUpdateProfile({ displayName: e.target.value })}
                  className="mt-1 w-full rounded border border-white/12 bg-[#07070b] px-3 py-2 text-sm text-white outline-none focus:border-[#ff1e2d]/70"
                />
              </div>
              <div>
                <label className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#8b8f9e]">
                  Location
                </label>
                <input
                  value={profile.location}
                  onChange={(e) => onUpdateProfile({ location: e.target.value })}
                  className="mt-1 w-full rounded border border-white/12 bg-[#07070b] px-3 py-2 text-sm text-white outline-none focus:border-[#ff1e2d]/70"
                />
              </div>
            </div>

            <div>
              <label className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#8b8f9e]">
                Manifesto / Bio
              </label>
              <textarea
                rows={3}
                value={profile.bio}
                onChange={(e) => onUpdateProfile({ bio: e.target.value })}
                className="mt-1 w-full resize-none rounded border border-white/12 bg-[#07070b] px-3 py-2 text-sm text-white outline-none focus:border-[#ff1e2d]/70"
              />
            </div>
          </section>

          {/* Add New Link Form */}
          {adding && (
            <section className="hud-panel-crimson rounded-xl p-4 space-y-3 animate-fade-up">
              <div className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#ff3b49]">
                New Signal Block
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  placeholder="Block title (e.g. Case Studies)"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="rounded border border-white/15 bg-[#07070b] px-3 py-2 text-sm text-white outline-none focus:border-[#ff1e2d]"
                />
                <input
                  placeholder="https://..."
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  className="rounded border border-white/15 bg-[#07070b] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#ff1e2d]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setAdding(false)}
                  className="rounded border border-white/15 px-3 py-1.5 font-mono text-[10px] uppercase text-[#9a9eab] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddLink}
                  className="rounded bg-[#ff1e2d] px-4 py-1.5 font-mono text-[10px] font-medium uppercase text-white hover:bg-[#ff3b49] cursor-pointer"
                >
                  Add Block
                </button>
              </div>
            </section>
          )}

          {/* Reorderable Link Blocks */}
          <section className="hud-panel rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-[11px] tracking-[0.18em] uppercase text-white">
                02 // Signal Blocks ({profile.links.filter((l) => l.enabled).length} live)
              </h2>
              <span className="font-mono text-[10px] text-[#7c808f]">
                Reorder with ↑ ↓ controls
              </span>
            </div>

            <div className="space-y-2.5">
              {profile.links.map((link, idx) => (
                <div
                  key={link.id}
                  className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-3 transition ${
                    link.enabled
                      ? 'border-white/10 bg-[#0b0b11]/85 hover:border-[#ff1e2d]/38'
                      : 'border-white/5 bg-white/[0.02] opacity-55'
                  }`}
                >
                  <div className="flex flex-col gap-0.5">
                    <button
                      onClick={() => moveLink(idx, -1)}
                      disabled={idx === 0}
                      className="text-[#6e727f] hover:text-white disabled:opacity-20 cursor-pointer"
                      aria-label="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => moveLink(idx, 1)}
                      disabled={idx === profile.links.length - 1}
                      className="text-[#6e727f] hover:text-white disabled:opacity-20 cursor-pointer"
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-white">{link.title}</span>
                      <span className="rounded bg-white/6 px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#9a9eab]">
                        {link.category}
                      </span>
                    </div>
                    <div className="truncate font-mono text-[10px] text-[#7c808f]">{link.subtitle}</div>
                  </div>

                  <div className="hidden sm:block text-right font-mono text-[10px] text-[#9a9eab]">
                    <div className="text-white font-medium">{link.taps.toLocaleString()}</div>
                    <div className="text-[9px] uppercase text-[#6e727f]">taps</div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleLink(link.id)}
                      className={`flex h-5 w-9 items-center rounded-full border p-0.5 transition cursor-pointer ${
                        link.enabled
                          ? 'border-[#ff1e2d] bg-[#ff1e2d]/30 justify-end'
                          : 'border-white/15 bg-white/5 justify-start'
                      }`}
                      aria-label="Toggle visibility"
                    >
                      <span className="h-3.5 w-3.5 rounded-full bg-white" />
                    </button>
                    <button
                      onClick={() => deleteLink(link.id)}
                      className="rounded p-1.5 text-[#6e727f] hover:bg-[#ff1e2d]/15 hover:text-[#ff3b49] cursor-pointer"
                      aria-label="Delete block"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Live Mobile NFC Card Preview */}
        <div className="xl:col-span-5 flex justify-center">
          <div className="sticky top-6 w-full max-w-[360px]">
            <div className="rounded-[34px] border border-[#ff1e2d]/35 bg-[#050507] p-3 shadow-[0_0_50px_rgba(255,30,45,0.16)]">
              <div className="overflow-hidden rounded-[26px] border border-white/10 bg-[#08080c] noid-ambient-aura noid-top-stripe">
                {/* Status notch */}
                <div className="flex items-center justify-between px-5 pt-4 pb-2 font-mono text-[9px] text-[#7c808f]">
                  <span>ORBIT // NFC</span>
                  <span className="inline-flex items-center gap-1 text-[#ff3b49]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#ff1e2d] animate-beacon" /> LIVE
                  </span>
                </div>

                {/* Avatar & Info */}
                <div className="px-5 pt-3 pb-4 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#ff1e2d]/50 bg-gradient-to-br from-[#23090d] to-[#0a0a0f] font-display text-xl font-bold text-white shadow-[0_0_24px_rgba(255,30,45,0.28)]">
                    {profile.avatarInitials}
                  </div>
                  <div className="mt-3 inline-flex items-center gap-1.5">
                    <h3 className="text-lg font-bold text-white">{profile.displayName}</h3>
                    {profile.verified && <CheckCircle2 className="h-4 w-4 text-[#ff3b49]" />}
                  </div>
                  <p className="font-mono text-[11px] text-[#ff3b49]">{profile.handle}</p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#8b8f9e]">
                    {profile.location}
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-[#b9bcc7]">{profile.bio}</p>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button
                      onClick={() => onNotify('Preview: vCard download triggered')}
                      className="rounded-md bg-[#ff1e2d] py-2 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-white cursor-pointer"
                    >
                      Save Contact
                    </button>
                    <button
                      onClick={() => onNotify('Preview: Direct message opened')}
                      className="rounded-md border border-white/15 bg-white/5 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#e4e6ed] cursor-pointer"
                    >
                      Connect
                    </button>
                  </div>
                </div>

                {/* Live Enabled Links */}
                <div className="space-y-2 px-4 pb-5">
                  {profile.links
                    .filter((l) => l.enabled)
                    .map((link) => (
                      <div
                        key={link.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0d0d14]/90 px-3.5 py-2.5 transition hover:border-[#ff1e2d]/50"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-white">{link.title}</div>
                          <div className="truncate font-mono text-[9px] text-[#7c808f]">
                            {link.subtitle}
                          </div>
                        </div>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#ff3b49]" />
                      </div>
                    ))}
                </div>

                <div className="flex items-center justify-between border-t border-white/8 bg-[#050507]/90 px-5 py-3">
                  <NoidWordmark size="sm" />
                  <span className="inline-flex items-center gap-1 font-mono text-[9px] text-[#7c808f]">
                    <span>{profile.serial}</span>
                    <ExternalLink className="h-2.5 w-2.5" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
