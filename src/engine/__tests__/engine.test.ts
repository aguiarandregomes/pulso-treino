import { describe, expect, it } from 'vitest';
import { getExerciseById } from '../../data/exercises';
import {
  calculateProteinGoal,
  generateTrainingProgram,
  getSafeSubstitutes,
  getStarterWeight,
} from '../programGenerator';
import {
  advanceProgramAfterSession,
  calculateNextProgression,
  computeStrengthGainPercent,
  getCycleStatus,
  getPrescribedTarget,
  getWorkoutsThisWeek,
} from '../progressionEngine';
import type {
  CompletedExerciseLog,
  CompletedSet,
  UserProfile,
  WorkoutSession,
} from '../../types/workout';

const sampleUser: UserProfile = {
  id: 'default',
  name: 'Lucas',
  daysPerWeek: 3,
  durationMinutes: 45,
  profile: 'masculino',
  experience: 'iniciante',
  focus: 'equilibrado',
  weightKg: 78,
  limitations: [],
  proteinGoalGrams: calculateProteinGoal(78),
  soundEnabled: true,
  vibrationEnabled: true,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

describe('programGenerator', () => {
  it('gera plano pronto respeitando frequência e orçamento de duração', () => {
    const program = generateTrainingProgram(sampleUser);
    expect(program.templates).toHaveLength(3);
    for (const tpl of program.templates) {
      expect(tpl.exercises.length).toBeLessThanOrEqual(5);
      expect(tpl.exercises.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('substitui automaticamente exercícios que estressam articulações marcadas', () => {
    const userWithLimitations: UserProfile = {
      ...sampleUser,
      daysPerWeek: 4,
      durationMinutes: 60,
      limitations: ['ombro', 'joelho', 'lombar'],
    };
    const program = generateTrainingProgram(userWithLimitations);

    for (const tpl of program.templates) {
      for (const item of tpl.exercises) {
        const def = getExerciseById(item.exerciseId);
        const stressesUser = def.jointStress.some((j) =>
          userWithLimitations.limitations.includes(j)
        );
        expect(stressesUser).toBe(false);
      }
    }
  });

  it('fornece substitutos seguros para o botão Aparelho Ocupado', () => {
    const subs = getSafeSubstitutes('supino_maquina', ['ombro'], []);
    expect(subs.length).toBeGreaterThanOrEqual(2);
    expect(subs.every((s) => !s.jointStress.includes('ombro'))).toBe(true);
  });

  it('gera 7 exercícios únicos em 75 min para todas as frequências e focos sem duplicatas', () => {
    const daysList = [2, 3, 4, 5, 6] as const;
    const focuses = ['equilibrado', 'peito_bracos', 'costas_ombros', 'pernas_gluteos'] as const;

    for (const daysPerWeek of daysList) {
      for (const focus of focuses) {
        const program = generateTrainingProgram({
          ...sampleUser,
          daysPerWeek,
          focus,
          durationMinutes: 75,
        });
        expect(program.templates).toHaveLength(daysPerWeek);
        for (const tpl of program.templates) {
          const ids = tpl.exercises.map((e) => e.exerciseId);
          expect(new Set(ids).size).toBe(ids.length);
          expect(ids.length).toBe(7);
        }
      }
    }
  });
});

describe('progressionEngine', () => {
  it('sobe carga automaticamente quando usuário bate o teto de reps', () => {
    const sets: CompletedSet[] = [
      { setNumber: 1, weightKg: 40, reps: 12, completedAt: '2026-01-01T10:05:00Z' },
      { setNumber: 2, weightKg: 40, reps: 12, completedAt: '2026-01-01T10:08:00Z' },
      { setNumber: 3, weightKg: 40, reps: 12, completedAt: '2026-01-01T10:11:00Z' },
    ];

    const outcome = calculateNextProgression({
      exerciseId: 'supino_maquina',
      sets,
      feedback: 'no_limite',
      wasDeload: false,
    });

    expect(outcome.nextWeightKg).toBe(45);
    expect(outcome.nextTargetReps).toBe(8);
  });

  it('aumenta +1 rep quando usuário fica dentro da faixa com sensação No Limite', () => {
    const sets: CompletedSet[] = [
      { setNumber: 1, weightKg: 40, reps: 9, completedAt: '2026-01-01T10:05:00Z' },
      { setNumber: 2, weightKg: 40, reps: 9, completedAt: '2026-01-01T10:08:00Z' },
      { setNumber: 3, weightKg: 40, reps: 9, completedAt: '2026-01-01T10:11:00Z' },
    ];

    const outcome = calculateNextProgression({
      exerciseId: 'supino_maquina',
      sets,
      feedback: 'no_limite',
      wasDeload: false,
    });

    expect(outcome.nextWeightKg).toBe(40);
    expect(outcome.nextTargetReps).toBe(10);
  });

  it('reduz carga quando está pesado demais abaixo do mínimo de reps', () => {
    const sets: CompletedSet[] = [
      { setNumber: 1, weightKg: 50, reps: 6, completedAt: '2026-01-01T10:05:00Z' },
      { setNumber: 2, weightKg: 50, reps: 5, completedAt: '2026-01-01T10:08:00Z' },
    ];

    const outcome = calculateNextProgression({
      exerciseId: 'supino_maquina',
      sets,
      feedback: 'pesado',
      wasDeload: false,
    });

    expect(outcome.nextWeightKg).toBe(45);
    expect(outcome.nextTargetReps).toBe(8);
  });

  it('avança fila rotativa e ativa semana de deload na semana 8 ou por fadiga', () => {
    let program = generateTrainingProgram(sampleUser);
    expect(program.nextTemplateIndex).toBe(0);

    program = advanceProgramAfterSession(program, 3, [], false);
    expect(program.nextTemplateIndex).toBe(1);
    expect(program.completedInCycle).toBe(1);

    // Simula semana 8 (21 sessões concluídas em plano 3x/sem -> 22ª sessão entra na semana 8)
    const week8Program = { ...program, completedInCycle: 21 };
    const status = getCycleStatus(week8Program, 3);
    expect(status.currentWeek).toBe(8);
    expect(status.isDeloadWeek).toBe(true);

    const planned = week8Program.templates[0].exercises[0];
    const deloadTarget = getPrescribedTarget(
      planned,
      {
        exerciseId: planned.exerciseId,
        currentWeightKg: 50,
        targetReps: 10,
        calibrated: true,
        bestWeightKg: 50,
        bestEstimated1RM: 66.7,
        sessionsCount: 5,
      },
      sampleUser,
      true
    );

    expect(deloadTarget.isDeload).toBe(true);
    expect(deloadTarget.weightKg).toBeLessThan(50);
    expect(deloadTarget.sets).toBe(Math.max(2, planned.sets - 1));
  });

  it('ativa deload antecipado após 2 sessões seguidas com fadiga alta a partir da semana 4', () => {
    const base = generateTrainingProgram(sampleUser);
    const week4Program = { ...base, completedInCycle: 10 }; // semana 4 em plano 3x/sem
    const heavyLogs: CompletedExerciseLog[] = [
      {
        exerciseId: 'supino_maquina',
        sets: [{ setNumber: 1, weightKg: 40, reps: 7, completedAt: '2026-01-10T10:00:00Z' }],
        feedback: 'pesado',
        wasCalibration: false,
        hitPR: false,
        nextWeightKg: 35,
        nextTargetReps: 8,
        progressionLabel: '',
      },
      {
        exerciseId: 'puxada_aberta',
        sets: [{ setNumber: 1, weightKg: 40, reps: 7, completedAt: '2026-01-10T10:10:00Z' }],
        feedback: 'pesado',
        wasCalibration: false,
        hitPR: false,
        nextWeightKg: 35,
        nextTargetReps: 8,
        progressionLabel: '',
      },
    ];

    const after1 = advanceProgramAfterSession(week4Program, 3, heavyLogs, false);
    expect(after1.deloadActive).toBe(false);
    expect(after1.consecutiveFatigueSessions).toBe(1);

    const after2 = advanceProgramAfterSession(after1, 3, heavyLogs, false);
    expect(after2.deloadActive).toBe(true);
    expect(after2.consecutiveFatigueSessions).toBe(2);
  });

  it('calcula ganho de força percentual e contagem de treinos da semana', () => {
    const now = new Date('2026-12-16T15:00:00.000Z'); // Quarta-feira
    const s1: WorkoutSession = {
      id: 's1',
      templateId: 'tpl_a',
      templateCode: 'A',
      templateTitle: 'Treino A',
      startedAt: '2026-12-14T10:00:00.000Z',
      finishedAt: '2026-12-14T10:45:00.000Z',
      durationSeconds: 2700,
      totalVolumeKg: 2000,
      totalSets: 9,
      prsHit: 0,
      wasDeload: false,
      exercises: [
        {
          exerciseId: 'supino_maquina',
          sets: [{ setNumber: 1, weightKg: 40, reps: 10, completedAt: '2026-12-14T10:10:00Z' }],
          feedback: 'no_limite',
          wasCalibration: true,
          hitPR: false,
          nextWeightKg: 40,
          nextTargetReps: 11,
          progressionLabel: '',
        },
      ],
    };
    const s2: WorkoutSession = {
      ...s1,
      id: 's2',
      startedAt: '2026-12-16T10:00:00.000Z',
      finishedAt: '2026-12-16T10:45:00.000Z',
      prsHit: 1,
      exercises: [
        {
          ...s1.exercises[0],
          sets: [{ setNumber: 1, weightKg: 45, reps: 10, completedAt: '2026-12-16T10:10:00Z' }],
          hitPR: true,
        },
      ],
    };

    expect(getWorkoutsThisWeek([s1, s2], now)).toBe(2);
    expect(computeStrengthGainPercent([s1, s2])).toBe(13); // 45 vs 40 = +12.5% -> 13%
  });

  it('avança fila a partir do treino efetivamente realizado mesmo quando escolhido fora de ordem', () => {
    const program = generateTrainingProgram(sampleUser); // 3 treinos: tpl_a (0), tpl_b (1), tpl_c (2)
    expect(program.nextTemplateIndex).toBe(0);

    // Usuário escolheu fazer Treino B diretamente na aba Plano
    const next = advanceProgramAfterSession(program, 3, [], false, 'tpl_b');
    expect(next.nextTemplateIndex).toBe(2); // Vai para C, sem repetir B!
  });
});

describe('ficha pronta Hipertrofia Masculina 6 Dias', () => {
  const presetUser: UserProfile = {
    ...sampleUser,
    daysPerWeek: 6,
    durationMinutes: 60,
    experience: 'intermediario',
    presetId: 'masculino_hipertrofia_6d',
  };

  it('gera exatamente os 6 dias com Dia 3 de recuperação ativa e metas fiéis à planilha', () => {
    const program = generateTrainingProgram(presetUser);
    expect(program.presetId).toBe('masculino_hipertrofia_6d');
    expect(program.templates).toHaveLength(6);

    const day1 = program.templates[0];
    expect(day1.code).toBe('1');
    expect(day1.kind).toBe('strength');
    expect(day1.exercises).toHaveLength(6);
    expect(day1.exercises[3].exerciseId).toBe('barra_fixa_puxador');
    expect(day1.exercises[3].repGoalLabel).toBe('Até à falha');

    const day2 = program.templates[1];
    expect(day2.exercises[4].exerciseId).toBe('panturrilha_maquina');
    expect(day2.exercises[4].sets).toBe(5);

    const day3 = program.templates[2];
    expect(day3.code).toBe('3');
    expect(day3.kind).toBe('recovery');
    expect(day3.exercises.map((e) => e.exerciseId)).toEqual([
      'cardio_liss',
      'mobilidade_articulacoes',
      'liberacao_miofascial',
    ]);
    expect(day3.exercises.every((e) => e.sets === 1)).toBe(true);

    const day4 = program.templates[3];
    expect(day4.exercises[3].exerciseId).toBe('paralelas_banco');
    expect(day4.exercises[3].repGoalLabel).toBe('Até à falha');

    const day5 = program.templates[4];
    expect(day5.exercises[5].exerciseId).toBe('prancha_isometrica');
    expect(day5.exercises[5].repGoalLabel).toBe('Máx. tempo');

    const day6 = program.templates[5];
    expect(day6.exercises[4].exerciseId).toBe('panturrilha_sentada');
    expect(day6.exercises[4].sets).toBe(5);
  });

  it('aplica proteção articular na ficha pronta sem quebrar o Dia 3', () => {
    const limitedUser: UserProfile = {
      ...presetUser,
      limitations: ['ombro', 'joelho', 'lombar'],
    };
    const program = generateTrainingProgram(limitedUser);
    expect(program.templates).toHaveLength(6);

    for (const tpl of program.templates) {
      if (tpl.kind === 'recovery') {
        expect(tpl.exercises).toHaveLength(3);
        continue;
      }
      for (const item of tpl.exercises) {
        const def = getExerciseById(item.exerciseId);
        expect(def.jointStress.some((j) => limitedUser.limitations.includes(j))).toBe(false);
      }
    }
  });

  it('retorna carga inicial 0 para exercícios peso corporal e recuperação', () => {
    expect(getStarterWeight(getExerciseById('barra_fixa_puxador'), presetUser)).toBe(0);
    expect(getStarterWeight(getExerciseById('paralelas_banco'), presetUser)).toBe(0);
    expect(getStarterWeight(getExerciseById('cardio_liss'), presetUser)).toBe(0);
    expect(getStarterWeight(getExerciseById('prancha_isometrica'), presetUser)).toBe(0);
  });

  it('respeita minReps/maxReps do template, peso corporal 0 kg e atividades em minutos', () => {
    // Supino Inclinado no Dia 1 usa 6–10 reps (padrão do catálogo é 8–12)
    const inclineOutcome = calculateNextProgression({
      exerciseId: 'supino_inclinado_halteres',
      sets: [
        { setNumber: 1, weightKg: 20, reps: 10, completedAt: '2026-01-01T10:05:00Z' },
        { setNumber: 2, weightKg: 20, reps: 10, completedAt: '2026-01-01T10:08:00Z' },
      ],
      feedback: 'no_limite',
      wasDeload: false,
      minReps: 6,
      maxReps: 10,
    });
    expect(inclineOutcome.nextWeightKg).toBe(22.5);
    expect(inclineOutcome.nextTargetReps).toBe(6);

    // Barra fixa feita com peso corporal (0 kg)
    const pullupOutcome = calculateNextProgression({
      exerciseId: 'barra_fixa_puxador',
      sets: [
        { setNumber: 1, weightKg: 0, reps: 12, completedAt: '2026-01-01T10:05:00Z' },
      ],
      feedback: 'sobrou',
      wasDeload: false,
      minReps: 6,
      maxReps: 12,
    });
    expect(pullupOutcome.nextWeightKg).toBe(0);
    expect(pullupOutcome.nextTargetReps).toBe(13);
    expect(pullupOutcome.progressionLabel).toContain('2.5 kg');

    // Recuperação ativa em minutos não disputa PR
    const cardioOutcome = calculateNextProgression({
      exerciseId: 'cardio_liss',
      sets: [
        { setNumber: 1, weightKg: 0, reps: 35, completedAt: '2026-01-01T10:35:00Z' },
      ],
      feedback: 'no_limite',
      wasDeload: false,
      minReps: 30,
      maxReps: 40,
    });
    expect(cardioOutcome.hitPR).toBe(false);
    expect(cardioOutcome.nextTargetReps).toBe(35);
    expect(cardioOutcome.progressionLabel).toBe('Recuperação ativa concluída');
  });

  it('mantém 1 série em atividades de 1 série mesmo em semana de deload', () => {
    const target = getPrescribedTarget(
      {
        exerciseId: 'cardio_liss',
        sets: 1,
        minReps: 30,
        maxReps: 40,
        restSeconds: 0,
      },
      undefined,
      presetUser,
      true
    );
    expect(target.sets).toBe(1);
    expect(target.targetReps).toBe(35);
    expect(target.isDeload).toBe(false);
  });

  it('avança fila após Dia 3 de recuperação sem acumular fadiga nem ativar deload', () => {
    const base = generateTrainingProgram(presetUser);
    const readyForDay3 = {
      ...base,
      nextTemplateIndex: 2,
      completedInCycle: 20, // já passou da semana 4
      consecutiveFatigueSessions: 1,
    };
    const next = advanceProgramAfterSession(
      readyForDay3,
      6,
      [],
      false,
      'tpl_3',
      true
    );
    expect(next.nextTemplateIndex).toBe(3); // vai para o Dia 4 (Push)
    expect(next.consecutiveFatigueSessions).toBe(1);
    expect(next.deloadActive).toBe(false);
  });
});
