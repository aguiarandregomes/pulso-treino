import { useCallback, useEffect, useState } from 'react';
import { APP_CONFIG } from '../config/app';
import {
  calculateProteinGoal,
  generateTrainingProgram,
} from '../engine/programGenerator';
import {
  advanceProgramAfterSession,
  getCycleStatus,
} from '../engine/progressionEngine';
import { localRepository, type AppSnapshot } from '../storage/repository';
import type {
  ActiveWorkoutDraft,
  BiologicalProfile,
  CompletedExerciseLog,
  DaysPerWeek,
  ExerciseProgress,
  ExperienceLevel,
  FocusArea,
  FullBackupPayload,
  JointLimitation,
  ProgramPresetId,
  ProteinDayLog,
  UserProfile,
  WeightEntry,
  WorkoutDurationMinutes,
  WorkoutSession,
} from '../types/workout';

export interface OnboardingAnswers {
  name: string;
  daysPerWeek: DaysPerWeek;
  durationMinutes: WorkoutDurationMinutes;
  profile: BiologicalProfile;
  experience: ExperienceLevel;
  focus: FocusArea;
  weightKg: number;
  limitations: JointLimitation[];
  presetId?: ProgramPresetId;
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function useAppState() {
  const [loading, setLoading] = useState(true);
  const [state, setState] = useState<AppSnapshot>({
    profile: null,
    program: null,
    exerciseProgress: {},
    sessions: [],
    weights: [],
    proteinLogs: {},
    activeDraft: null,
  });

  const reload = useCallback(async () => {
    const snapshot = await localRepository.loadAll();
    setState(snapshot);
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const completeOnboarding = useCallback(
    async (answers: OnboardingAnswers, startFirstWorkout = false) => {
      const now = new Date().toISOString();
      const today = getTodayKey();

      const userProfile: UserProfile = {
        id: 'default',
        name: answers.name.trim() || 'Atleta',
        daysPerWeek: answers.daysPerWeek,
        durationMinutes: answers.durationMinutes,
        profile: answers.profile,
        experience: answers.experience,
        focus: answers.focus,
        weightKg: answers.weightKg,
        limitations: answers.limitations,
        proteinGoalGrams: calculateProteinGoal(answers.weightKg),
        soundEnabled: state.profile?.soundEnabled ?? true,
        vibrationEnabled: state.profile?.vibrationEnabled ?? true,
        presetId: answers.presetId ?? 'auto',
        createdAt: state.profile?.createdAt ?? now,
        updatedAt: now,
      };

      const program = generateTrainingProgram(userProfile);
      const initialWeight: WeightEntry = {
        id: `w_${today}`,
        date: today,
        weightKg: answers.weightKg,
        createdAt: now,
      };

      let initialDraft: ActiveWorkoutDraft | null = null;
      if (startFirstWorkout && program.templates[0]) {
        const firstTpl = program.templates[0];
        initialDraft = {
          id: 'active',
          templateId: firstTpl.id,
          templateCode: firstTpl.code,
          templateTitle: firstTpl.title,
          wasDeload: false,
          wasRecovery: firstTpl.kind === 'recovery',
          startedAt: now,
          queue: firstTpl.exercises.map((ex) => ({ ...ex })),
          currentExerciseIndex: 0,
          currentExerciseSets: [],
          completedExercises: [],
          pendingProgressUpdates: {},
          updatedAt: now,
        };
      }

      await Promise.all([
        localRepository.saveProfile(userProfile),
        localRepository.saveProgram(program),
        localRepository.saveWeightEntry(initialWeight),
        localRepository.saveActiveDraft(initialDraft),
      ]);

      await reload();
      return { userProfile, program, initialDraft };
    },
    [reload, state.profile]
  );

  const updateProfileSettings = useCallback(
    async (partial: Partial<UserProfile>, regeneratePlan = false) => {
      if (!state.profile) return;
      const updated: UserProfile = {
        ...state.profile,
        ...partial,
        proteinGoalGrams:
          partial.weightKg !== undefined
            ? calculateProteinGoal(partial.weightKg)
            : partial.proteinGoalGrams ?? state.profile.proteinGoalGrams,
        updatedAt: new Date().toISOString(),
      };
      await localRepository.saveProfile(updated);

      if (regeneratePlan) {
        const nextProgram = generateTrainingProgram(updated);
        await localRepository.saveProgram(nextProgram);
      }

      await reload();
    },
    [state.profile, reload]
  );

  const selectProgramPreset = useCallback(
    async (presetId: ProgramPresetId) => {
      if (!state.profile) return;
      const updated: UserProfile = {
        ...state.profile,
        presetId,
        daysPerWeek:
          presetId === 'masculino_hipertrofia_6d' ? 6 : state.profile.daysPerWeek,
        durationMinutes:
          presetId === 'masculino_hipertrofia_6d'
            ? 60
            : state.profile.durationMinutes,
        updatedAt: new Date().toISOString(),
      };
      const nextProgram = generateTrainingProgram(updated);
      await Promise.all([
        localRepository.saveProfile(updated),
        localRepository.saveProgram(nextProgram),
        localRepository.saveActiveDraft(null),
      ]);
      await reload();
    },
    [state.profile, reload]
  );

  const startWorkout = useCallback(
    async (templateIndex?: number): Promise<ActiveWorkoutDraft | null> => {
      if (!state.profile || !state.program) return null;
      const idx = templateIndex ?? state.program.nextTemplateIndex;
      const template =
        state.program.templates[idx] ?? state.program.templates[0];
      if (!template) return null;

      const cycle = getCycleStatus(state.program, state.profile.daysPerWeek);
      const now = new Date().toISOString();
      const isRecovery = template.kind === 'recovery';

      const draft: ActiveWorkoutDraft = {
        id: 'active',
        templateId: template.id,
        templateCode: template.code,
        templateTitle: template.title,
        wasDeload: isRecovery ? false : cycle.isDeloadWeek,
        wasRecovery: isRecovery,
        startedAt: now,
        queue: template.exercises.map((ex) => ({ ...ex })),
        currentExerciseIndex: 0,
        currentExerciseSets: [],
        completedExercises: [],
        pendingProgressUpdates: {},
        updatedAt: now,
      };

      await localRepository.saveActiveDraft(draft);
      setState((prev) => ({ ...prev, activeDraft: draft }));
      return draft;
    },
    [state.profile, state.program]
  );

  const updateActiveDraft = useCallback(async (draft: ActiveWorkoutDraft | null) => {
    await localRepository.saveActiveDraft(draft);
    setState((prev) => ({ ...prev, activeDraft: draft }));
  }, []);

  const finishWorkout = useCallback(
    async (params: {
      draft: ActiveWorkoutDraft;
      completedExercises: CompletedExerciseLog[];
      updatedProgressList: ExerciseProgress[];
    }): Promise<WorkoutSession | null> => {
      if (!state.profile || !state.program) return null;
      const { draft, completedExercises, updatedProgressList } = params;
      const finishedAt = new Date().toISOString();
      const durationSeconds = Math.max(
        60,
        Math.round(
          (new Date(finishedAt).getTime() - new Date(draft.startedAt).getTime()) /
            1000
        )
      );

      let totalVolumeKg = 0;
      let totalSets = 0;
      let prsHit = 0;

      for (const ex of completedExercises) {
        if (ex.hitPR) prsHit += 1;
        for (const s of ex.sets) {
          totalSets += 1;
          totalVolumeKg += s.weightKg * s.reps;
        }
      }

      const session: WorkoutSession = {
        id: `sess_${Date.now()}`,
        templateId: draft.templateId,
        templateCode: draft.templateCode,
        templateTitle: draft.templateTitle,
        startedAt: draft.startedAt,
        finishedAt,
        durationSeconds,
        totalVolumeKg: Math.round(totalVolumeKg),
        totalSets,
        prsHit,
        wasDeload: draft.wasDeload,
        wasRecovery: Boolean(draft.wasRecovery),
        exercises: completedExercises,
      };

      const nextProgram = advanceProgramAfterSession(
        state.program,
        state.profile.daysPerWeek,
        completedExercises,
        draft.wasDeload,
        draft.templateId,
        Boolean(draft.wasRecovery)
      );

      await Promise.all([
        localRepository.saveWorkoutSession(session),
        localRepository.saveExerciseProgressBatch(updatedProgressList),
        localRepository.saveProgram(nextProgram),
        localRepository.saveActiveDraft(null),
      ]);

      await reload();
      return session;
    },
    [state.profile, state.program, reload]
  );

  const addProteinServing = useCallback(
    async (deltaServings: 1 | -1) => {
      if (!state.profile) return;
      const today = getTodayKey();
      const existing = state.proteinLogs[today];
      const nextServings = Math.max(0, (existing?.servings ?? 0) + deltaServings);
      const nextGrams = nextServings * APP_CONFIG.proteinServingGrams;

      const updated: ProteinDayLog = {
        date: today,
        servings: nextServings,
        grams: nextGrams,
        goalGrams: state.profile.proteinGoalGrams,
        updatedAt: new Date().toISOString(),
      };

      await localRepository.saveProteinLog(updated);
      setState((prev) => ({
        ...prev,
        proteinLogs: { ...prev.proteinLogs, [today]: updated },
      }));
    },
    [state.profile, state.proteinLogs]
  );

  const logBodyWeight = useCallback(
    async (weightKg: number) => {
      if (!state.profile) return;
      const cleanWeight = Number(weightKg.toFixed(1));
      const today = getTodayKey();
      const entry: WeightEntry = {
        id: `w_${today}`,
        date: today,
        weightKg: cleanWeight,
        createdAt: new Date().toISOString(),
      };

      const updatedProfile: UserProfile = {
        ...state.profile,
        weightKg: cleanWeight,
        proteinGoalGrams: calculateProteinGoal(cleanWeight),
        updatedAt: new Date().toISOString(),
      };

      await Promise.all([
        localRepository.saveWeightEntry(entry),
        localRepository.saveProfile(updatedProfile),
      ]);

      await reload();
    },
    [state.profile, reload]
  );

  const exportBackup = useCallback(async () => {
    return localRepository.exportBackup();
  }, []);

  const importBackup = useCallback(
    async (payload: FullBackupPayload) => {
      await localRepository.importBackup(payload);
      await reload();
    },
    [reload]
  );

  const resetAllData = useCallback(async () => {
    await localRepository.clearAll();
    await reload();
  }, [reload]);

  return {
    loading,
    ...state,
    completeOnboarding,
    updateProfileSettings,
    selectProgramPreset,
    startWorkout,
    updateActiveDraft,
    finishWorkout,
    addProteinServing,
    logBodyWeight,
    exportBackup,
    importBackup,
    resetAllData,
  };
}
