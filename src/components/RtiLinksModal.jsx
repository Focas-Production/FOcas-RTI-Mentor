/* ── RTI link grouping (matches Attendee schema) ───────────────── */
const RTI_GROUPS = [
  { key: 'group1RtiUrl', reviewKey: 'group1ReviewUrl', label: 'Group 1', subjects: [
    ['advancedAccounting', 'Advanced Accounting'],
    ['corporateLaw',       'Corporate Law'],
    ['incomeTaxLaw',       'Income Tax Law'],
    ['gst',                'GST'],
  ] },
  { key: 'group2RtiUrl', reviewKey: 'group2ReviewUrl', label: 'Group 2', subjects: [
    ['costandManagementAccounting', 'Cost & Management Accounting'],
    ['auditingEthics',              'Auditing & Ethics'],
    ['fm',                          'FM'],
    ['sm',                          'SM'],
  ] },
];

const normalizeHref = (u) => {
  try { new URL(u); return u; }
  catch { return '//' + u; }
};

// Flatten an attendee's RTI links into [{ group, subject, url, reviewUrl }] — used by Dashboard for counts.
export const collectRtiLinks = (a) => {
  const out = [];
  for (const g of RTI_GROUPS) {
    const obj = a[g.key] || {};
    const reviewObj = a[g.reviewKey] || {};
    for (const [field, label] of g.subjects) {
      const arr = Array.isArray(obj[field]) ? obj[field] : [];
      const reviewUrl = typeof reviewObj[field] === 'string' ? reviewObj[field] : '';
      arr.filter(Boolean).forEach(url => out.push({ group: g.label, subject: label, url, reviewUrl }));
      if (!arr.filter(Boolean).length && reviewUrl) {
        out.push({ group: g.label, subject: label, url: '', reviewUrl });
      }
    }
  }
  return out;
};

/* Read-only popup — mentors can open RTI links and marked-answer reviews, not edit them. */
export default function RtiLinksModal({ attendee, onClose }) {
  const sel = attendee.groupSelection;
  const groupHasData = (g) => {
    const urls    = attendee[g.key] || {};
    const reviews = attendee[g.reviewKey] || {};
    return g.subjects.some(([f]) =>
      (Array.isArray(urls[f]) && urls[f].filter(Boolean).length) || reviews[f]);
  };
  const groups = RTI_GROUPS.filter(g =>
    sel === 'Both Group' ||
    (g.key === 'group1RtiUrl' ? sel === 'Group 1' : sel === 'Group 2') ||
    groupHasData(g)
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/45 p-4 sm:p-6"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-md flex-col rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <div className="text-base font-black text-slate-900">RTI Links & Reviews</div>
            <div className="text-xs text-slate-400">{attendee.name}</div>
          </div>
          <button
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-lg font-bold text-slate-500"
          >
            ×
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4">
          {groups.length === 0 && (
            <div className="py-10 text-center text-sm text-slate-400">No links available yet.</div>
          )}
          {groups.map(g => (
            <div key={g.key} className="mb-3">
              <div className="mb-1 mt-2 text-xs font-extrabold uppercase tracking-wider text-emerald-600">
                {g.label}
              </div>
              {g.subjects.map(([field, label]) => {
                const urls      = ((attendee[g.key] || {})[field] || []).filter(Boolean);
                const reviewUrl = (attendee[g.reviewKey] || {})[field] || '';
                return (
                  <div key={field} className="border-b border-slate-100 py-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-slate-600">{label}</span>
                      <span className="flex flex-wrap items-center justify-end gap-1.5">
                        {urls.length === 0 && !reviewUrl && (
                          <span className="text-xs text-slate-300">—</span>
                        )}
                        {urls.map((u, i) => (
                          <a
                            key={i}
                            href={normalizeHref(u)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="whitespace-nowrap rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700"
                          >
                            🔗 Open{urls.length > 1 ? ` ${i + 1}` : ''}
                          </a>
                        ))}
                        {reviewUrl && (
                          <a
                            href={normalizeHref(reviewUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="whitespace-nowrap rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700"
                          >
                            📄 Review
                          </a>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
