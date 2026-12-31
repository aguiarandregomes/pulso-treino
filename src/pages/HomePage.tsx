import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Flame,
  Minus,
  Play,
  Plus,
  Scale,
  Sparkles,
  Trophy,
  Utensils,
} from 'lucide-react';
import { APP_CONFIG } from '../config/app';
import { getExerciseById, MUSCLE_LABELS } from '../data/exercises';
import {
  computeStrengthGainPercent,
  getCycleStatus,
  getWorkoutsThisWeek,
} from '../engine/progressionEngine';
import { getTodayKey } from '../hooks/useAppState';
import type {
  ActiveWorkoutDraft,
  ProteinDayLog,
  TrainingProgram,
  UserProfile,
  WeightEntry,
  WorkoutSession,
} from '../types/workout';

interface HomePageProps {
  profile: UserProfile;
  program: TrainingProgram;
  sessions: WorkoutSession[];
  weights: WeightEntry[];
  proteinLogs: Record<string, ProteinDayLog>;
  activeDraft: ActiveWorkoutDraft | null;
  onStartWorkout: (templateIndex?: number) => void;
  onResumeWorkout: () => void;
  onAddProtein: (delta: 1 | -1) => void;
  onLogWeight: (weightKg: number) => void;
  onOpenPlan: () => void;
}

export function HomePage({
  profile,
  program,
  sessions,
  weights,
  proteinLogs,
  activeDraft,
  onStartWorkout,
  onResumeWorkout,
  onAddProtein,
  onLogWeight,
  onOpenPlan,
}: HomePageProps) {
  const [editingWeight, setEditingWeight] = useState(false);
  const [draftWeight, setDraftWeight] = useState(profile.weightKg);

  const nextTemplate =
    program.templates[program.nextTemplateIndex] ?? program.templates[0];
  const isRecoveryNext = nextTemplate.kind === 'recovery';
  const cycle = getCycleStatus(program, profile.daysPerWeek);
  const workoutsThisWeek = getWorkoutsThisWeek(sessions);
  const strengthGainPct = computeStrengthGainPercent(sessions);
  const totalPRs = sessions.reduce((acc, s) => acc + s.prsHit, 0);

  const todayProtein = proteinLogs[getTodayKey()];
  const proteinGrams = todayProtein?.grams ?? 0;
  const proteinServings = todayProtein?.servings ?? 0;
  const proteinGoal = profile.proteinGoalGrams;
  const targetServings = Math.max(
    1,
    Math.round(proteinGoal / APP_CONFIG.proteinServingGrams)
  );
  const proteinPct = Math.min(100, Math.round((proteinGrams / Math.max(1, proteinGoal)) * 100));

  const latestWeight = weights[weights.length - 1]?.weightKg ?? profile.weightKg;
  const firstWeight = weights[0]?.weightKg ?? latestWeight;
  const weightDelta = Number((latestWeight - firstWeight).toFixed(1));

  // Músculos únicos do próximo treino para prévia visual rápida
  const nextMuscles = Array.from(
    new Set(nextTemplate.exercises.map((e) => MUSCLE_LABELS[getExerciseById(e.exerciseId).muscle]))
  ).slice(0, 4);

  const greetingHour = new Date().getHours();
  const greeting =
    greetingHour < 12 ? 'Bom dia' : greetingHour < 18 ? 'Boa tarde' : 'Boa noite';

  return (
    <div className="mx-auto max-w-md px-5 pt-6 pb-nav-safe">
      {/* Topo limpo */}
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            {greeting}, {profile.name}
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {APP_CONFIG.name}
          </h1>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ring-1 ${
            cycle.isDeloadWeek
              ? 'bg-amber-50 text-amber-800 ring-amber-200'
              : 'bg-white text-slate-700 ring-slate-200'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 text-blue-600" />
          {cycle.isDeloadWeek
            ? 'Semana Leve'
            : `Semana ${cycle.currentWeek} de ${cycle.totalWeeks}`}
        </span>
      </header>

      {/* Banner caso haja um treino em andamento */}
      {activeDraft && (
        <button
          type="button"
          onClick={onResumeWorkout}
          className="mt-4 flex w-full items-center justify-between rounded-2xl bg-emerald-600 px-4 py-3.5 text-left text-white shadow-md shadow-emerald-600/20 transition active:scale-[0.99]"
        >
          <div>
            <div className="text-xs font-bold tracking-wide text-emerald-100 uppercase">
              Treino em andamento
            </div>
            <div className="text-sm font-extrabold">
              Continuar Treino {activeDraft.templateCode} · {activeDraft.templateTitle}
            </div>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20">
            <Play className="h-4 w-4 fill-current" />
          </span>
        </button>
      )}

      {/* CARD PRINCIPAL: Próximo Treino na Fila Inteligente */}
      <section className="mt-5 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80">
        <div className="flex items-center justify-between">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
              isRecoveryNext
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-blue-50 text-blue-700'
            }`}
          >
            Próximo da sua fila · {isRecoveryNext ? 'Dia' : 'Treino'}{' '}
            {nextTemplate.code}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
            <Clock className="h-3.5 w-3.5" />~{nextTemplate.estimatedMinutes} min
          </span>
        </div>

        <h2 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900">
          {nextTemplate.title}
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">{nextTemplate.subtitle}</p>

        {cycle.isDeloadWeek && !isRecoveryNext && (
          <div className="mt-3 rounded-2xl bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900 ring-1 ring-amber-200/80">
            <strong>Semana de Recuperação Inteligente:</strong> cargas e séries um pouco mais leves hoje para seus músculos consolidarem o crescimento.
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-1.5">
          {nextMuscles.map((muscle) => (
            <span
              key={muscle}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600"
            >
              {muscle}
            </span>
          ))}
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
            {nextTemplate.exercises.length}{' '}
            {isRecoveryNext ? 'atividades' : 'exercícios'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            if (activeDraft && activeDraft.templateId === nextTemplate.id) {
              onResumeWorkout();
            } else {
              onStartWorkout();
            }
          }}
          className={`mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-base font-bold text-white shadow-lg transition active:scale-[0.99] ${
            isRecoveryNext
              ? 'bg-emerald-600 shadow-emerald-600/25 hover:bg-emerald-700'
              : 'bg-blue-600 shadow-blue-600/25 hover:bg-blue-700'
          }`}
        >
          <Play className="h-5 w-5 fill-current" />
          {activeDraft && activeDraft.templateId === nextTemplate.id
            ? `Continuar ${isRecoveryNext ? 'Dia' : 'Treino'} ${nextTemplate.code}`
            : isRecoveryNext
              ? `Iniciar Recuperação (Dia ${nextTemplate.code})`
              : `Começar Treino ${nextTemplate.code}`}
        </button>

        <button
          type="button"
          onClick={onOpenPlan}
          className="mt-2.5 w-full py-1 text-center text-xs font-semibold text-slate-500 hover:text-blue-600"
        >
          Ver fila completa de treinos
        </button>
      </section>

      {/* RESUMO ULTRA-SIMPLES DE RESULTADO (2 cards) */}
      <section className="mt-4 grid grid-cols-2 gap-3">
        {/* Meta Semanal */}
        <div className="rounded-3xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <Flame className="h-4 w-4 text-orange-500" />
            Esta semana
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {workoutsThisWeek}
            </span>
            <span className="text-sm font-semibold text-slate-400 tabular-nums">
              de {profile.daysPerWeek}
            </span>
          </div>
          <div className="mt-2.5 flex gap-1.5">
            {Array.from({ length: profile.daysPerWeek }).map((_, idx) => (
              <span
                key={idx}
                className={`h-2 flex-1 rounded-full ${
                  idx < workoutsThisWeek ? 'bg-emerald-500' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Evolução de Força */}
        <div className="rounded-3xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <Trophy className="h-4 w-4 text-amber-500" />
            Evolução
          </div>
          <div className="mt-2">
            {strengthGainPct > 0 ? (
              <>
                <div className="text-2xl font-extrabold text-emerald-600 tabular-nums">
                  +{strengthGainPct}%
                </div>
                <div className="mt-0.5 text-xs font-medium text-slate-500">
                  mais forte · {totalPRs} {totalPRs === 1 ? 'recorde' : 'recordes'}
                </div>
              </>
            ) : sessions.length > 0 ? (
              <>
                <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
                  {sessions.length}
                </div>
                <div className="mt-0.5 text-xs font-medium text-slate-500">
                  {sessions.length === 1 ? 'treino concluído' : 'treinos concluídos'}
                </div>
              </>
            ) : (
              <>
                <div className="text-lg font-extrabold text-blue-600">Dia 1</div>
                <div className="mt-0.5 text-xs font-medium text-slate-500">
                  Pronto para calibrar
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* PÍLULA DE RESULTADO: Proteína + Peso Corporal (opcional, sem contar calorias) */}
      <section className="mt-6">
        <div className="mb-2.5 flex items-center justify-between px-1">
          <h3 className="text-xs font-bold tracking-wide text-slate-400 uppercase">
            Pílula de Resultado (Opcional)
          </h3>
          <span className="text-[11px] font-medium text-slate-400">
            Sem contar calorias
          </span>
        </div>

        {/* Proteína do Dia */}
        <div className="rounded-3xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Utensils className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-bold text-slate-900">
                  Proteína de hoje
                </div>
                <div className="text-xs text-slate-500 tabular-nums">
                  {proteinGrams}g de {proteinGoal}g ({proteinServings}/{targetServings} porções)
                </div>
              </div>
            </div>
            {proteinPct >= 100 && (
              <CheckCircle2 className="h-6 w-6 text-emerald-500" />
            )}
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${proteinPct}%` }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-[11px] leading-tight text-slate-400">
              1 porção ≈ 1 filé de frango/carne, 1 scoop whey ou 4 ovos
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              {proteinServings > 0 && (
                <button
                  type="button"
                  onClick={() => onAddProtein(-1)}
                  aria-label="Remover 1 porção"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition active:scale-95"
                >
                  <Minus className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onAddProtein(1)}
                className="flex h-10 items-center gap-1 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-95"
              >
                <Plus className="h-4 w-4" />1 porção
              </button>
            </div>
          </div>
        </div>

        {/* Check-in Semanal de Peso Corporal */}
        <div className="mt-3 rounded-3xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <Scale className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-bold text-slate-900">
                  Peso corporal (1×/sem)
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                  <span className="font-bold text-slate-800">{latestWeight} kg</span>
                  {weights.length > 1 && (
                    <span
                      className={`font-semibold ${
                        weightDelta >= 0 ? 'text-emerald-600' : 'text-amber-600'
                      }`}
                    >
                      {weightDelta >= 0 ? `+${weightDelta}` : weightDelta} kg desde o início
                    </span>
                  )}
                </div>
              </div>
            </div>

            {!editingWeight && (
              <button
                type="button"
                onClick={() => {
                  setDraftWeight(latestWeight);
                  setEditingWeight(true);
                }}
                className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-200"
              >
                Atualizar
              </button>
            )}
          </div>

          {editingWeight && (
            <div className="mt-3.5 flex items-center justify-between gap-2 rounded-2xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setDraftWeight((w) => Number(Math.max(35, w - 0.1).toFixed(1)))
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-white font-bold text-slate-700 shadow-xs ring-1 ring-slate-200 active:scale-95"
                >
                  −
                </button>
                <span className="min-w-[76px] text-center text-lg font-extrabold text-slate-900 tabular-nums">
                  {draftWeight.toFixed(1)} kg
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDraftWeight((w) => Number(Math.min(200, w + 0.1).toFixed(1)))
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-white font-bold text-slate-700 shadow-xs ring-1 ring-slate-200 active:scale-95"
                >
                  +
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditingWeight(false)}
                  className="rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-500"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLogWeight(draftWeight);
                    setEditingWeight(false);
                  }}
                  className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white"
                >
                  Salvar
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
