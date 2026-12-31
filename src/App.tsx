import { useState } from 'react';
import { BottomNav, type TabKey } from './components/BottomNav';
import { useAppState, type OnboardingAnswers } from './hooks/useAppState';
import { ActiveWorkoutPage } from './pages/ActiveWorkoutPage';
import { HomePage } from './pages/HomePage';
import { OnboardingPage } from './pages/OnboardingPage';
import { PlanPage } from './pages/PlanPage';
import { ProgressPage } from './pages/ProgressPage';
import { SettingsPage } from './pages/SettingsPage';
import { WorkoutSummaryPage } from './pages/WorkoutSummaryPage';
import type { ProgramPresetId, WorkoutSession } from './types/workout';

export function App() {
  const app = useAppState();
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [inWorkoutScreen, setInWorkoutScreen] = useState(false);
  const [redoingQuiz, setRedoingQuiz] = useState(false);
  const [pendingTemplateIndex, setPendingTemplateIndex] = useState<number | null>(
    null
  );
  const [pendingPresetSwitch, setPendingPresetSwitch] =
    useState<ProgramPresetId | null>(null);
  const [lastFinishedSession, setLastFinishedSession] =
    useState<WorkoutSession | null>(null);

  if (app.loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  // 1. Primeiro acesso ou refazendo quiz de 30s
  if (!app.profile || !app.program || redoingQuiz) {
    const handleOnboardingComplete = async (
      answers: OnboardingAnswers,
      startNow: boolean
    ) => {
      const { initialDraft } = await app.completeOnboarding(answers, startNow);
      setRedoingQuiz(false);
      setActiveTab('home');
      if (startNow && initialDraft) {
        setInWorkoutScreen(true);
      }
    };

    return (
      <OnboardingPage
        initialProfile={redoingQuiz ? app.profile : null}
        onCancel={redoingQuiz ? () => setRedoingQuiz(false) : undefined}
        onComplete={handleOnboardingComplete}
      />
    );
  }

  // 2. Tela de celebração pós-treino
  if (lastFinishedSession) {
    return (
      <WorkoutSummaryPage
        session={lastFinishedSession}
        onDone={() => {
          setLastFinishedSession(null);
          setActiveTab('home');
        }}
      />
    );
  }

  // 3. Modo GPS (Treino Ativo)
  if (inWorkoutScreen && app.activeDraft) {
    return (
      <ActiveWorkoutPage
        draft={app.activeDraft}
        user={app.profile}
        progressMap={app.exerciseProgress}
        onUpdateDraft={(draft) => void app.updateActiveDraft(draft)}
        onPauseExit={() => setInWorkoutScreen(false)}
        onDiscardWorkout={() => {
          void app.updateActiveDraft(null);
          setInWorkoutScreen(false);
        }}
        onFinishWorkout={async (params) => {
          const session = await app.finishWorkout(params);
          setInWorkoutScreen(false);
          if (session) {
            setLastFinishedSession(session);
          }
        }}
      />
    );
  }

  // 4. Navegação principal por abas (Início, Plano, Progresso, Ajustes)
  const startTemplateConfirmed = async (templateIndex?: number) => {
    const draft = await app.startWorkout(templateIndex);
    if (draft) {
      setInWorkoutScreen(true);
    }
  };

  const handleStartTemplate = async (templateIndex?: number) => {
    const targetIdx = templateIndex ?? app.program!.nextTemplateIndex;
    const targetTemplate = app.program!.templates[targetIdx];

    if (app.activeDraft && targetTemplate) {
      if (app.activeDraft.templateId === targetTemplate.id) {
        setInWorkoutScreen(true);
        return;
      }
      setPendingTemplateIndex(targetIdx);
      return;
    }

    await startTemplateConfirmed(targetIdx);
  };

  return (
    <div className="min-h-dvh bg-slate-50">
      {activeTab === 'home' && (
        <HomePage
          profile={app.profile}
          program={app.program}
          sessions={app.sessions}
          weights={app.weights}
          proteinLogs={app.proteinLogs}
          activeDraft={app.activeDraft}
          onStartWorkout={(idx) => void handleStartTemplate(idx)}
          onResumeWorkout={() => setInWorkoutScreen(true)}
          onAddProtein={(delta) => void app.addProteinServing(delta)}
          onLogWeight={(kg) => void app.logBodyWeight(kg)}
          onOpenPlan={() => setActiveTab('plan')}
        />
      )}

      {activeTab === 'plan' && (
        <PlanPage
          profile={app.profile}
          program={app.program}
          progressMap={app.exerciseProgress}
          onStartTemplate={(idx) => void handleStartTemplate(idx)}
          onSelectPreset={(presetId) => {
            if (app.activeDraft) {
              setPendingPresetSwitch(presetId);
              return;
            }
            void app.selectProgramPreset(presetId);
          }}
        />
      )}

      {activeTab === 'progress' && (
        <ProgressPage
          sessions={app.sessions}
          weights={app.weights}
          progressMap={app.exerciseProgress}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsPage
          profile={app.profile}
          onUpdateSettings={(partial, regen) =>
            void app.updateProfileSettings(partial, regen)
          }
          onRedoQuiz={() => setRedoingQuiz(true)}
          onExportBackup={app.exportBackup}
          onImportBackup={app.importBackup}
          onResetAll={async () => {
            await app.resetAllData();
            setActiveTab('home');
          }}
        />
      )}

      <BottomNav activeTab={activeTab} onChange={setActiveTab} />

      {/* Confirmação para não perder um treino pausado por acidente */}
      {pendingTemplateIndex !== null && app.activeDraft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-5 backdrop-blur-xs"
          onClick={() => setPendingTemplateIndex(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-extrabold text-slate-900">
              Você já tem um treino pausado
            </h3>
            <p className="mt-1.5 text-sm text-slate-500">
              O <strong>Treino {app.activeDraft.templateCode}</strong> está em andamento. Deseja continuar dele ou descartar para iniciar o novo?
            </p>
            <div className="mt-5 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setPendingTemplateIndex(null);
                  setInWorkoutScreen(true);
                }}
                className="h-12 w-full rounded-2xl bg-blue-600 text-sm font-bold text-white"
              >
                Continuar Treino {app.activeDraft.templateCode}
              </button>
              <button
                type="button"
                onClick={() => {
                  const idx = pendingTemplateIndex;
                  setPendingTemplateIndex(null);
                  void startTemplateConfirmed(idx);
                }}
                className="h-11 w-full rounded-2xl bg-rose-50 text-sm font-bold text-rose-600"
              >
                Descartar pausado e começar novo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmação para trocar de ficha quando existe treino pausado */}
      {pendingPresetSwitch !== null && app.activeDraft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-5 backdrop-blur-xs"
          onClick={() => setPendingPresetSwitch(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-extrabold text-slate-900">
              Trocar de programa agora?
            </h3>
            <p className="mt-1.5 text-sm text-slate-500">
              Você tem um treino pausado em andamento. Ao trocar de ficha, o rascunho atual será descartado (seu histórico de cargas continua salvo).
            </p>
            <div className="mt-5 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setPendingPresetSwitch(null);
                  setInWorkoutScreen(true);
                }}
                className="h-12 w-full rounded-2xl bg-blue-600 text-sm font-bold text-white"
              >
                Continuar treino pausado
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetPreset = pendingPresetSwitch;
                  setPendingPresetSwitch(null);
                  void app.selectProgramPreset(targetPreset);
                }}
                className="h-11 w-full rounded-2xl bg-rose-50 text-sm font-bold text-rose-600"
              >
                Descartar pausado e trocar ficha
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
