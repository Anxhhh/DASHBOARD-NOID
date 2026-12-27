import { useMemo, useState } from 'react';
import { Download, Mail, MapPin, Search, UserPlus } from 'lucide-react';
import { noidAudio } from '../../lib/audio';
import type { ConnectionLead } from '../../types/orbit';
import { SectionEyebrow, StatusBadge } from '../HudPrimitives';

interface ConnectionsViewProps {
  leads: ConnectionLead[];
  onUpdateStatus: (id: string, status: ConnectionLead['status']) => void;
  onAddLead: (lead: ConnectionLead) => void;
  onNotify: (msg: string) => void;
}

export function ConnectionsView({
  leads,
  onUpdateStatus,
  onAddLead,
  onNotify,
}: ConnectionsViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'ALL' | ConnectionLead['status']>('ALL');
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      const matchFilter = filter === 'ALL' || l.status === filter;
      const q = query.trim().toLowerCase();
      const matchQuery =
        !q ||
        l.name.toLowerCase().includes(q) ||
        l.company.toLowerCase().includes(q) ||
        l.location.toLowerCase().includes(q) ||
        l.tags.some((t) => t.toLowerCase().includes(q));
      return matchFilter && matchQuery;
    });
  }, [leads, query, filter]);

  const exportCsv = () => {
    const header = 'Name,Role,Company,Email,Location,Source Card,Status\n';
    const rows = filtered
      .map((l) =>
        [l.name, l.role, l.company, l.email, l.location, l.sourceCard, l.status]
          .map((v) => `"${v}"`)
          .join(',')
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'noid-orbit-connections.csv';
    a.click();
    URL.revokeObjectURL(url);
    noidAudio.playClick();
    onNotify(`Exported ${filtered.length} connections to CSV`);
  };

  const handleCreate = () => {
    if (!name.trim() || !email.trim()) return;
    onAddLead({
      id: `ld-${Date.now()}`,
      name: name.trim(),
      role: role.trim() || 'Creator',
      company: company.trim() || 'Independent',
      email: email.trim(),
      location: 'Bengaluru, IN',
      sourceCard: 'Obsidian Matte · 0842',
      tappedAt: 'Just now',
      status: 'NEW',
      tags: ['Manual Entry'],
      mutualTaps: 1,
    });
    setName('');
    setRole('');
    setCompany('');
    setEmail('');
    setAdding(false);
    noidAudio.playNfcTap();
    onNotify('Added new contact to Orbit crew directory');
  };

  const badgeTone = (s: ConnectionLead['status']) => {
    if (s === 'HOT') return 'crimson' as const;
    if (s === 'NEW') return 'emerald' as const;
    if (s === 'FOLLOW-UP') return 'amber' as const;
    return 'silver' as const;
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <SectionEyebrow>CREW // CONNECTIONS</SectionEyebrow>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Captured Signals & Leads<span className="noid-dot">.</span>
          </h1>
          <p className="mt-1 font-mono text-xs text-[#8b8f9e]">
            Every contact exchanged through NFC taps & QR scans across your NOID cards
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-2 rounded border border-white/14 bg-white/5 px-3.5 py-2 font-mono text-[11px] tracking-[0.12em] uppercase text-[#e4e6ed] hover:border-[#ff1e2d]/45 hover:text-white cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => {
              setAdding((v) => !v);
              noidAudio.playClick();
            }}
            className="inline-flex items-center gap-2 rounded border border-[#ff1e2d]/55 bg-[#ff1e2d]/18 px-3.5 py-2 font-mono text-[11px] font-medium tracking-[0.12em] uppercase text-white hover:bg-[#ff1e2d] cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Log Contact</span>
          </button>
        </div>
      </div>

      {adding && (
        <section className="hud-panel-crimson rounded-xl p-4 space-y-3 animate-fade-up">
          <div className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#ff3b49]">
            Add Connection Manually
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded border border-white/15 bg-[#07070b] px-3 py-2 text-sm text-white outline-none focus:border-[#ff1e2d]"
            />
            <input
              placeholder="Role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="rounded border border-white/15 bg-[#07070b] px-3 py-2 text-sm text-white outline-none focus:border-[#ff1e2d]"
            />
            <input
              placeholder="Company"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="rounded border border-white/15 bg-[#07070b] px-3 py-2 text-sm text-white outline-none focus:border-[#ff1e2d]"
            />
            <input
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded border border-white/15 bg-[#07070b] px-3 py-2 text-sm text-white outline-none focus:border-[#ff1e2d]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setAdding(false)}
              className="rounded border border-white/15 px-3 py-1.5 font-mono text-[10px] uppercase text-[#9a9eab] cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleCreate}
              className="rounded bg-[#ff1e2d] px-4 py-1.5 font-mono text-[10px] font-medium uppercase text-white hover:bg-[#ff3b49] cursor-pointer"
            >
              Save Contact
            </button>
          </div>
        </section>
      )}

      {/* Search & Status Filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e727f]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, company, city, tag..."
            className="w-full rounded-lg border border-white/12 bg-[#09090d]/90 py-2 pl-9 pr-3 text-sm text-white outline-none transition focus:border-[#ff1e2d]/60"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'HOT', 'NEW', 'FOLLOW-UP', 'SAVED'] as const).map((status) => (
            <button
              key={status}
              onClick={() => {
                setFilter(status);
                noidAudio.playClick();
              }}
              className={`rounded border px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase transition cursor-pointer ${
                filter === status
                  ? 'border-[#ff1e2d] bg-[#ff1e2d]/20 text-white'
                  : 'border-white/10 bg-white/[0.02] text-[#8b8f9e] hover:text-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Directory Table */}
      <section className="hud-panel overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/8 bg-[#07070b]/80 font-mono text-[10px] tracking-[0.18em] uppercase text-[#7c808f]">
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium hidden md:table-cell">Origin</th>
                <th className="px-4 py-3 font-medium hidden lg:table-cell">Source Card</th>
                <th className="px-4 py-3 font-medium">Tags</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {filtered.map((lead) => (
                <tr key={lead.id} className="transition hover:bg-[#ff1e2d]/[0.04]">
                  <td className="px-4 py-3.5">
                    <div className="font-medium text-white text-sm">{lead.name}</div>
                    <div className="font-mono text-[11px] text-[#7c808f]">
                      {lead.role} · {lead.company}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 hidden md:table-cell">
                    <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#c7c9d1]">
                      <MapPin className="h-3 w-3 text-[#ff3b49]" />
                      <span>{lead.location}</span>
                    </div>
                    <div className="font-mono text-[10px] text-[#6e727f]">{lead.tappedAt}</div>
                  </td>
                  <td className="px-4 py-3.5 hidden lg:table-cell font-mono text-[11px] text-[#9a9eab]">
                    {lead.sourceCard}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap gap-1">
                      {lead.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded border border-white/10 bg-white/4 px-1.5 py-0.5 font-mono text-[9px] text-[#b8bcc9]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <select
                      value={lead.status}
                      onChange={(e) => {
                        onUpdateStatus(lead.id, e.target.value as ConnectionLead['status']);
                        noidAudio.playClick();
                      }}
                      className="min-w-[104px] whitespace-nowrap rounded border border-white/14 bg-[#0b0b12] px-2.5 py-1 font-mono text-[10px] text-white outline-none focus:border-[#ff1e2d]"
                      aria-label={`Change status for ${lead.name}`}
                    >
                      <option value="HOT">HOT</option>
                      <option value="NEW">NEW</option>
                      <option value="FOLLOW-UP">FOLLOW-UP</option>
                      <option value="SAVED">SAVED</option>
                    </select>
                    <div className="mt-1 sm:hidden">
                      <StatusBadge label={lead.status} tone={badgeTone(lead.status)} />
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(lead.email).catch(() => {});
                        noidAudio.playClick();
                        onNotify(`Copied ${lead.email}`);
                      }}
                      className="inline-flex items-center gap-1 rounded border border-white/12 bg-white/5 px-2.5 py-1.5 font-mono text-[10px] text-[#d4d6de] hover:border-[#ff1e2d]/50 hover:text-white cursor-pointer"
                    >
                      <Mail className="h-3 w-3 text-[#ff3b49]" />
                      <span className="hidden sm:inline">Copy</span>
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center font-mono text-xs text-[#7c808f]">
                    No connections match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
