import { db } from './db';
import type {
  ActiveWorkoutDraft,
  ExerciseProgress,
  FullBackupPayload,
  ProteinDayLog,
  TrainingProgram,
  UserProfile,
  WeightEntry,
  WorkoutSession,
} from '../types/workout';

export interface AppSnapshot {
  profile: UserProfile | null;
  program: TrainingProgram | null;
  exerciseProgress: Record<string, ExerciseProgress>;
  sessions: WorkoutSession[];
  weights: WeightEntry[];
  proteinLogs: Record<string, ProteinDayLog>;
  activeDraft: ActiveWorkoutDraft | null;
}

/**
 * Interface desacoplada de persistência Local-First.
 * Na v2, basta criar um adaptador com sync em nuvem (ex: Supabase) implementando esta mesma interface.
 */
export const localRepository = {
  async loadAll(): Promise<AppSnapshot> {
    const [
      profile,
      program,
      progressList,
      sessions,
      weights,
      proteinList,
      activeDraft,
    ] = await Promise.all([
      db.profiles.get('default'),
      db.programs.get('current'),
      db.exerciseProgress.toArray(),
      db.sessions.orderBy('finishedAt').reverse().toArray(),
      db.weights.orderBy('date').toArray(),
      db.proteinLogs.toArray(),
      db.activeDrafts.get('active'),
    ]);

    return {
      profile: profile ?? null,
      program: program ?? null,
      exerciseProgress: Object.fromEntries(
        progressList.map((item) => [item.exerciseId, item])
      ),
      sessions,
      weights,
      proteinLogs: Object.fromEntries(proteinList.map((item) => [item.date, item])),
      activeDraft: activeDraft ?? null,
    };
  },

  async saveProfile(profile: UserProfile): Promise<void> {
    await db.profiles.put(profile);
  },

  async saveProgram(program: TrainingProgram): Promise<void> {
    await db.programs.put(program);
  },

  async saveExerciseProgressBatch(items: ExerciseProgress[]): Promise<void> {
    if (items.length === 0) return;
    await db.exerciseProgress.bulkPut(items);
  },

  async saveWorkoutSession(session: WorkoutSession): Promise<void> {
    await db.sessions.put(session);
  },

  async saveWeightEntry(entry: WeightEntry): Promise<void> {
    await db.weights.put(entry);
  },

  async saveProteinLog(log: ProteinDayLog): Promise<void> {
    await db.proteinLogs.put(log);
  },

  async saveActiveDraft(draft: ActiveWorkoutDraft | null): Promise<void> {
    if (draft === null) {
      await db.activeDrafts.delete('active');
    } else {
      await db.activeDrafts.put(draft);
    }
  },

  async exportBackup(): Promise<FullBackupPayload> {
    const snapshot = await this.loadAll();
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      profile: snapshot.profile,
      program: snapshot.program,
      exerciseProgress: Object.values(snapshot.exerciseProgress),
      sessions: snapshot.sessions,
      weights: snapshot.weights,
      proteinLogs: Object.values(snapshot.proteinLogs),
    };
  },

  async importBackup(payload: FullBackupPayload): Promise<void> {
    if (!payload || payload.version !== 1) {
      throw new Error('Arquivo de backup inválido ou incompatível.');
    }

    await db.transaction(
      'rw',
      [
        db.profiles,
        db.programs,
        db.exerciseProgress,
        db.sessions,
        db.weights,
        db.proteinLogs,
        db.activeDrafts,
      ],
      async () => {
        await Promise.all([
          db.profiles.clear(),
          db.programs.clear(),
          db.exerciseProgress.clear(),
          db.sessions.clear(),
          db.weights.clear(),
          db.proteinLogs.clear(),
          db.activeDrafts.clear(),
        ]);

        if (payload.profile) await db.profiles.put(payload.profile);
        if (payload.program) await db.programs.put(payload.program);
        if (payload.exerciseProgress?.length) {
          await db.exerciseProgress.bulkPut(payload.exerciseProgress);
        }
        if (payload.sessions?.length) {
          await db.sessions.bulkPut(payload.sessions);
        }
        if (payload.weights?.length) {
          await db.weights.bulkPut(payload.weights);
        }
        if (payload.proteinLogs?.length) {
          await db.proteinLogs.bulkPut(payload.proteinLogs);
        }
      }
    );
  },

  async clearAll(): Promise<void> {
    await Promise.all([
      db.profiles.clear(),
      db.programs.clear(),
      db.exerciseProgress.clear(),
      db.sessions.clear(),
      db.weights.clear(),
      db.proteinLogs.clear(),
      db.activeDrafts.clear(),
    ]);
  },
};
