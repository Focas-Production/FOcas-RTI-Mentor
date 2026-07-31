import { useState, useEffect } from 'react';
import { api } from '../lib/api.js';
import Badge from '../components/Badge.jsx';
import CopyButton from '../components/CopyButton.jsx';
import RtiLinksModal, { collectRtiLinks } from '../components/RtiLinksModal.jsx';

const EMPTY = { q: '', attended: '', groupSelection: '' };

/* ── stat card definitions (paid users only) ────────────────────── */
const STATS = [
  { key: 'paid',      label: 'Paid Students', color: 'text-green-600',  bg: 'bg-green-50 border-green-200'   },
  { key: 'attended',  label: 'Attended',      color: 'text-cyan-600',   bg: 'bg-cyan-50 border-cyan-200'     },
  { key: 'absent',    label: 'Not Attended',  color: 'text-red-600',    bg: 'bg-red-50 border-red-200'       },
  { key: 'group1',    label: 'Group 1',       color: 'text-violet-600', bg: 'bg-violet-50 border-violet-200' },
  { key: 'group2',    label: 'Group 2',       color: 'text-sky-700',    bg: 'bg-sky-50 border-sky-200'       },
  { key: 'bothGroup', label: 'Both Group',    color: 'text-amber-700',  bg: 'bg-amber-50 border-amber-200'   },
];

export default function Dashboard() {
  const [stats,      setStats]      = useState({});
  const [rows,       setRows]       = useState([]);
  const [total,      setTotal]      = useState(0);
  const [page,       setPage]       = useState(1);
  const [pages,      setPages]      = useState(1);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');
  const [filters,    setFilters]    = useState(EMPTY);
  const [inputQ,     setInputQ]     = useState('');
  const [linksModal, setLinksModal] = useState(null);
  const [marking,    setMarking]    = useState(null); // attendee id being marked
  const [limit,      setLimit]      = useState(20);

  /* ── data fetchers ─────────────────────────────────────────────── */
  const fetchStats = async () => {
    try {
      const d = await api.get('/api/attendees/stats').then(r => r.json());
      if (d.success) setStats(d.stats);
    } catch (_) {}
  };

  const fetchRows = async (p = 1, f = filters, lim = limit) => {
    setLoading(true); setError('');
    // Mentors only ever see paid students.
    const q = new URLSearchParams({ page: p, limit: lim, paymentStatus: 'paid' });
    if (f.q)               q.set('q', f.q);
    if (f.attended !== '') q.set('attended', f.attended);
    if (f.groupSelection)  q.set('groupSelection', f.groupSelection);
    try {
      const d = await api.get(`/api/attendees/search?${q}`).then(r => r.json());
      if (d.success) { setRows(d.attendees); setTotal(d.total); setPages(d.pages || 1); setPage(p); }
      else setError('Failed to load data.');
    } catch (_) { setError('Cannot reach backend — check VITE_BACKEND_URL in .env'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchStats(); fetchRows(1, EMPTY); }, []);

  const apply = () => { const f = { ...filters, q: inputQ }; setFilters(f); fetchRows(1, f); fetchStats(); };
  const clear = () => { setInputQ(''); setFilters(EMPTY); fetchRows(1, EMPTY); fetchStats(); };
  const setF  = (k, v) => setFilters(f => ({ ...f, [k]: v }));

  /* ── mark attended ─────────────────────────────────────────────── */
  const markAttended = async (id) => {
    setMarking(id);
    const d = await api.post('/api/attendees/verify', { qrData: id })
      .then(r => r.json()).catch(() => null);
    setMarking(null);
    if (!d) return alert('Network error');
    if (d.success || d.message === 'Already scanned') {
      setRows(prev => prev.map(a => a._id === id ? { ...a, attended: true, scanTime: d.attendee?.scanTime || new Date() } : a));
      fetchStats();
    } else {
      alert(d.message || 'Could not mark attendance');
    }
  };

  const selectCls = 'min-w-0 cursor-pointer rounded-lg border-[1.5px] border-slate-200 bg-white px-2.5 py-2 text-[13px] text-slate-600 outline-none focus:border-emerald-500';

  /* ── link / review count buttons (shared by table + cards) ─────── */
  const LinkButtons = ({ a }) => {
    const links   = collectRtiLinks(a);
    const nLinks  = links.filter(l => l.url).length;
    const nReview = new Set(links.filter(l => l.reviewUrl).map(l => `${l.group}/${l.subject}`)).size;
    return (
      <span className="inline-flex items-center gap-1.5">
        <button
          onClick={() => setLinksModal(a)}
          className="whitespace-nowrap rounded-md border-[1.5px] border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-700"
        >
          🔗 RTI ({nLinks})
        </button>
        <button
          onClick={() => setLinksModal(a)}
          title="Answer-sheet reviews"
          className={`whitespace-nowrap rounded-md border-[1.5px] px-2.5 py-1.5 text-xs font-bold ${
            nReview
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-slate-200 bg-slate-50 text-slate-400'
          }`}
        >
          📄 {nReview}
        </button>
      </span>
    );
  };

  const MarkButton = ({ a, full = false }) => (
    a.attended ? (
      <span className="text-xs font-bold text-green-600">✓ Done</span>
    ) : (
      <button
        onClick={() => markAttended(a._id)}
        disabled={marking === a._id}
        className={`whitespace-nowrap rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition-opacity active:opacity-80 disabled:opacity-60 ${full ? 'w-full py-2' : ''}`}
      >
        {marking === a._id ? 'Marking…' : 'Mark Attended'}
      </button>
    )
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-5">

      {/* ── Header ──────────────────────────────────────────────────── */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-900 sm:text-2xl">Students</h1>
          <p className="mt-0.5 text-xs text-slate-400">RTI Day 2026 — mentor attendance panel</p>
        </div>
        <button
          onClick={() => { fetchStats(); fetchRows(page, filters); }}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-bold text-white active:opacity-80"
        >
          ↻ Refresh
        </button>
      </div>

      {/* ── Stat cards ──────────────────────────────────────────────── */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {STATS.map(s => (
          <div key={s.key} className={`rounded-xl border-[1.5px] px-4 py-3.5 ${s.bg}`}>
            <div className={`text-2xl font-black leading-none sm:text-[26px] ${s.color}`}>
              {stats[s.key] ?? '—'}
            </div>
            <div className="mt-1.5 text-[11px] font-semibold text-slate-500">{s.label}</div>
          </div>
        ))}
      </div>

      {/* ── Filter bar ──────────────────────────────────────────────── */}
      <div className="mb-4 rounded-2xl border-[1.5px] border-slate-200 bg-white p-4 sm:px-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <input
            className="min-w-0 flex-1 rounded-lg border-[1.5px] border-slate-200 px-3.5 py-2 text-[13px] text-slate-600 outline-none focus:border-emerald-500 sm:basis-52"
            placeholder="🔍  Search name / phone…"
            value={inputQ}
            onChange={e => setInputQ(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && apply()}
          />
          <div className="grid grid-cols-2 gap-2.5 sm:contents">
            <select className={selectCls} value={filters.attended} onChange={e => setF('attended', e.target.value)}>
              <option value="">All Attendance</option>
              <option value="true">Attended</option>
              <option value="false">Not Attended</option>
            </select>
            <select className={selectCls} value={filters.groupSelection} onChange={e => setF('groupSelection', e.target.value)}>
              <option value="">All Groups</option>
              <option value="Group 1">Group 1</option>
              <option value="Group 2">Group 2</option>
              <option value="Both Group">Both Group</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={apply} className="flex-1 rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-bold text-white active:opacity-80 sm:flex-none">
              Apply
            </button>
            <button onClick={clear} className="flex-1 rounded-lg bg-slate-100 px-4 py-2 text-[13px] font-bold text-slate-500 active:opacity-80 sm:flex-none">
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* ── Error banner ────────────────────────────────────────────── */}
      {error && (
        <div className="mb-3.5 rounded-xl border-[1.5px] border-red-200 bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-600">
          ⚠️ {error}
        </div>
      )}

      {/* ── Mobile: card list ───────────────────────────────────────── */}
      <div className="space-y-3 md:hidden">
        {loading && (
          <div className="rounded-2xl border-[1.5px] border-slate-200 bg-white py-14 text-center text-sm text-slate-400">Loading…</div>
        )}
        {!loading && rows.length === 0 && (
          <div className="rounded-2xl border-[1.5px] border-slate-200 bg-white py-14 text-center text-sm text-slate-400">No students found.</div>
        )}
        {!loading && rows.map((a, i) => (
          <div key={a._id} className="rounded-2xl border-[1.5px] border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-slate-900">
                  <span className="mr-1.5 text-xs font-semibold text-slate-400">{(page - 1) * limit + i + 1}.</span>
                  {a.name}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[13px] text-slate-500">
                  <a href={`tel:${a.phone}`} className="underline-offset-2 hover:underline">{a.phone}</a>
                  <CopyButton value={a.phone} />
                </div>
              </div>
              <Badge value={a.groupSelection} />
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <LinkButtons a={a} />
              <Badge value={String(a.attended)} />
            </div>
            <div className="mt-3">
              <MarkButton a={a} full />
            </div>
          </div>
        ))}
      </div>

      {/* ── Desktop: table ──────────────────────────────────────────── */}
      <div className="hidden overflow-hidden rounded-2xl border-[1.5px] border-slate-200 bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="border-b-[1.5px] border-slate-200 bg-slate-50">
                {['S.No', 'Name', 'Phone', 'Group', 'Attended', 'RTI Link', 'Action'].map(h => (
                  <th key={h} className="whitespace-nowrap px-3.5 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={7} className="px-3.5 py-14 text-center text-slate-400">Loading…</td></tr>
              )}
              {!loading && rows.length === 0 && (
                <tr><td colSpan={7} className="px-3.5 py-14 text-center text-slate-400">No students found.</td></tr>
              )}
              {!loading && rows.map((a, i) => (
                <tr key={a._id} className="border-b border-slate-100 transition-colors hover:bg-slate-50">
                  <td className="px-3.5 py-3 text-xs text-slate-400">{(page - 1) * limit + i + 1}</td>
                  <td className="whitespace-nowrap px-3.5 py-3 font-bold text-slate-900">{a.name}</td>
                  <td className="whitespace-nowrap px-3.5 py-3 text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      {a.phone}
                      <CopyButton value={a.phone} />
                    </span>
                  </td>
                  <td className="px-3.5 py-3"><Badge value={a.groupSelection} /></td>
                  <td className="px-3.5 py-3"><Badge value={String(a.attended)} /></td>
                  <td className="px-3.5 py-3"><LinkButtons a={a} /></td>
                  <td className="px-3.5 py-3"><MarkButton a={a} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Pagination ──────────────────────────────────────────────── */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-[1.5px] border-slate-200 bg-white px-4 py-3 md:mt-0 md:rounded-t-none md:border-t-0">
        <span className="flex items-center gap-2 text-xs text-slate-400">
          Showing <strong className="text-slate-600">{rows.length}</strong> of <strong className="text-slate-600">{total}</strong>
          <select
            value={limit}
            onChange={e => { const lim = Number(e.target.value); setLimit(lim); fetchRows(1, filters, lim); }}
            className="cursor-pointer rounded-lg border-[1.5px] border-slate-200 bg-white px-2 py-1 text-xs text-slate-600 outline-none"
          >
            {[20, 50, 100, 250, 500].map(n => (
              <option key={n} value={n}>{n} / page</option>
            ))}
          </select>
        </span>
        <div className="flex items-center gap-1.5">
          <button
            disabled={page <= 1}
            onClick={() => fetchRows(page - 1, filters)}
            className="rounded-lg border-[1.5px] border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            ← Prev
          </button>
          <button
            disabled={page >= pages}
            onClick={() => fetchRows(page + 1, filters)}
            className="rounded-lg border-[1.5px] border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next →
          </button>
          <span className="px-1 text-xs font-semibold text-slate-500">{page} / {pages}</span>
        </div>
      </div>

      {/* ── RTI links popup ─────────────────────────────────────────── */}
      {linksModal && (
        <RtiLinksModal attendee={linksModal} onClose={() => setLinksModal(null)} />
      )}
    </div>
  );
}
