import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Dumbbell,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { APP_CONFIG } from '../config/app';
import { MASCULINO_HIPERTROFIA_6D_PRESET } from '../data/presets';
import { calculateProteinGoal } from '../engine/programGenerator';
import type { OnboardingAnswers } from '../hooks/useAppState';
import type {
  BiologicalProfile,
  DaysPerWeek,
  ExperienceLevel,
  FocusArea,
  JointLimitation,
  ProgramPresetId,
  UserProfile,
  WorkoutDurationMinutes,
} from '../types/workout';

interface OnboardingPageProps {
  initialProfile?: UserProfile | null;
  onCancel?: () => void;
  onComplete: (answers: OnboardingAnswers, startNow: boolean) => Promise<void>;
}

const DAYS_OPTIONS: Array<{ value: DaysPerWeek; label: string; hint: string }> = [
  { value: 2, label: '2 dias', hint: 'Essencial e consistente' },
  { value: 3, label: '3 dias', hint: 'Melhor custo-benefício para ganhar massa' },
  { value: 4, label: '4 dias', hint: 'Excelente equilíbrio entre volume e descanso' },
  { value: 5, label: '5 dias', hint: 'Foco acelerado em hipertrofia' },
  { value: 6, label: '6 dias', hint: 'Alta frequência para quem ama treinar' },
];

const DURATION_OPTIONS: Array<{
  value: WorkoutDurationMinutes;
  label: string;
  hint: string;
}> = [
  { value: 30, label: '30 min', hint: 'Direto ao ponto · 4 exercícios' },
  { value: 45, label: '45 min', hint: 'Ritmo ideal · 5 exercícios' },
  { value: 60, label: '60 min', hint: 'Completo · 6 exercícios' },
  { value: 75, label: '75 min', hint: 'Volume máximo · 7 exercícios' },
];

const FOCUS_OPTIONS: Array<{ value: FocusArea; label: string; hint: string }> = [
  { value: 'equilibrado', label: 'Corpo equilibrado', hint: 'Ganho de massa proporcional no corpo todo' },
  { value: 'peito_bracos', label: 'Peito e braços', hint: 'Ênfase visual na parte superior frontal' },
  { value: 'costas_ombros', label: 'Costas e ombros', hint: 'Postura forte e ombros mais largos' },
  { value: 'pernas_gluteos', label: 'Pernas e glúteos', hint: 'Mais volume e força em membros inferiores' },
];

const LIMITATION_OPTIONS: Array<{
  value: JointLimitation;
  label: string;
  hint: string;
}> = [
  { value: 'ombro', label: 'Ombros sensíveis', hint: 'Evitamos ângulos que comprimem o ombro' },
  { value: 'joelho', label: 'Joelhos sensíveis', hint: 'Priorizamos máquinas guiadas suaves' },
  { value: 'lombar', label: 'Lombar sensível', hint: 'Trocamos movimentos pesados por apoio no peito/banco' },
];

export function OnboardingPage({
  initialProfile,
  onCancel,
  onComplete,
}: OnboardingPageProps) {
  const isEditing = Boolean(initialProfile);
  const [step, setStep] = useState(isEditing ? 1 : 0); // 0 = boas-vindas, 1..5 = perguntas, 6 = plano pronto
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState(
    initialProfile && initialProfile.name !== 'Atleta' ? initialProfile.name : ''
  );
  const [daysPerWeek, setDaysPerWeek] = useState<DaysPerWeek>(
    initialProfile?.daysPerWeek ?? 3
  );
  const [durationMinutes, setDurationMinutes] = useState<WorkoutDurationMinutes>(
    initialProfile?.durationMinutes ?? 45
  );
  const [profile, setProfile] = useState<BiologicalProfile>(
    initialProfile?.profile ?? 'masculino'
  );
  const [focus, setFocus] = useState<FocusArea>(
    initialProfile?.focus ?? 'equilibrado'
  );
  const [experience, setExperience] = useState<ExperienceLevel>(
    initialProfile?.experience ?? 'iniciante'
  );
  const [weightKg, setWeightKg] = useState<number>(initialProfile?.weightKg ?? 75);
  const [limitations, setLimitations] = useState<JointLimitation[]>(
    initialProfile?.limitations ?? []
  );
  const [presetId, setPresetId] = useState<ProgramPresetId>(
    initialProfile?.presetId ?? 'auto'
  );

  const toggleLimitation = (item: JointLimitation) => {
    setLimitations((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const applyPresetShortcut = () => {
    setPresetId(MASCULINO_HIPERTROFIA_6D_PRESET.id);
    setProfile(MASCULINO_HIPERTROFIA_6D_PRESET.profile);
    setDaysPerWeek(MASCULINO_HIPERTROFIA_6D_PRESET.daysPerWeek);
    setDurationMinutes(MASCULINO_HIPERTROFIA_6D_PRESET.durationMinutes);
    setExperience('intermediario');
    setFocus('equilibrado');
    setStep(4);
  };

  const handleFinish = async (startNow: boolean) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await onComplete(
        {
          name: name.trim() || 'Atleta',
          daysPerWeek,
          durationMinutes,
          profile,
          experience,
          focus,
          weightKg,
          limitations,
          presetId,
        },
        startNow
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 0) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-between bg-slate-50 px-6 pt-12 pb-safe">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-blue-700 ring-1 ring-blue-100">
            <Sparkles className="h-3.5 w-3.5" />
            Pronto em 30 segundos · Sem conta
          </div>

          <div className="mt-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
            <Dumbbell className="h-7 w-7" />
          </div>

          <h1 className="mt-6 text-3xl leading-tight font-extrabold tracking-tight text-slate-900">
            Ganhe massa sem precisar estudar nada.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            O <strong className="font-semibold text-slate-900">{APP_CONFIG.name}</strong> monta seu treino, calcula o peso certo e evolui sua carga automaticamente a cada sessão.
          </p>

          <div className="mt-8 space-y-3">
            {[
              {
                icon: Check,
                title: 'Tudo pronto na palma da mão',
                desc: 'Nada de siglas técnicas ou planilhas confusas.',
              },
              {
                icon: Clock,
                title: '1 toque por série na academia',
                desc: 'Peso preenchido, descanso automático e troca se o aparelho estiver ocupado.',
              },
              {
                icon: ShieldCheck,
                title: '100% offline no seu celular',
                desc: 'Funciona mesmo sem sinal dentro da academia.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Icon className="h-4 w-4" strokeWidth={2.5} />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-slate-900">{item.title}</div>
                    <div className="text-xs leading-relaxed text-slate-500">
                      {item.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5 pt-8 pb-4">
          <button
            type="button"
            onClick={() => setStep(1)}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 active:scale-[0.99]"
          >
            Montar meu treino agora
            <ArrowRight className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={applyPresetShortcut}
            className="flex w-full items-center justify-between rounded-2xl bg-white px-4 py-3 text-left shadow-xs ring-1 ring-slate-200/90 transition hover:ring-blue-300 active:scale-[0.99]"
          >
            <div className="pr-2">
              <div className="text-xs font-extrabold text-slate-900">
                Ou usar Ficha Pronta · Hipertrofia Masculina (6 dias)
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                Upper · Lower · Descanso Ativo · Push · Pull · Legs
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-blue-600" />
          </button>
        </div>
      </div>
    );
  }

  const totalQuestions = 5;
  const progressPct = Math.min(100, Math.round((step / totalQuestions) * 100));

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-between bg-slate-50 px-5 pt-5 pb-safe">
      <div>
        {/* Cabeçalho com progresso */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (step === 1 && onCancel) {
                onCancel();
              } else {
                setStep((s) => Math.max(isEditing ? 1 : 0, s - 1));
              }
            }}
            aria-label={step === 1 && onCancel ? 'Cancelar' : 'Voltar'}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-600 shadow-xs ring-1 ring-slate-200"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex-1">
            <div className="h-2 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{ width: `${step <= totalQuestions ? progressPct : 100}%` }}
              />
            </div>
          </div>
          {onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg px-2 py-1 text-xs font-bold text-slate-500 hover:bg-slate-200/60"
            >
              Cancelar
            </button>
          ) : (
            <span className="text-xs font-bold text-slate-400 tabular-nums">
              {step <= totalQuestions ? `${step}/${totalQuestions}` : 'Pronto'}
            </span>
          )}
        </div>

        {/* PASSO 1: Dias por semana */}
        {step === 1 && (
          <div className="mt-7">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Quantos dias por semana você quer treinar?
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Se faltar um dia, seu plano se ajusta sozinho — nada atrasa.
            </p>
            <div className="mt-6 space-y-2.5">
              {DAYS_OPTIONS.map((opt) => {
                const selected = daysPerWeek === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setDaysPerWeek(opt.value);
                      setStep(2);
                    }}
                    className={`flex w-full items-center justify-between rounded-2xl p-4 text-left transition active:scale-[0.99] ${
                      selected
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                        : 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80 hover:ring-blue-300'
                    }`}
                  >
                    <div>
                      <div className="text-base font-bold">{opt.label}</div>
                      <div
                        className={`text-xs ${
                          selected ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {opt.hint}
                      </div>
                    </div>
                    {opt.value === 3 && (
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          selected
                            ? 'bg-white/20 text-white'
                            : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        Popular
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* PASSO 2: Tempo por treino */}
        {step === 2 && (
          <div className="mt-7">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Quanto tempo você tem na academia?
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Ajustamos exercícios e séries para caber exatamente na sua rotina.
            </p>
            <div className="mt-6 space-y-2.5">
              {DURATION_OPTIONS.map((opt) => {
                const selected = durationMinutes === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setDurationMinutes(opt.value);
                      setStep(3);
                    }}
                    className={`flex w-full items-center justify-between rounded-2xl p-4 text-left transition active:scale-[0.99] ${
                      selected
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                        : 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80 hover:ring-blue-300'
                    }`}
                  >
                    <div>
                      <div className="text-base font-bold">{opt.label}</div>
                      <div
                        className={`text-xs ${
                          selected ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {opt.hint}
                      </div>
                    </div>
                    {selected && <Check className="h-5 w-5" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* PASSO 3: Perfil e Foco */}
        {step === 3 && (
          <div className="mt-7">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Qual seu foco principal de ganho de massa?
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Usamos isso para sugerir cargas iniciais realistas e priorizar os exercícios certos.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {(
                [
                  { value: 'masculino', label: 'Masculino' },
                  { value: 'feminino', label: 'Feminino' },
                ] as const
              ).map((item) => {
                const active = profile === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setProfile(item.value);
                      if (item.value === 'feminino') {
                        setPresetId('auto');
                        if (weightKg === 75) setWeightKg(62);
                      }
                      if (item.value === 'masculino' && weightKg === 62) {
                        setWeightKg(75);
                      }
                    }}
                    className={`h-12 rounded-2xl text-sm font-bold transition ${
                      active
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-white text-slate-700 ring-1 ring-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 space-y-2.5">
              {profile === 'masculino' && (
                <button
                  type="button"
                  onClick={() => {
                    setPresetId(MASCULINO_HIPERTROFIA_6D_PRESET.id);
                    setDaysPerWeek(MASCULINO_HIPERTROFIA_6D_PRESET.daysPerWeek);
                    setDurationMinutes(MASCULINO_HIPERTROFIA_6D_PRESET.durationMinutes);
                  }}
                  className={`flex w-full items-center justify-between rounded-2xl p-4 text-left transition ${
                    presetId === MASCULINO_HIPERTROFIA_6D_PRESET.id
                      ? 'bg-slate-900 text-white shadow-md ring-2 ring-blue-500'
                      : 'bg-blue-50/70 text-slate-900 shadow-xs ring-1 ring-blue-200 hover:bg-blue-50'
                  }`}
                >
                  <div className="pr-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-extrabold">
                        Ficha Pronta · {MASCULINO_HIPERTROFIA_6D_PRESET.shortName}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          presetId === MASCULINO_HIPERTROFIA_6D_PRESET.id
                            ? 'bg-blue-500 text-white'
                            : 'bg-blue-600 text-white'
                        }`}
                      >
                        Sugestão
                      </span>
                    </div>
                    <div
                      className={`mt-0.5 text-xs ${
                        presetId === MASCULINO_HIPERTROFIA_6D_PRESET.id
                          ? 'text-slate-200'
                          : 'text-slate-600'
                      }`}
                    >
                      Upper · Lower · Recuperação Ativa · Push · Pull · Legs
                    </div>
                  </div>
                  {presetId === MASCULINO_HIPERTROFIA_6D_PRESET.id && (
                    <Check className="h-5 w-5 shrink-0 text-blue-400" />
                  )}
                </button>
              )}

              {FOCUS_OPTIONS.map((opt) => {
                const selected = presetId === 'auto' && focus === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setPresetId('auto');
                      setFocus(opt.value);
                    }}
                    className={`flex w-full items-center justify-between rounded-2xl p-4 text-left transition ${
                      selected
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                        : 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold">{opt.label}</div>
                      <div
                        className={`text-xs ${
                          selected ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {opt.hint}
                      </div>
                    </div>
                    {selected && <Check className="h-5 w-5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* PASSO 4: Nível e Peso Atual */}
        {step === 4 && (
          <div className="mt-7">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Experiência e peso atual
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Calculamos sua meta simples de proteína e o ponto de partida das cargas.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-2.5">
              {(
                [
                  {
                    value: 'iniciante',
                    title: 'Iniciante ou voltando agora',
                    desc: 'Foco em máquinas seguras, evolução constante e curva rápida',
                  },
                  {
                    value: 'intermediario',
                    title: 'Já treino há alguns meses',
                    desc: 'Cargas iniciais mais firmes e volume otimizado para hipertrofia',
                  },
                ] as const
              ).map((item) => {
                const active = experience === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setExperience(item.value)}
                    className={`flex items-center justify-between rounded-2xl p-4 text-left transition ${
                      active
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                        : 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80'
                    }`}
                  >
                    <div className="pr-2">
                      <div className="text-sm font-bold">{item.title}</div>
                      <div
                        className={`mt-0.5 text-xs ${
                          active ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {item.desc}
                      </div>
                    </div>
                    {active && <Check className="h-5 w-5 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 rounded-3xl bg-white p-5 shadow-xs ring-1 ring-slate-200/80">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-bold text-slate-700">Peso atual</span>
                <span className="text-3xl font-extrabold text-blue-600 tabular-nums">
                  {weightKg} <span className="text-base font-semibold text-slate-400">kg</span>
                </span>
              </div>
              <input
                type="range"
                min={40}
                max={140}
                step={1}
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="mt-4 h-2 w-full cursor-pointer accent-blue-600"
              />
              <div className="mt-2 flex justify-between text-xs text-slate-400">
                <span>40 kg</span>
                <span>Meta proteína: ~{calculateProteinGoal(weightKg)}g/dia</span>
                <span>140 kg</span>
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-500">
                Como prefere ser chamado? (opcional)
              </label>
              <input
                type="text"
                placeholder="Ex: Rafael, Ana..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 h-12 w-full rounded-2xl bg-white px-4 text-sm font-medium text-slate-900 ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        )}

        {/* PASSO 5: Cuidado com articulações */}
        {step === 5 && (
          <div className="mt-7">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Algum incômodo articular para proteger?
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Opcional. Se marcar algum, trocamos automaticamente exercícios de risco por opções seguras.
            </p>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={() => setLimitations([])}
                className={`flex w-full items-center justify-between rounded-2xl p-4 text-left transition ${
                  limitations.length === 0
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80'
                }`}
              >
                <div>
                  <div className="text-sm font-bold">Nenhum desconforto</div>
                  <div
                    className={`text-xs ${
                      limitations.length === 0 ? 'text-emerald-100' : 'text-slate-500'
                    }`}
                  >
                    Liberar toda a biblioteca de exercícios de hipertrofia
                  </div>
                </div>
                {limitations.length === 0 && <Check className="h-5 w-5" />}
              </button>

              {LIMITATION_OPTIONS.map((opt) => {
                const selected = limitations.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleLimitation(opt.value)}
                    className={`flex w-full items-center justify-between rounded-2xl p-4 text-left transition ${
                      selected
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                        : 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80'
                    }`}
                  >
                    <div className="pr-2">
                      <div className="text-sm font-bold">{opt.label}</div>
                      <div
                        className={`text-xs ${
                          selected ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {opt.hint}
                      </div>
                    </div>
                    {selected && <Check className="h-5 w-5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* PASSO 6: Plano Pronto */}
        {step === 6 && (
          <div className="mt-7">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
              <Check className="h-3.5 w-3.5" strokeWidth={3} />
              Seu plano foi criado
            </div>

            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
              Tudo pronto{name.trim() ? `, ${name.trim()}` : ''}!
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Montamos seu ciclo automático de 8 semanas para ganho de massa. Você só precisa abrir o app na academia e tocar em concluir.
            </p>

            <div className="mt-6 space-y-3 rounded-3xl bg-white p-5 shadow-xs ring-1 ring-slate-200/80">
              {presetId === MASCULINO_HIPERTROFIA_6D_PRESET.id && (
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <span className="text-xs font-semibold text-slate-500">Programa</span>
                  <span className="text-right text-sm font-bold text-blue-700">
                    Ficha Pronta · Hipertrofia 6 Dias (5 força + 1 recuperação ativa)
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-xs font-semibold text-slate-500">Frequência</span>
                <span className="text-sm font-bold text-slate-900">
                  {daysPerWeek} treinos / semana · ~{durationMinutes} min
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-xs font-semibold text-slate-500">Progressão</span>
                <span className="text-sm font-bold text-blue-600">
                  Automática (peso e reps)
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-xs font-semibold text-slate-500">Meta de proteína</span>
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {calculateProteinGoal(weightKg)}g / dia (≈{' '}
                  {Math.round(
                    calculateProteinGoal(weightKg) / APP_CONFIG.proteinServingGrams
                  )}{' '}
                  porções)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Proteção articular</span>
                <span className="text-sm font-bold text-slate-900">
                  {limitations.length === 0
                    ? 'Padrão completo'
                    : limitations.map((l) => l[0].toUpperCase() + l.slice(1)).join(', ')}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Rodapé de ação */}
      <div className="pt-6 pb-4">
        {step >= 3 && step <= 5 && (
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 active:scale-[0.99]"
          >
            {step === 5 ? 'Gerar meu plano pronto' : 'Continuar'}
            <ArrowRight className="h-5 w-5" />
          </button>
        )}

        {step === 6 && (
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleFinish(true)}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 active:scale-[0.99] disabled:opacity-60"
            >
              Começar meu 1º treino agora
              <ArrowRight className="h-5 w-5" />
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleFinish(false)}
              className="flex h-12 w-full items-center justify-center rounded-2xl bg-white text-sm font-bold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50"
            >
              Ir para a tela inicial primeiro
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
