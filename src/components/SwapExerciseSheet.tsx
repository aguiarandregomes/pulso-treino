import { ArrowDownToLine, RefreshCw, X } from 'lucide-react';
import { EQUIPMENT_LABELS, getExerciseById } from '../data/exercises';
import { getSafeSubstitutes, getStarterWeight } from '../engine/programGenerator';
import type { ExerciseDefinition, ExerciseProgress, UserProfile } from '../types/workout';

interface SwapExerciseSheetProps {
  open: boolean;
  currentExerciseId: string;
  queueExerciseIds: string[];
  canDefer: boolean;
  user: UserProfile;
  progressMap: Record<string, ExerciseProgress>;
  onClose: () => void;
  onDeferToEnd: () => void;
  onSwapTo: (replacement: ExerciseDefinition) => void;
}

export function SwapExerciseSheet({
  open,
  currentExerciseId,
  queueExerciseIds,
  canDefer,
  user,
  progressMap,
  onClose,
  onDeferToEnd,
  onSwapTo,
}: SwapExerciseSheetProps) {
  if (!open) return null;

  const current = getExerciseById(currentExerciseId);
  const substitutes = getSafeSubstitutes(
    currentExerciseId,
    user.limitations,
    queueExerciseIds
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl bg-white px-5 pt-4 pb-6 shadow-2xl"
        style={{ paddingBottom: 'calc(1.5rem + var(--safe-bottom))' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Aparelho ocupado?</h2>
            <p className="text-sm text-slate-500">
              Resolva em 1 toque sem perder o ritmo do treino.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {canDefer && (
          <button
            type="button"
            onClick={() => {
              onDeferToEnd();
              onClose();
            }}
            className="mt-4 flex w-full items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3.5 text-left transition active:scale-[0.99]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
              <ArrowDownToLine className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-bold text-slate-900">
                Fazer {current.shortName} depois
              </div>
              <div className="text-xs text-slate-600">
                Joga para o final do treino de hoje e já pula para o próximo
              </div>
            </div>
          </button>
        )}

        <div className="mt-5">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-400 uppercase">
            <RefreshCw className="h-3.5 w-3.5" />
            Ou trocar por equivalente agora
          </div>

          <div className="space-y-2.5">
            {substitutes.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 p-4 text-center text-xs font-medium text-slate-500 ring-1 ring-slate-200/80">
                Os outros exercícios deste grupo já estão no treino de hoje.{' '}
                {canDefer
                  ? 'Use "Fazer depois" acima para pular este aparelho por enquanto.'
                  : 'Aguarde o aparelho liberar ou ajuste a carga para finalizar.'}
              </div>
            ) : (
              substitutes.map((sub) => {
                const saved = progressMap[sub.id];
                const suggestedWeight = saved
                  ? saved.currentWeightKg
                  : getStarterWeight(sub, user);

                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      onSwapTo(sub);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-left transition hover:border-blue-300 hover:bg-blue-50/40 active:scale-[0.99]"
                  >
                    <div className="pr-3">
                      <div className="text-sm font-bold text-slate-900">
                        {sub.name}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {EQUIPMENT_LABELS[sub.equipment]} · {sub.minReps}–{sub.maxReps} reps
                      </div>
                    </div>
                    <span className="shrink-0 rounded-xl bg-white px-2.5 py-1.5 text-xs font-bold text-blue-700 shadow-xs ring-1 ring-slate-200 tabular-nums">
                      {suggestedWeight > 0 ? `${suggestedWeight} kg` : 'Livre'}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
