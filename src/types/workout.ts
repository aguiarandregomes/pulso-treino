export type BiologicalProfile = 'masculino' | 'feminino';

export type ExperienceLevel = 'iniciante' | 'intermediario';

export type FocusArea =
  | 'equilibrado'
  | 'peito_bracos'
  | 'costas_ombros'
  | 'pernas_gluteos';

export type JointLimitation = 'ombro' | 'joelho' | 'lombar';

export type WorkoutDurationMinutes = 30 | 45 | 60 | 75;

export type DaysPerWeek = 2 | 3 | 4 | 5 | 6;

export type ProgramPresetId = 'auto' | 'masculino_hipertrofia_6d';

export type ExerciseTrackingUnit = 'reps' | 'seconds' | 'minutes';

export type WorkoutTemplateKind = 'strength' | 'recovery';

export type MuscleGroup =
  | 'peito'
  | 'costas'
  | 'ombros'
  | 'biceps'
  | 'triceps'
  | 'quadriceps'
  | 'posterior'
  | 'gluteos'
  | 'panturrilha'
  | 'abdomen'
  | 'cardio'
  | 'mobilidade';

export type MovementPattern =
  | 'push_h'
  | 'push_v'
  | 'pull_h'
  | 'pull_v'
  | 'squat'
  | 'hinge'
  | 'curl'
  | 'extend'
  | 'raise'
  | 'calf'
  | 'core'
  | 'cardio'
  | 'mobility';

export type EquipmentType = 'maquina' | 'halteres' | 'cabo' | 'barra' | 'peso_corporal';

export type EffortFeedback = 'sobrou' | 'no_limite' | 'pesado';

export interface ExerciseDefinition {
  id: string;
  name: string;
  shortName: string;
  muscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  equipment: EquipmentType;
  pattern: MovementPattern;
  isCompound: boolean;
  /** Dica de ouro de no máximo 1 linha — zero texto longo */
  goldenCue: string;
  minReps: number;
  maxReps: number;
  restSeconds: number;
  weightStep: number;
  /** Carga inicial base para um perfil masculino iniciante (~75kg); ajustada pelo motor */
  starterWeightKg: number;
  /** Articulações que podem sentir desconforto com este exercício */
  jointStress: JointLimitation[];
  /** IDs ordenados de substitutos biomecanicamente equivalentes */
  substitutes: string[];
  /** Slot opcional pronto para vídeo MP4/WebM ou GIF próprio no futuro */
  mediaUrl?: string;
  /** Unidade de medida da série (padrão: 'reps', ou 'seconds' quando weightStep === 0) */
  trackingUnit?: ExerciseTrackingUnit;
}

export interface UserProfile {
  id: 'default';
  name: string;
  daysPerWeek: DaysPerWeek;
  durationMinutes: WorkoutDurationMinutes;
  profile: BiologicalProfile;
  experience: ExperienceLevel;
  focus: FocusArea;
  weightKg: number;
  limitations: JointLimitation[];
  proteinGoalGrams: number;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  presetId?: ProgramPresetId;
  createdAt: string;
  updatedAt: string;
}

export interface PlannedExercise {
  exerciseId: string;
  sets: number;
  minReps: number;
  maxReps: number;
  restSeconds: number;
  repGoalLabel?: string;
  cueOverride?: string;
}

export interface WorkoutTemplate {
  id: string;
  code: string; // 'A', 'B', 'C'...
  title: string; // Ex: "Peito, Ombros e Tríceps"
  subtitle: string; // Ex: "Empurrar · Foco em parte superior"
  estimatedMinutes: number;
  kind?: WorkoutTemplateKind;
  exercises: PlannedExercise[];
}

export interface TrainingProgram {
  id: 'current';
  splitName: string; // Nome amigável, sem jargão
  presetId?: ProgramPresetId;
  templates: WorkoutTemplate[];
  /** Índice do próximo treino na fila rotativa (0..templates.length-1) */
  nextTemplateIndex: number;
  /** Número do ciclo atual de 8 semanas */
  cycleNumber: number;
  /** Treinos concluídos dentro do ciclo atual */
  completedInCycle: number;
  /** Se a semana de recuperação inteligente (deload) foi antecipada por fadiga */
  deloadActive: boolean;
  /** Quantidade consecutiva de sessões com alto índice de "Pesado demais" */
  consecutiveFatigueSessions: number;
  createdAt: string;
  updatedAt: string;
}

export interface ExerciseProgress {
  exerciseId: string;
  currentWeightKg: number;
  targetReps: number;
  /** Se já passou pela 1ª calibração real */
  calibrated: boolean;
  bestWeightKg: number;
  bestEstimated1RM: number;
  lastFeedback?: EffortFeedback;
  lastTrainedAt?: string;
  sessionsCount: number;
}

export interface CompletedSet {
  setNumber: number;
  weightKg: number;
  reps: number;
  completedAt: string;
}

export interface CompletedExerciseLog {
  exerciseId: string;
  originalExerciseId?: string; // se houve troca por aparelho ocupado
  sets: CompletedSet[];
  feedback: EffortFeedback;
  wasCalibration: boolean;
  hitPR: boolean;
  nextWeightKg: number;
  nextTargetReps: number;
  progressionLabel: string; // Ex: "Sobe para 45 kg na próxima"
}

export interface WorkoutSession {
  id: string;
  templateId: string;
  templateCode: string;
  templateTitle: string;
  startedAt: string;
  finishedAt: string;
  durationSeconds: number;
  totalVolumeKg: number;
  totalSets: number;
  prsHit: number;
  wasDeload: boolean;
  wasRecovery?: boolean;
  exercises: CompletedExerciseLog[];
}

export interface WeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  createdAt: string;
}

export interface ProteinDayLog {
  /** YYYY-MM-DD */
  date: string;
  grams: number;
  servings: number;
  goalGrams: number;
  updatedAt: string;
}

export interface DraftQueueItem extends PlannedExercise {
  /** Se o usuário trocou um aparelho ocupado, guarda qual era o exercício original */
  originalExerciseId?: string;
}

/** Estado salvo de um treino em andamento para sobreviver a recarregamento/saída do app */
export interface ActiveWorkoutDraft {
  id: 'active';
  templateId: string;
  templateCode: string;
  templateTitle: string;
  wasDeload: boolean;
  wasRecovery?: boolean;
  startedAt: string;
  queue: DraftQueueItem[];
  currentExerciseIndex: number;
  currentExerciseSets: CompletedSet[];
  completedExercises: CompletedExerciseLog[];
  /** Progressões já calculadas nos exercícios concluídos desta sessão (sobrevive a pausas/reloads) */
  pendingProgressUpdates?: Record<string, ExerciseProgress>;
  /** @deprecated mantido opcional apenas por compatibilidade com rascunhos antigos */
  swappedOriginals?: Record<number, string>;
  updatedAt: string;
}

export interface FullBackupPayload {
  version: 1;
  exportedAt: string;
  profile: UserProfile | null;
  program: TrainingProgram | null;
  exerciseProgress: ExerciseProgress[];
  sessions: WorkoutSession[];
  weights: WeightEntry[];
  proteinLogs: ProteinDayLog[];
}
