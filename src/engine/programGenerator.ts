import { APP_CONFIG } from '../config/app';
import { EXERCISES, getExerciseById } from '../data/exercises';
import { getProgramPresetById } from '../data/presets';
import type {
  DaysPerWeek,
  ExerciseDefinition,
  FocusArea,
  JointLimitation,
  PlannedExercise,
  TrainingProgram,
  UserProfile,
  WorkoutDurationMinutes,
  WorkoutTemplate,
} from '../types/workout';

function roundToStep(value: number, step: number): number {
  if (step <= 0) return 0;
  const rounded = Math.round(value / step) * step;
  return Math.max(step, Number(rounded.toFixed(1)));
}

/**
 * Estima uma carga inicial segura e realista para a 1ª sessão (Calibração),
 * evitando que o usuário comece muito leve ou pesado demais.
 */
export function getStarterWeight(
  exercise: ExerciseDefinition,
  user: Pick<UserProfile, 'profile' | 'experience' | 'weightKg'>
): number {
  if (
    exercise.equipment === 'peso_corporal' ||
    exercise.weightStep <= 0 ||
    exercise.starterWeightKg <= 0
  ) {
    return 0;
  }

  const profileFactor = user.profile === 'feminino' ? 0.62 : 1.0;
  const lowerBodyBonus =
    user.profile === 'feminino' &&
    (exercise.muscle === 'quadriceps' ||
      exercise.muscle === 'gluteos' ||
      exercise.muscle === 'posterior')
      ? 1.2
      : 1.0;
  const expFactor = user.experience === 'intermediario' ? 1.25 : 0.9;
  const bodyWeightFactor = Math.min(1.3, Math.max(0.75, user.weightKg / 75));

  const raw =
    exercise.starterWeightKg *
    profileFactor *
    lowerBodyBonus *
    expFactor *
    bodyWeightFactor;

  return roundToStep(raw, exercise.weightStep);
}

/**
 * Verifica se um exercício é seguro dadas as limitações articulares do cliente.
 */
export function isJointSafe(
  exercise: ExerciseDefinition,
  limitations: JointLimitation[]
): boolean {
  if (limitations.length === 0) return true;
  return !exercise.jointStress.some((j) => limitations.includes(j));
}

/**
 * Substitui automaticamente um exercício caso ele estresse alguma articulação sensível.
 */
export function resolveJointSafeExercise(
  exerciseId: string,
  limitations: JointLimitation[],
  usedIds: Set<string>
): ExerciseDefinition {
  const original = getExerciseById(exerciseId);
  if (isJointSafe(original, limitations)) {
    return original;
  }

  for (const subId of original.substitutes) {
    const candidate = getExerciseById(subId);
    if (isJointSafe(candidate, limitations) && !usedIds.has(candidate.id)) {
      return candidate;
    }
  }

  const sameMuscleFallback = EXERCISES.find(
    (ex) =>
      ex.muscle === original.muscle &&
      isJointSafe(ex, limitations) &&
      !usedIds.has(ex.id)
  );
  return sameMuscleFallback ?? original;
}

/**
 * Retorna substitutos biomecanicamente equivalentes para o botão "Aparelho ocupado".
 */
export function getSafeSubstitutes(
  exerciseId: string,
  limitations: JointLimitation[],
  excludeIds: string[] = []
): ExerciseDefinition[] {
  const original = getExerciseById(exerciseId);
  const excluded = new Set([exerciseId, ...excludeIds]);

  const orderedCandidates: ExerciseDefinition[] = [];
  for (const subId of original.substitutes) {
    if (!excluded.has(subId)) {
      const ex = getExerciseById(subId);
      if (isJointSafe(ex, limitations)) {
        orderedCandidates.push(ex);
        excluded.add(subId);
      }
    }
  }

  for (const ex of EXERCISES) {
    if (
      ex.muscle === original.muscle &&
      !excluded.has(ex.id) &&
      isJointSafe(ex, limitations)
    ) {
      orderedCandidates.push(ex);
      excluded.add(ex.id);
    }
  }

  return orderedCandidates.slice(0, 4);
}

interface RawTemplate {
  code: string;
  title: string;
  subtitle: string;
  exerciseIds: string[];
}

function getBaseTemplates(
  daysPerWeek: DaysPerWeek,
  focus: FocusArea,
  profile: UserProfile['profile']
): RawTemplate[] {
  const preferGlutePriority = focus === 'pernas_gluteos' || profile === 'feminino';
  const focusBackShoulders = focus === 'costas_ombros';
  const focusChestArms = focus === 'peito_bracos';

  if (daysPerWeek === 2) {
    return [
      {
        code: 'A',
        title: 'Corpo Todo · Força A',
        subtitle: 'Pernas, peito, costas e braços',
        exerciseIds: [
          'leg_press_45',
          focusBackShoulders ? 'puxada_aberta' : 'supino_maquina',
          focusBackShoulders ? 'supino_maquina' : 'puxada_aberta',
          preferGlutePriority ? 'elevacao_pelvica' : 'desenvolvimento_maquina',
          'cadeira_flexora',
          focusBackShoulders ? 'elevacao_lateral_halteres' : 'triceps_corda',
          'rosca_polia',
        ],
      },
      {
        code: 'B',
        title: 'Corpo Todo · Força B',
        subtitle: 'Posterior, costas, ombros e braços',
        exerciseIds: [
          preferGlutePriority ? 'elevacao_pelvica' : 'agachamento_hack',
          'remada_maquina',
          focusBackShoulders ? 'desenvolvimento_maquina' : 'supino_inclinado_halteres',
          'cadeira_extensora',
          'elevacao_lateral_halteres',
          focusChestArms ? 'triceps_barra_polia' : 'rosca_alternada_halteres',
          'panturrilha_maquina',
        ],
      },
    ];
  }

  if (daysPerWeek === 3) {
    if (focus === 'pernas_gluteos') {
      return [
        {
          code: 'A',
          title: 'Pernas e Glúteos · Base',
          subtitle: 'Coxas, glúteos e panturrilha',
          exerciseIds: [
            'leg_press_45',
            'elevacao_pelvica',
            'cadeira_extensora',
            'cadeira_flexora',
            'cadeira_abdutora',
            'panturrilha_maquina',
            'abdominal_maquina',
          ],
        },
        {
          code: 'B',
          title: 'Parte Superior Completa',
          subtitle: 'Costas, peito, ombros e braços',
          exerciseIds: [
            'puxada_aberta',
            'supino_maquina',
            'remada_maquina',
            'desenvolvimento_maquina',
            'elevacao_lateral_halteres',
            'triceps_corda',
            'rosca_polia',
          ],
        },
        {
          code: 'C',
          title: 'Posterior e Glúteos · Foco',
          subtitle: 'Modelagem e força de membros inferiores',
          exerciseIds: [
            'elevacao_pelvica',
            'stiff_halteres',
            'afundo_halteres',
            'mesa_flexora',
            'cadeira_abdutora',
            'panturrilha_sentada',
            'abdominal_maquina',
          ],
        },
      ];
    }

    return [
      {
        code: 'A',
        title: 'Peito, Ombros e Tríceps',
        subtitle: 'Movimentos de empurrar · Parte superior',
        exerciseIds: focusBackShoulders
          ? [
              'desenvolvimento_maquina',
              'supino_maquina',
              'elevacao_lateral_halteres',
              'supino_inclinado_halteres',
              'elevacao_lateral_cabo',
              'triceps_corda',
              'crucifixo_maquina',
            ]
          : [
              'supino_maquina',
              'supino_inclinado_halteres',
              'desenvolvimento_maquina',
              'crucifixo_maquina',
              'elevacao_lateral_halteres',
              'triceps_corda',
              'triceps_barra_polia',
            ],
      },
      {
        code: 'B',
        title: 'Costas, Bíceps e Posterior',
        subtitle: 'Movimentos de puxar · Postura e braços',
        exerciseIds: focusBackShoulders
          ? [
              'puxada_aberta',
              'remada_maquina',
              'puxada_triangulo',
              'face_pull',
              'crucifixo_inverso',
              'rosca_polia',
              'rosca_martelo',
            ]
          : [
              'puxada_aberta',
              'remada_maquina',
              'puxada_triangulo',
              'crucifixo_inverso',
              'rosca_polia',
              'rosca_martelo',
              'abdominal_maquina',
            ],
      },
      {
        code: 'C',
        title: 'Pernas e Glúteos',
        subtitle: 'Base forte de membros inferiores',
        exerciseIds: [
          'leg_press_45',
          'cadeira_flexora',
          preferGlutePriority ? 'elevacao_pelvica' : 'agachamento_hack',
          'cadeira_extensora',
          'stiff_halteres',
          'panturrilha_maquina',
          'abdominal_maquina',
        ],
      },
    ];
  }

  if (daysPerWeek === 4) {
    return [
      {
        code: 'A',
        title: 'Superiores · Força A',
        subtitle: 'Peito, costas, ombros e braços',
        exerciseIds: focusBackShoulders
          ? [
              'puxada_aberta',
              'remada_maquina',
              'supino_maquina',
              'desenvolvimento_maquina',
              'elevacao_lateral_halteres',
              'rosca_polia',
              'triceps_corda',
            ]
          : [
              'supino_maquina',
              'puxada_aberta',
              'supino_inclinado_halteres',
              'remada_maquina',
              'elevacao_lateral_halteres',
              focusChestArms ? 'triceps_corda' : 'rosca_polia',
              focusChestArms ? 'rosca_polia' : 'triceps_corda',
            ],
      },
      {
        code: 'B',
        title: 'Pernas e Glúteos A',
        subtitle: 'Foco em coxas e base',
        exerciseIds: [
          'leg_press_45',
          'cadeira_flexora',
          'cadeira_extensora',
          'elevacao_pelvica',
          'panturrilha_maquina',
          'abdominal_maquina',
          'cadeira_abdutora',
        ],
      },
      {
        code: 'C',
        title: 'Superiores · Força B',
        subtitle: 'Costas, ombros, peito e braços',
        exerciseIds: focusChestArms
          ? [
              'supino_halteres',
              'remada_baixa',
              'crucifixo_maquina',
              'puxada_triangulo',
              'desenvolvimento_maquina',
              'rosca_alternada_halteres',
              'triceps_barra_polia',
            ]
          : [
              'remada_baixa',
              'desenvolvimento_maquina',
              'puxada_triangulo',
              'crucifixo_maquina',
              'face_pull',
              'rosca_alternada_halteres',
              'triceps_barra_polia',
            ],
      },
      {
        code: 'D',
        title: 'Pernas e Glúteos B',
        subtitle: 'Foco em posterior e glúteos',
        exerciseIds: [
          'elevacao_pelvica',
          'stiff_halteres',
          'agachamento_hack',
          'mesa_flexora',
          'cadeira_abdutora',
          'panturrilha_sentada',
          'abdominal_polia',
        ],
      },
    ];
  }

  if (daysPerWeek === 5) {
    return [
      {
        code: 'A',
        title: 'Peito e Tríceps',
        subtitle: 'Foco em volume de peitoral e braços',
        exerciseIds: [
          'supino_maquina',
          'supino_inclinado_halteres',
          'crucifixo_maquina',
          'crossover_polia',
          'triceps_corda',
          'triceps_frances_polia',
          'triceps_barra_polia',
        ],
      },
      {
        code: 'B',
        title: 'Costas e Bíceps',
        subtitle: 'Largura, espessura e bíceps',
        exerciseIds: [
          'puxada_aberta',
          'remada_maquina',
          'puxada_triangulo',
          'pulldown_cabo',
          'rosca_polia',
          'rosca_martelo',
          'face_pull',
        ],
      },
      {
        code: 'C',
        title: 'Pernas · Quadríceps',
        subtitle: 'Coxas fortes e panturrilha',
        exerciseIds: [
          'leg_press_45',
          'agachamento_hack',
          'cadeira_extensora',
          'cadeira_flexora',
          'panturrilha_maquina',
          'abdominal_maquina',
          'afundo_halteres',
        ],
      },
      {
        code: 'D',
        title: 'Ombros e Braços',
        subtitle: 'Ombros marcados + reforço de braços',
        exerciseIds: [
          'desenvolvimento_maquina',
          'elevacao_lateral_halteres',
          'crucifixo_inverso',
          'elevacao_lateral_cabo',
          'rosca_scott_maquina',
          'triceps_barra_polia',
          'rosca_alternada_halteres',
        ],
      },
      {
        code: 'E',
        title: 'Posterior e Glúteos',
        subtitle: 'Posterior de coxa, glúteos e core',
        exerciseIds: [
          'elevacao_pelvica',
          'stiff_halteres',
          'mesa_flexora',
          'cadeira_abdutora',
          'panturrilha_sentada',
          'abdominal_polia',
          'leg_press_horizontal',
        ],
      },
    ];
  }

  // 6 dias/semana
  return [
    {
      code: 'A',
      title: 'Peito, Ombros e Tríceps A',
      subtitle: 'Foco em peitoral e força de empurrar',
      exerciseIds: [
        'supino_maquina',
        'supino_inclinado_halteres',
        'desenvolvimento_maquina',
        'crucifixo_maquina',
        'elevacao_lateral_halteres',
        'triceps_corda',
        'triceps_barra_polia',
      ],
    },
    {
      code: 'B',
      title: 'Costas e Bíceps A',
      subtitle: 'Foco em puxadas e bíceps',
      exerciseIds: [
        'puxada_aberta',
        'remada_maquina',
        'pulldown_cabo',
        'crucifixo_inverso',
        'rosca_polia',
        'rosca_martelo',
        'face_pull',
      ],
    },
    {
      code: 'C',
      title: 'Pernas e Glúteos A',
      subtitle: 'Ênfase em frente da coxa',
      exerciseIds: [
        'leg_press_45',
        'agachamento_hack',
        'cadeira_extensora',
        'cadeira_flexora',
        'panturrilha_maquina',
        'abdominal_maquina',
        'afundo_halteres',
      ],
    },
    {
      code: 'D',
      title: 'Peito, Ombros e Tríceps B',
      subtitle: 'Ênfase em peito superior e ombros',
      exerciseIds: [
        'supino_inclinado_maquina',
        'supino_halteres',
        'crossover_polia',
        'elevacao_lateral_cabo',
        'triceps_barra_polia',
        'triceps_frances_polia',
        'desenvolvimento_maquina',
      ],
    },
    {
      code: 'E',
      title: 'Costas e Bíceps B',
      subtitle: 'Ênfase em remadas e espessura',
      exerciseIds: [
        'remada_baixa',
        'puxada_triangulo',
        'remada_unilateral_halter',
        'face_pull',
        'rosca_alternada_halteres',
        'rosca_scott_maquina',
        'pulldown_cabo',
      ],
    },
    {
      code: 'F',
      title: 'Pernas e Glúteos B',
      subtitle: 'Ênfase em posterior e glúteos',
      exerciseIds: [
        'elevacao_pelvica',
        'stiff_halteres',
        'mesa_flexora',
        'cadeira_abdutora',
        'panturrilha_sentada',
        'abdominal_polia',
        'leg_press_horizontal',
      ],
    },
  ];
}

function getDurationBudget(duration: WorkoutDurationMinutes): {
  maxExercises: number;
  baseSets: number;
  compoundSets: number;
} {
  switch (duration) {
    case 30:
      return { maxExercises: 4, baseSets: 2, compoundSets: 3 };
    case 45:
      return { maxExercises: 5, baseSets: 3, compoundSets: 3 };
    case 60:
      return { maxExercises: 6, baseSets: 3, compoundSets: 3 };
    case 75:
      return { maxExercises: 7, baseSets: 3, compoundSets: 4 };
  }
}

function getSplitLabel(daysPerWeek: DaysPerWeek): string {
  switch (daysPerWeek) {
    case 2:
      return 'Plano Corpo Todo · 2x por semana';
    case 3:
      return 'Plano Hipertrofia Essencial · 3x por semana';
    case 4:
      return 'Plano Superiores & Inferiores · 4x por semana';
    case 5:
      return 'Plano Massa Acelerada · 5x por semana';
    case 6:
      return 'Plano Alta Frequência · 6x por semana';
  }
}

export function calculateProteinGoal(weightKg: number): number {
  const raw = weightKg * APP_CONFIG.proteinGramsPerKg;
  return Math.round(raw / 5) * 5;
}

/**
 * Gera um programa "done for you" pronto para começar imediatamente,
 * adaptado para frequência, tempo, experiência, foco e articulações,
 * ou instancia diretamente uma ficha pronta selecionada (ex: Hipertrofia 6 dias).
 */
export function generateTrainingProgram(user: UserProfile): TrainingProgram {
  const now = new Date().toISOString();
  const preset = getProgramPresetById(user.presetId);

  if (preset) {
    const templates: WorkoutTemplate[] = preset.templates.map((raw) => {
      const usedIds = new Set<string>();
      const exercises: PlannedExercise[] = [];

      for (const item of raw.exercises) {
        if (raw.kind === 'recovery') {
          usedIds.add(item.exerciseId);
          exercises.push({ ...item });
          continue;
        }

        const safe = resolveJointSafeExercise(
          item.exerciseId,
          user.limitations,
          usedIds
        );
        if (usedIds.has(safe.id)) continue;
        usedIds.add(safe.id);

        const wasSubstituted = safe.id !== item.exerciseId;
        exercises.push({
          exerciseId: safe.id,
          sets: item.sets,
          minReps: item.minReps,
          maxReps: item.maxReps,
          restSeconds: wasSubstituted ? safe.restSeconds : item.restSeconds,
          ...(item.repGoalLabel && !wasSubstituted
            ? { repGoalLabel: item.repGoalLabel }
            : {}),
          ...(item.cueOverride && !wasSubstituted
            ? { cueOverride: item.cueOverride }
            : {}),
        });
      }

      return {
        id: raw.id,
        code: raw.code,
        title: raw.title,
        subtitle: raw.subtitle,
        estimatedMinutes: raw.estimatedMinutes,
        kind: raw.kind,
        exercises,
      };
    });

    return {
      id: 'current',
      splitName: preset.splitName,
      presetId: preset.id,
      templates,
      nextTemplateIndex: 0,
      cycleNumber: 1,
      completedInCycle: 0,
      deloadActive: false,
      consecutiveFatigueSessions: 0,
      createdAt: now,
      updatedAt: now,
    };
  }

  const rawTemplates = getBaseTemplates(user.daysPerWeek, user.focus, user.profile);
  const budget = getDurationBudget(user.durationMinutes);

  const templates: WorkoutTemplate[] = rawTemplates.map((raw) => {
    const usedIds = new Set<string>();
    const exercises: PlannedExercise[] = [];

    for (const rawId of raw.exerciseIds) {
      if (exercises.length >= budget.maxExercises) break;
      const safe = resolveJointSafeExercise(rawId, user.limitations, usedIds);
      if (usedIds.has(safe.id)) continue;
      usedIds.add(safe.id);

      let sets = safe.isCompound ? budget.compoundSets : budget.baseSets;
      if (user.experience === 'iniciante' && sets > 3) {
        sets = 3;
      }

      exercises.push({
        exerciseId: safe.id,
        sets,
        minReps: safe.minReps,
        maxReps: safe.maxReps,
        restSeconds: safe.restSeconds,
      });
    }

    const totalSets = exercises.reduce((acc, item) => acc + item.sets, 0);
    const estimatedMinutes = Math.max(
      25,
      Math.min(user.durationMinutes, Math.round(totalSets * 2.5 + 4))
    );

    return {
      id: `tpl_${raw.code.toLowerCase()}`,
      code: raw.code,
      title: raw.title,
      subtitle: raw.subtitle,
      estimatedMinutes,
      kind: 'strength',
      exercises,
    };
  });

  return {
    id: 'current',
    splitName: getSplitLabel(user.daysPerWeek),
    presetId: 'auto',
    templates,
    nextTemplateIndex: 0,
    cycleNumber: 1,
    completedInCycle: 0,
    deloadActive: false,
    consecutiveFatigueSessions: 0,
    createdAt: now,
    updatedAt: now,
  };
}
