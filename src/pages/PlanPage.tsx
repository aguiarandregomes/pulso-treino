import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Clock, Play, Sparkles } from 'lucide-react';
import { getExerciseById, MUSCLE_LABELS } from '../data/exercises';
import { PROGRAM_PRESETS } from '../data/presets';
import { getCycleStatus, getPrescribedTarget } from '../engine/progressionEngine';
import type {
  ExerciseProgress,
  ProgramPresetId,
  TrainingProgram,
  UserProfile,
} from '../types/workout';

interface PlanPageProps {
  profile: UserProfile;
  program: TrainingProgram;
  progressMap: Record<string, ExerciseProgress>;
  onStartTemplate: (templateIndex: number) => void;
  onSelectPreset: (presetId: ProgramPresetId) => void;
}

export function PlanPage({
  profile,
  program,
  progressMap,
  onStartTemplate,
  onSelectPreset,
}: PlanPageProps) {
  const [expandedIndex, setExpandedIndex] = useState<number>(
    program.nextTemplateIndex
  );
  const cycle = getCycleStatus(program, profile.daysPerWeek);
  const activePresetId: ProgramPresetId =
    program.presetId ?? profile.presetId ?? 'auto';

  return (
    <div className="mx-auto max-w-md px-5 pt-6 pb-nav-safe">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Seu Plano
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">{program.splitName}</p>
      </header>

      {/* Card do Ciclo de 8 Semanas */}
      <section className="mt-4 rounded-3xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-bold text-slate-900">
              Ciclo {cycle.cycleNumber} · Semana {cycle.currentWeek} de{' '}
              {cycle.totalWeeks}
            </span>
          </div>
          <span className="text-xs font-bold text-blue-600 tabular-nums">
            {cycle.progressPercent}%
          </span>
        </div>
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-blue-600 transition-all"
            style={{ width: `${Math.max(4, cycle.progressPercent)}%` }}
          />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          <strong>Fila inteligente:</strong> se faltar um dia, seu próximo treino fica esperando sem atrasar o cronograma. A semana 8 aplica recuperação automática.
        </p>
      </section>

      {/* Lista de Treinos na Fila */}
      <section className="mt-5 space-y-3">
        {program.templates.map((tpl, idx) => {
          const isNext = idx === program.nextTemplateIndex;
          const isExpanded = expandedIndex === idx;
          const isRecovery = tpl.kind === 'recovery';

          return (
            <div
              key={tpl.id}
              className={`overflow-hidden rounded-3xl bg-white shadow-xs transition ${
                isNext
                  ? isRecovery
                    ? 'ring-2 ring-emerald-600'
                    : 'ring-2 ring-blue-600'
                  : 'ring-1 ring-slate-200/80'
              }`}
            >
              <button
                type="button"
                onClick={() => setExpandedIndex(isExpanded ? -1 : idx)}
                className="flex w-full items-center justify-between p-4 text-left"
              >
                <div className="pr-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-xl text-xs font-extrabold ${
                        isNext
                          ? isRecovery
                            ? 'bg-emerald-600 text-white'
                            : 'bg-blue-600 text-white'
                          : isRecovery
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {tpl.code}
                    </span>
                    <span className="text-base font-extrabold text-slate-900">
                      {tpl.title}
                    </span>
                    {isRecovery && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                        Recuperação ativa
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                    {isNext && (
                      <span
                        className={`font-bold ${
                          isRecovery ? 'text-emerald-600' : 'text-blue-600'
                        }`}
                      >
                        Próximo da fila ·
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />~{tpl.estimatedMinutes} min
                    </span>
                    <span>
                      · {tpl.exercises.length}{' '}
                      {isRecovery ? 'atividades' : 'exercícios'}
                    </span>
                  </div>
                </div>
                {isExpanded ? (
                  <ChevronUp className="h-5 w-5 shrink-0 text-slate-400" />
                ) : (
                  <ChevronDown className="h-5 w-5 shrink-0 text-slate-400" />
                )}
              </button>

              {isExpanded && (
                <div className="border-t border-slate-100 px-4 pt-3 pb-4">
                  <div className="space-y-2">
                    {tpl.exercises.map((planned) => {
                      const def = getExerciseById(planned.exerciseId);
                      const trackingUnit =
                        def.trackingUnit ??
                        (def.weightStep === 0 ? 'seconds' : 'reps');
                      const target = getPrescribedTarget(
                        planned,
                        progressMap[planned.exerciseId],
                        profile,
                        isRecovery ? false : cycle.isDeloadWeek
                      );
                      const goalText =
                        planned.repGoalLabel ??
                        (trackingUnit === 'minutes'
                          ? `${planned.minReps} min`
                          : `${target.sets}×${planned.minReps}–${planned.maxReps}`);
                      const badgeText =
                        trackingUnit === 'minutes'
                          ? planned.repGoalLabel ?? `${target.targetReps} min`
                          : trackingUnit === 'seconds'
                            ? `${target.targetReps}s`
                            : target.weightKg > 0
                              ? `${target.weightKg} kg`
                              : 'Corporal';

                      return (
                        <div
                          key={planned.exerciseId}
                          className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5"
                        >
                          <div className="pr-2">
                            <div className="text-sm font-bold text-slate-800">
                              {def.shortName}
                            </div>
                            <div className="text-[11px] font-medium text-slate-500">
                              {MUSCLE_LABELS[def.muscle]} ·{' '}
                              {trackingUnit === 'minutes'
                                ? goalText
                                : `${target.sets}× · ${goalText}`}
                            </div>
                          </div>
                          <span className="shrink-0 rounded-xl bg-white px-2.5 py-1 text-xs font-bold text-slate-700 ring-1 ring-slate-200/80 tabular-nums">
                            {badgeText}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => onStartTemplate(idx)}
                    className={`mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold transition active:scale-[0.99] ${
                      isRecovery
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                        : isNext
                          ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                          : 'bg-slate-900 text-white'
                    }`}
                  >
                    <Play className="h-4 w-4 fill-current" />
                    {isRecovery
                      ? `Fazer Dia ${tpl.code} agora`
                      : `Fazer Treino ${tpl.code} agora`}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Fichas Prontas (seleção em 1 toque) */}
      <section className="mt-7">
        <div className="mb-2.5 px-1">
          <h2 className="text-xs font-bold tracking-wide text-slate-400 uppercase">
            Fichas Prontas
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Troque de programa em 1 toque — seu histórico de cargas continua salvo.
          </p>
        </div>

        <div className="space-y-3">
          {PROGRAM_PRESETS.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <div
                key={preset.id}
                className={`rounded-3xl bg-white p-4 shadow-xs ${
                  isActive
                    ? 'ring-2 ring-emerald-500'
                    : 'ring-1 ring-slate-200/80'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold text-slate-900">
                      {preset.name}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      {preset.description}
                    </p>
                  </div>
                  {isActive && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                      <Check className="h-3 w-3" strokeWidth={3} />
                      Ativa
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {preset.summaryTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="mt-3.5">
                  {isActive ? (
                    <button
                      type="button"
                      onClick={() => onSelectPreset('auto')}
                      className="h-11 w-full rounded-2xl bg-slate-100 text-xs font-bold text-slate-700 transition hover:bg-slate-200"
                    >
                      Voltar para plano automático
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectPreset(preset.id)}
                      className="h-11 w-full rounded-2xl bg-slate-900 text-xs font-bold text-white transition hover:bg-slate-800 active:scale-[0.99]"
                    >
                      Ativar ficha pronta
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
