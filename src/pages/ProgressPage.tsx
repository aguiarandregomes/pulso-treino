import { Calendar, Dumbbell, Scale, TrendingUp, Trophy } from 'lucide-react';
import { getExerciseById } from '../data/exercises';
import { computeStrengthGainPercent } from '../engine/progressionEngine';
import type {
  ExerciseProgress,
  WeightEntry,
  WorkoutSession,
} from '../types/workout';

interface ProgressPageProps {
  sessions: WorkoutSession[];
  weights: WeightEntry[];
  progressMap: Record<string, ExerciseProgress>;
}

function WeightTrendChart({ weights }: { weights: WeightEntry[] }) {
  if (weights.length < 2) {
    return (
      <div className="flex h-24 items-center justify-center rounded-2xl bg-slate-50 text-xs font-medium text-slate-400">
        Registre seu peso 1× por semana para ver sua curva de ganho de massa
      </div>
    );
  }

  const recent = weights.slice(-10);
  const values = recent.map((w) => w.weightKg);
  const min = Math.min(...values) - 0.5;
  const max = Math.max(...values) + 0.5;
  const span = Math.max(1, max - min);

  const width = 300;
  const height = 84;
  const padX = 12;
  const padY = 12;

  const points = recent.map((w, idx) => {
    const x =
      padX + (idx / Math.max(1, recent.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((w.weightKg - min) / span) * (height - padY * 2);
    return { x, y, entry: w };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="rounded-2xl bg-slate-50 px-3 pt-3 pb-2">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-24 w-full">
        <polyline
          fill="none"
          stroke="#2563EB"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polyline}
        />
        {points.map((p, idx) => (
          <circle
            key={p.entry.id}
            cx={p.x}
            cy={p.y}
            r={idx === points.length - 1 ? 5 : 3.5}
            fill={idx === points.length - 1 ? '#2563EB' : '#FFFFFF'}
            stroke="#2563EB"
            strokeWidth="2.5"
          />
        ))}
      </svg>
      <div className="flex justify-between text-[11px] font-semibold text-slate-400 tabular-nums">
        <span>{recent[0].weightKg} kg</span>
        <span>{recent[recent.length - 1].weightKg} kg</span>
      </div>
    </div>
  );
}

export function ProgressPage({
  sessions,
  weights,
  progressMap,
}: ProgressPageProps) {
  const strengthGain = computeStrengthGainPercent(sessions);
  const totalPRs = sessions.reduce((acc, s) => acc + s.prsHit, 0);
  const latestWeight = weights[weights.length - 1]?.weightKg;
  const firstWeight = weights[0]?.weightKg;
  const weightDelta =
    latestWeight !== undefined && firstWeight !== undefined
      ? Number((latestWeight - firstWeight).toFixed(1))
      : 0;

  const topLifts = Object.values(progressMap)
    .filter((p) => p.calibrated && p.bestWeightKg > 0)
    .sort((a, b) => b.bestWeightKg - a.bestWeightKg)
    .slice(0, 5);

  return (
    <div className="mx-auto max-w-md px-5 pt-6 pb-nav-safe">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Seu Progresso
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          A prova simples de que você está ficando mais forte.
        </p>
      </header>

      {/* Resumo em 3 números claros */}
      <section className="mt-5 grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-white p-3.5 shadow-xs ring-1 ring-slate-200/80">
          <TrendingUp className="h-4 w-4 text-emerald-600" />
          <div className="mt-1.5 text-xl font-extrabold text-slate-900 tabular-nums">
            +{strengthGain}%
          </div>
          <div className="text-[11px] font-semibold text-slate-400">Força</div>
        </div>
        <div className="rounded-2xl bg-white p-3.5 shadow-xs ring-1 ring-slate-200/80">
          <Dumbbell className="h-4 w-4 text-blue-600" />
          <div className="mt-1.5 text-xl font-extrabold text-slate-900 tabular-nums">
            {sessions.length}
          </div>
          <div className="text-[11px] font-semibold text-slate-400">Treinos</div>
        </div>
        <div className="rounded-2xl bg-white p-3.5 shadow-xs ring-1 ring-slate-200/80">
          <Trophy className="h-4 w-4 text-amber-500" />
          <div className="mt-1.5 text-xl font-extrabold text-slate-900 tabular-nums">
            {totalPRs}
          </div>
          <div className="text-[11px] font-semibold text-slate-400">Recordes</div>
        </div>
      </section>

      {/* Curva de Peso Corporal */}
      <section className="mt-5 rounded-3xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Tendência de peso corporal
            </h2>
          </div>
          {weights.length > 1 && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                weightDelta >= 0
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {weightDelta >= 0 ? `+${weightDelta}` : weightDelta} kg
            </span>
          )}
        </div>
        <WeightTrendChart weights={weights} />
      </section>

      {/* Principais Cargas Calibradas */}
      {topLifts.length > 0 && (
        <section className="mt-5 rounded-3xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80">
          <h2 className="mb-3 text-sm font-bold text-slate-900">
            Suas melhores cargas
          </h2>
          <div className="space-y-2.5">
            {topLifts.map((item) => {
              const ex = getExerciseById(item.exerciseId);
              return (
                <div
                  key={item.exerciseId}
                  className="flex items-center justify-between border-b border-slate-100 pb-2.5 last:border-0 last:pb-0"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-800">
                      {ex.shortName}
                    </div>
                    <div className="text-xs text-slate-400">
                      Próxima meta: {item.currentWeightKg} kg × {item.targetReps}
                    </div>
                  </div>
                  <span className="rounded-xl bg-blue-50 px-3 py-1 text-sm font-extrabold text-blue-700 tabular-nums">
                    {item.bestWeightKg} kg
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Histórico Recente */}
      <section className="mt-5">
        <h2 className="mb-2.5 px-1 text-xs font-bold tracking-wide text-slate-400 uppercase">
          Últimos treinos
        </h2>
        {sessions.length === 0 ? (
          <div className="rounded-3xl bg-white p-6 text-center shadow-xs ring-1 ring-slate-200/80">
            <Calendar className="mx-auto h-7 w-7 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-600">
              Nenhum treino concluído ainda
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              Finalize seu 1º treino para começar a acompanhar sua evolução aqui.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {sessions.slice(0, 12).map((session) => {
              const dateLabel = new Date(session.finishedAt).toLocaleDateString(
                'pt-BR',
                { day: '2-digit', month: 'short' }
              );
              const mins = Math.max(1, Math.round(session.durationSeconds / 60));
              return (
                <div
                  key={session.id}
                  className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-extrabold text-slate-700">
                        {session.templateCode}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {session.templateTitle}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500 tabular-nums">
                      {dateLabel} · {mins} min · {session.totalSets} séries ·{' '}
                      {session.totalVolumeKg.toLocaleString('pt-BR')} kg
                    </div>
                  </div>
                  {session.prsHit > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
                      <Trophy className="h-3 w-3" />
                      {session.prsHit}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
