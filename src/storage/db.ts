import Dexie, { type EntityTable } from 'dexie';
import type {
  ActiveWorkoutDraft,
  ExerciseProgress,
  ProteinDayLog,
  TrainingProgram,
  UserProfile,
  WeightEntry,
  WorkoutSession,
} from '../types/workout';

class PulsoDatabase extends Dexie {
  profiles!: EntityTable<UserProfile, 'id'>;
  programs!: EntityTable<TrainingProgram, 'id'>;
  exerciseProgress!: EntityTable<ExerciseProgress, 'exerciseId'>;
  sessions!: EntityTable<WorkoutSession, 'id'>;
  weights!: EntityTable<WeightEntry, 'id'>;
  proteinLogs!: EntityTable<ProteinDayLog, 'date'>;
  activeDrafts!: EntityTable<ActiveWorkoutDraft, 'id'>;

  constructor() {
    super('PulsoLocalDB');
    this.version(1).stores({
      profiles: 'id',
      programs: 'id',
      exerciseProgress: 'exerciseId, lastTrainedAt',
      sessions: 'id, finishedAt, templateId',
      weights: 'id, date',
      proteinLogs: 'date',
      activeDrafts: 'id',
    });
  }
}

export const db = new PulsoDatabase();
