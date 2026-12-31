import type {
  PlannedExercise,
  ProgramPresetId,
  WorkoutTemplateKind,
} from '../types/workout';

export interface PresetTemplateDefinition {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  kind: WorkoutTemplateKind;
  exercises: PlannedExercise[];
}

export interface ProgramPresetMeta {
  id: Exclude<ProgramPresetId, 'auto'>;
  name: string;
  shortName: string;
  splitName: string;
  description: string;
  daysPerWeek: 6;
  durationMinutes: 60;
  profile: 'masculino';
  summaryTags: string[];
  templates: PresetTemplateDefinition[];
}

export const MASCULINO_HIPERTROFIA_6D_PRESET: ProgramPresetMeta = {
  id: 'masculino_hipertrofia_6d',
  name: 'Hipertrofia Completa Masculina · 6 Dias',
  shortName: 'Hipertrofia 6 Dias',
  splitName: 'Ficha Pronta · Hipertrofia Masculina (6 dias)',
  description:
    'Upper · Lower · Descanso Ativo · Push · Pull · Legs — 5 treinos de força/volume e 1 dia de recuperação.',
  daysPerWeek: 6,
  durationMinutes: 60,
  profile: 'masculino',
  summaryTags: ['Upper/Lower', 'Push/Pull/Legs', '1 dia recuperação'],
  templates: [
    {
      id: 'tpl_1',
      code: '1',
      title: 'Superiores · Força',
      subtitle: 'Upper Body · Peito, costas, ombros e braços',
      estimatedMinutes: 60,
      kind: 'strength',
      exercises: [
        {
          exerciseId: 'supino_inclinado_halteres',
          sets: 4,
          minReps: 6,
          maxReps: 10,
          restSeconds: 90,
          cueOverride: 'Progressão de carga, foco total na amplitude.',
        },
        {
          exerciseId: 'remada_curvada_barra',
          sets: 4,
          minReps: 6,
          maxReps: 10,
          restSeconds: 90,
          cueOverride: 'Coluna neutra e firme; puxe a barra controlando a descida.',
        },
        {
          exerciseId: 'desenvolvimento_halteres',
          sets: 3,
          minReps: 8,
          maxReps: 12,
          restSeconds: 60,
          cueOverride: 'Sentado, com controle total na descida dos halteres.',
        },
        {
          exerciseId: 'barra_fixa_puxador',
          sets: 3,
          minReps: 6,
          maxReps: 12,
          restSeconds: 60,
          repGoalLabel: 'Até à falha',
          cueOverride:
            'Vá até a falha técnica; use assistência ou puxador frontal se preciso.',
        },
        {
          exerciseId: 'rosca_direta_barra',
          sets: 3,
          minReps: 8,
          maxReps: 12,
          restSeconds: 60,
          cueOverride: 'Evite balançar o tronco; cotovelos fixos ao lado do corpo.',
        },
        {
          exerciseId: 'triceps_testa_halteres',
          sets: 3,
          minReps: 8,
          maxReps: 12,
          restSeconds: 60,
          cueOverride:
            'Movimento seguro descendo os halteres ao lado da cabeça com cotovelos firmes.',
        },
      ],
    },
    {
      id: 'tpl_2',
      code: '2',
      title: 'Inferiores · Quadríceps e Força',
      subtitle: 'Lower Body · Pernas, glúteos e panturrilha',
      estimatedMinutes: 60,
      kind: 'strength',
      exercises: [
        {
          exerciseId: 'agachamento_smith',
          sets: 4,
          minReps: 6,
          maxReps: 10,
          restSeconds: 120,
          cueOverride:
            'Agachamento Smith ou Hack: estabilidade máxima para focar na força.',
        },
        {
          exerciseId: 'leg_press_45',
          sets: 4,
          minReps: 8,
          maxReps: 12,
          restSeconds: 90,
          cueOverride: 'Descida lenta e controlada sem tirar o quadril do banco.',
        },
        {
          exerciseId: 'cadeira_extensora',
          sets: 3,
          minReps: 12,
          maxReps: 15,
          restSeconds: 60,
          cueOverride: 'Segure 2 segundos de isometria contraindo forte no topo.',
        },
        {
          exerciseId: 'elevacao_pelvica',
          sets: 4,
          minReps: 10,
          maxReps: 15,
          restSeconds: 60,
          cueOverride:
            'Contração máxima dos glúteos no topo sem forçar a lombar.',
        },
        {
          exerciseId: 'panturrilha_maquina',
          sets: 5,
          minReps: 10,
          maxReps: 15,
          restSeconds: 45,
          cueOverride:
            'Amplitude total: alongue bem embaixo e suba o máximo no topo.',
        },
      ],
    },
    {
      id: 'tpl_3',
      code: '3',
      title: 'Descanso Ativo e Mobilidade',
      subtitle: 'Recuperação · Cardio leve, mobilidade e soltura',
      estimatedMinutes: 60,
      kind: 'recovery',
      exercises: [
        {
          exerciseId: 'cardio_liss',
          sets: 1,
          minReps: 30,
          maxReps: 40,
          restSeconds: 0,
          repGoalLabel: '30–40 min',
          cueOverride:
            'Cardio leve (LISS) mantendo 120–130 bpm, ritmo confortável.',
        },
        {
          exerciseId: 'mobilidade_articulacoes',
          sets: 1,
          minReps: 20,
          maxReps: 20,
          restSeconds: 0,
          repGoalLabel: '20 min',
          cueOverride: 'Mobilidade ativa focada em quadril e ombros.',
        },
        {
          exerciseId: 'liberacao_miofascial',
          sets: 1,
          minReps: 10,
          maxReps: 10,
          restSeconds: 0,
          repGoalLabel: '10 min',
          cueOverride: 'Soltura muscular com Foam Roller nas áreas mais rígidas.',
        },
      ],
    },
    {
      id: 'tpl_4',
      code: '4',
      title: 'Peito, Ombros e Tríceps',
      subtitle: 'Push · Volume e hipertrofia de empurrar',
      estimatedMinutes: 60,
      kind: 'strength',
      exercises: [
        {
          exerciseId: 'supino_halteres',
          sets: 4,
          minReps: 10,
          maxReps: 12,
          restSeconds: 60,
          cueOverride: 'Amplitude total descendo os halteres ao lado do peito.',
        },
        {
          exerciseId: 'crucifixo_inclinado_halteres',
          sets: 3,
          minReps: 12,
          maxReps: 15,
          restSeconds: 60,
          cueOverride: 'Foco no alongamento do peitoral no fundo do movimento.',
        },
        {
          exerciseId: 'elevacao_lateral_halteres',
          sets: 4,
          minReps: 12,
          maxReps: 15,
          restSeconds: 60,
          cueOverride: 'Suba até a linha do ombro sem balançar o tronco.',
        },
        {
          exerciseId: 'paralelas_banco',
          sets: 3,
          minReps: 8,
          maxReps: 15,
          restSeconds: 60,
          repGoalLabel: 'Até à falha',
          cueOverride: 'Tronco levemente inclinado; vá até a falha técnica.',
        },
        {
          exerciseId: 'triceps_frances_unilateral',
          sets: 3,
          minReps: 12,
          maxReps: 15,
          restSeconds: 60,
          cueOverride: 'Cotovelo fixo apontado para o teto em toda a execução.',
        },
        {
          exerciseId: 'abdominal_polia',
          sets: 4,
          minReps: 15,
          maxReps: 20,
          restSeconds: 45,
          cueOverride:
            'Enrole o tronco para baixo buscando progressão gradual de carga.',
        },
      ],
    },
    {
      id: 'tpl_5',
      code: '5',
      title: 'Costas e Bíceps',
      subtitle: 'Pull · Largura, espessura e postura',
      estimatedMinutes: 60,
      kind: 'strength',
      exercises: [
        {
          exerciseId: 'remada_cavalinho',
          sets: 4,
          minReps: 10,
          maxReps: 12,
          restSeconds: 60,
          cueOverride: 'Escápulas ativas juntando bem atrás a cada repetição.',
        },
        {
          exerciseId: 'puxada_aberta',
          sets: 4,
          minReps: 10,
          maxReps: 12,
          restSeconds: 60,
          cueOverride:
            'Puxe a barra até a altura do peito levando os cotovelos para baixo.',
        },
        {
          exerciseId: 'remada_unilateral_halter',
          sets: 3,
          minReps: 10,
          maxReps: 12,
          restSeconds: 60,
          cueOverride: 'Foco dorsal: puxe o halter em direção ao quadril.',
        },
        {
          exerciseId: 'crucifixo_inverso',
          sets: 3,
          minReps: 15,
          maxReps: 20,
          restSeconds: 45,
          cueOverride:
            'Postura firme e movimento controlado para posterior de ombro.',
        },
        {
          exerciseId: 'rosca_scott_maquina',
          sets: 4,
          minReps: 10,
          maxReps: 12,
          restSeconds: 60,
          cueOverride:
            'Controle na descida sem descolar os cotovelos do apoio.',
        },
        {
          exerciseId: 'prancha_isometrica',
          sets: 4,
          minReps: 45,
          maxReps: 90,
          restSeconds: 60,
          repGoalLabel: 'Máx. tempo',
          cueOverride: 'Core firme e coluna alinhada pelo máximo de tempo.',
        },
      ],
    },
    {
      id: 'tpl_6',
      code: '6',
      title: 'Pernas · Posteriores e Volume',
      subtitle: 'Legs · Posterior de coxa, glúteos e panturrilha',
      estimatedMinutes: 60,
      kind: 'strength',
      exercises: [
        {
          exerciseId: 'stiff_halteres',
          sets: 4,
          minReps: 10,
          maxReps: 12,
          restSeconds: 90,
          cueOverride:
            'Proteção lombar: coluna reta, quadril para trás e peso rente às pernas.',
        },
        {
          exerciseId: 'mesa_flexora',
          sets: 4,
          minReps: 12,
          maxReps: 15,
          restSeconds: 60,
          cueOverride: 'Faça isometria de 1–2s contraindo forte o posterior.',
        },
        {
          exerciseId: 'agachamento_bulgaro',
          sets: 3,
          minReps: 10,
          maxReps: 12,
          restSeconds: 60,
          cueOverride:
            'Equilíbrio e controle na descida empurrando pela perna da frente.',
        },
        {
          exerciseId: 'cadeira_abdutora',
          sets: 3,
          minReps: 15,
          maxReps: 20,
          restSeconds: 45,
          cueOverride:
            'Incline o tronco levemente à frente para máxima ativação.',
        },
        {
          exerciseId: 'panturrilha_sentada',
          sets: 5,
          minReps: 15,
          maxReps: 20,
          restSeconds: 45,
          cueOverride:
            'Amplitude completa alongando bem embaixo e contraindo no topo.',
        },
      ],
    },
  ],
};

export const PROGRAM_PRESETS: ProgramPresetMeta[] = [
  MASCULINO_HIPERTROFIA_6D_PRESET,
];

export function getProgramPresetById(
  id?: ProgramPresetId
): ProgramPresetMeta | null {
  if (!id || id === 'auto') return null;
  return PROGRAM_PRESETS.find((preset) => preset.id === id) ?? null;
}
