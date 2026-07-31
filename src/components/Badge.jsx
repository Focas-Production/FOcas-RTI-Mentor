const BADGE_MAP = {
  'true':       'bg-cyan-100 text-cyan-700',
  'false':      'bg-slate-100 text-slate-500',
  'Group 1':    'bg-violet-100 text-violet-700',
  'Group 2':    'bg-blue-100 text-blue-700',
  'Both Group': 'bg-yellow-100 text-yellow-800',
};

export default function Badge({ value }) {
  const cls = BADGE_MAP[String(value)] || 'bg-slate-100 text-slate-500';
  const txt = value === true || value === 'true' ? '✓ Attended'
            : value === false || value === 'false' ? 'Not Attended'
            : value;
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${cls}`}>
      {txt}
    </span>
  );
}
