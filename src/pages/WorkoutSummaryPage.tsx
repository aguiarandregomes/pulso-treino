import { ArrowRight, CheckCircle2, Clock, Dumbbell, Sparkles, Trophy } from 'lucide-react';
import { getExerciseById } from '../data/exercises';
import type { WorkoutSession } from '../types/workout';

interface WorkoutSummaryPageProps {
  session: WorkoutSession;
  onDone: () => void;
}

export function WorkoutSummaryPage({ session, onDone }: WorkoutSummaryPageProps) {
  const durationMinutes = Math.max(1, Math.round(session.durationSeconds / 60));
  const isRecovery = Boolean(session.wasRecovery);

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-between bg-slate-50 px-5 pt-8 pb-safe">
      <div>
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
            <Sparkles className="h-3.5 w-3.5" />
            {isRecovery
              ? `Dia ${session.templateCode} concluído`
              : `Treino ${session.templateCode} concluído`}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
            {isRecovery ? 'Recuperação concluída!' : 'Missão cumprida!'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isRecovery
              ? 'Corpo renovado para render ainda mais forte no próximo treino.'
              : 'Já atualizamos suas cargas para você chegar ainda mais forte na próxima.'}
          </p>
        </div>

        {/* Métricas simples */}
        {isRecovery ? (
          <div className="mt-6 grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-white p-3.5 text-center shadow-xs ring-1 ring-slate-200/80">
              <Clock className="mx-auto h-4 w-4 text-emerald-600" />
              <div className="mt-1.5 text-lg font-extrabold text-slate-900 tabular-nums">
                {durationMinutes} min
              </div>
              <div className="text-[11px] font-semibold text-slate-400">Duração</div>
            </div>

            <div className="rounded-2xl bg-white p-3.5 text-center shadow-xs ring-1 ring-slate-200/80">
              <CheckCircle2 className="mx-auto h-4 w-4 text-emerald-600" />
              <div className="mt-1.5 text-lg font-extrabold text-slate-900 tabular-nums">
                {session.exercises.length}
              </div>
              <div className="text-[11px] font-semibold text-slate-400">
                {session.exercises.length === 1 ? 'Atividade feita' : 'Atividades feitas'}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-white p-3.5 text-center shadow-xs ring-1 ring-slate-200/80">
              <Clock className="mx-auto h-4 w-4 text-blue-600" />
              <div className="mt-1.5 text-lg font-extrabold text-slate-900 tabular-nums">
                {durationMinutes} min
              </div>
              <div className="text-[11px] font-semibold text-slate-400">Duração</div>
            </div>

            <div className="rounded-2xl bg-white p-3.5 text-center shadow-xs ring-1 ring-slate-200/80">
              <Dumbbell className="mx-auto h-4 w-4 text-emerald-600" />
              <div className="mt-1.5 text-lg font-extrabold text-slate-900 tabular-nums">
                {session.totalVolumeKg.toLocaleString('pt-BR')} kg
              </div>
              <div className="text-[11px] font-semibold text-slate-400">Levantados</div>
            </div>

            <div className="rounded-2xl bg-white p-3.5 text-center shadow-xs ring-1 ring-slate-200/80">
              <Trophy className="mx-auto h-4 w-4 text-amber-500" />
              <div className="mt-1.5 text-lg font-extrabold text-slate-900 tabular-nums">
                {session.prsHit}
              </div>
              <div className="text-[11px] font-semibold text-slate-400">
                {session.prsHit === 1 ? 'Recorde' : 'Recordes'}
              </div>
            </div>
          </div>
        )}

        {/* Próximas metas calculadas automaticamente */}
        <div className="mt-6">
          <h2 className="mb-2.5 px-1 text-xs font-bold tracking-wide text-slate-400 uppercase">
            {isRecovery
              ? 'Atividades concluídas hoje'
              : 'Sua evolução automática para a próxima sessão'}
          </h2>
          <div className="space-y-2.5">
            {session.exercises.map((log, idx) => {
              const ex = getExerciseById(log.exerciseId);
              return (
                <div
                  key={`${log.exerciseId}_${idx}`}
                  className="rounded-2xl bg-white p-3.5 shadow-xs ring-1 ring-slate-200/80"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {ex.shortName}
                    </span>
                    {log.hitPR && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200">
                        <Trophy className="h-3 w-3" />
                        Recorde
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs font-semibold text-blue-700">
                    {log.progressionLabel}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="pt-6 pb-4">
        <button
          type="button"
          onClick={onDone}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 active:scale-[0.99]"
        >
          Voltar para o início
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
