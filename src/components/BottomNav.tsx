import { CalendarCheck2, Home, Settings, TrendingUp } from 'lucide-react';

export type TabKey = 'home' | 'plan' | 'progress' | 'settings';

interface BottomNavProps {
  activeTab: TabKey;
  onChange: (tab: TabKey) => void;
}

const ITEMS: Array<{ key: TabKey; label: string; icon: typeof Home }> = [
  { key: 'home', label: 'Início', icon: Home },
  { key: 'plan', label: 'Plano', icon: CalendarCheck2 },
  { key: 'progress', label: 'Progresso', icon: TrendingUp },
  { key: 'settings', label: 'Ajustes', icon: Settings },
];

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-md"
      style={{ paddingBottom: 'var(--safe-bottom)' }}
    >
      <div className="mx-auto grid max-w-md grid-cols-4 px-2 py-1.5">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onChange(item.key)}
              className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-2xl transition-colors ${
                isActive
                  ? 'text-blue-600'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 2} />
              <span className="text-[11px] font-semibold">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
