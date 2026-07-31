import Dashboard from './pages/Dashboard.jsx';

export default function App() {
  return (
    <div className="flex h-dvh flex-col bg-slate-100">

      {/* Top bar */}
      <header className="flex h-13 shrink-0 items-center justify-between bg-slate-900 px-4 py-2.5 sm:px-6">
        <div>
          <span className="text-[10px] uppercase tracking-widest text-slate-400">FOCAS Edu</span>
          <div className="text-sm font-black leading-tight text-white sm:text-base">
            RTI Day 2026 <span className="font-semibold text-emerald-400">— Mentor Panel</span>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto">
        <Dashboard />
        <footer className="pb-6 text-center text-[11px] text-slate-400">© 2026 FOCAS Edu</footer>
      </main>
    </div>
  );
}
