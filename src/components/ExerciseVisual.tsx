import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '../data/exercises';
import type { ExerciseDefinition, MovementPattern, MuscleGroup } from '../types/workout';

interface ExerciseVisualProps {
  exercise: ExerciseDefinition;
  compact?: boolean;
  cueOverride?: string;
}

/** Mini mapa anatômico limpo destacando o grupo muscular alvo */
function MuscleMapBadge({ muscle }: { muscle: MuscleGroup }) {
  const isRecovery = muscle === 'cardio' || muscle === 'mobilidade';
  const isBack =
    muscle === 'costas' ||
    muscle === 'posterior' ||
    muscle === 'gluteos' ||
    muscle === 'panturrilha' ||
    muscle === 'triceps';

  const active = isRecovery ? '#10B981' : '#2563EB';
  const inactive = '#CBD5E1';

  return (
    <div className="flex flex-col items-center gap-0.5 rounded-2xl bg-white/95 px-2.5 py-1.5 shadow-sm ring-1 ring-slate-200/80">
      <span className="text-[9px] font-bold tracking-wide text-slate-400 uppercase">
        {isRecovery ? 'Corpo' : isBack ? 'Costas' : 'Frente'}
      </span>
      <svg viewBox="0 0 64 112" className="h-13 w-9" aria-hidden="true">
        {/* Cabeça */}
        <circle cx="32" cy="11" r="7" fill="#94A3B8" />
        {/* Tronco base */}
        <path
          d="M20 22 C20 20 44 20 44 22 L41 56 L23 56 Z"
          fill={isRecovery ? active : inactive}
        />
        {/* Peito ou Costas */}
        {muscle === 'peito' && (
          <path d="M21 24 Q32 28 43 24 L42 36 Q32 39 22 36 Z" fill={active} />
        )}
        {muscle === 'costas' && (
          <path d="M20 23 L44 23 L40 46 L24 46 Z" fill={active} />
        )}
        {/* Abdômen */}
        {muscle === 'abdomen' && (
          <rect x="26" y="36" width="12" height="18" rx="4" fill={active} />
        )}
        {/* Ombros */}
        <circle
          cx="18"
          cy="26"
          r="5"
          fill={muscle === 'ombros' || isRecovery ? active : inactive}
        />
        <circle
          cx="46"
          cy="26"
          r="5"
          fill={muscle === 'ombros' || isRecovery ? active : inactive}
        />
        {/* Braços (Bíceps / Tríceps) */}
        <rect
          x="13"
          y="31"
          width="6"
          height="22"
          rx="3"
          fill={muscle === 'biceps' || muscle === 'triceps' ? active : inactive}
        />
        <rect
          x="45"
          y="31"
          width="6"
          height="22"
          rx="3"
          fill={muscle === 'biceps' || muscle === 'triceps' ? active : inactive}
        />
        {/* Glúteos */}
        <rect
          x="22"
          y="53"
          width="20"
          height="11"
          rx="5"
          fill={muscle === 'gluteos' || isRecovery ? active : inactive}
        />
        {/* Coxas (Quadríceps / Posterior) */}
        <rect
          x="22"
          y="63"
          width="8.5"
          height="24"
          rx="4"
          fill={
            muscle === 'quadriceps' || muscle === 'posterior' || isRecovery
              ? active
              : inactive
          }
        />
        <rect
          x="33.5"
          y="63"
          width="8.5"
          height="24"
          rx="4"
          fill={
            muscle === 'quadriceps' || muscle === 'posterior' || isRecovery
              ? active
              : inactive
          }
        />
        {/* Panturrilhas */}
        <rect
          x="23"
          y="89"
          width="7"
          height="18"
          rx="3.5"
          fill={muscle === 'panturrilha' || isRecovery ? active : inactive}
        />
        <rect
          x="34"
          y="89"
          width="7"
          height="18"
          rx="3.5"
          fill={muscle === 'panturrilha' || isRecovery ? active : inactive}
        />
      </svg>
      <span
        className={`text-[10px] font-semibold tracking-tight ${
          isRecovery ? 'text-emerald-700' : 'text-blue-700'
        }`}
      >
        {MUSCLE_LABELS[muscle]}
      </span>
    </div>
  );
}

/** Loop animado leve de 3s para entendimento instantâneo sem leitura */
function MovementAnimation({ pattern }: { pattern: MovementPattern }) {
  switch (pattern) {
    case 'push_h':
      return (
        <svg viewBox="0 0 220 124" className="h-full w-full" aria-hidden="true">
          {/* Encosto */}
          <rect x="44" y="28" width="12" height="66" rx="6" fill="#CBD5E1" />
          {/* Assento */}
          <rect x="44" y="84" width="44" height="10" rx="5" fill="#CBD5E1" />
          {/* Atleta sentado */}
          <circle cx="68" cy="36" r="10" fill="#334155" />
          <line x1="66" y1="48" x2="66" y2="82" stroke="#334155" strokeWidth="10" strokeLinecap="round" />
          <line x1="68" y1="82" x2="96" y2="84" stroke="#475569" strokeWidth="9" strokeLinecap="round" />
          <line x1="96" y1="84" x2="96" y2="108" stroke="#475569" strokeWidth="8" strokeLinecap="round" />
          {/* Movimento de empurrar à frente */}
          <g className="anim-push-h">
            <line x1="72" y1="54" x2="112" y2="54" stroke="#2563EB" strokeWidth="9" strokeLinecap="round" />
            <rect x="110" y="38" width="10" height="32" rx="5" fill="#1D4ED8" />
            <path d="M130 54 L146 54 M140 48 L146 54 L140 60" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </g>
        </svg>
      );

    case 'push_v':
      return (
        <svg viewBox="0 0 220 124" className="h-full w-full" aria-hidden="true">
          <rect x="92" y="54" width="12" height="48" rx="6" fill="#CBD5E1" />
          <circle cx="110" cy="48" r="10" fill="#334155" />
          <line x1="110" y1="60" x2="110" y2="96" stroke="#334155" strokeWidth="11" strokeLinecap="round" />
          <g className="anim-push-v">
            <line x1="84" y1="56" x2="136" y2="56" stroke="#1D4ED8" strokeWidth="5" strokeLinecap="round" />
            <rect x="74" y="47" width="10" height="18" rx="3" fill="#2563EB" />
            <rect x="136" y="47" width="10" height="18" rx="3" fill="#2563EB" />
            <line x1="94" y1="64" x2="88" y2="56" stroke="#2563EB" strokeWidth="7" strokeLinecap="round" />
            <line x1="126" y1="64" x2="132" y2="56" stroke="#2563EB" strokeWidth="7" strokeLinecap="round" />
          </g>
          <path d="M164 62 L164 36 M158 42 L164 36 L170 42" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );

    case 'pull_v':
      return (
        <svg viewBox="0 0 220 124" className="h-full w-full" aria-hidden="true">
          <line x1="110" y1="8" x2="110" y2="30" stroke="#94A3B8" strokeWidth="3" strokeDasharray="4 3" />
          <rect x="86" y="92" width="48" height="10" rx="5" fill="#CBD5E1" />
          <circle cx="110" cy="52" r="10" fill="#334155" />
          <line x1="110" y1="64" x2="110" y2="94" stroke="#334155" strokeWidth="11" strokeLinecap="round" />
          <g className="anim-pull-v">
            <line x1="72" y1="42" x2="148" y2="42" stroke="#1D4ED8" strokeWidth="6" strokeLinecap="round" />
            <line x1="94" y1="68" x2="80" y2="42" stroke="#2563EB" strokeWidth="7" strokeLinecap="round" />
            <line x1="126" y1="68" x2="140" y2="42" stroke="#2563EB" strokeWidth="7" strokeLinecap="round" />
          </g>
          <path d="M168 34 L168 62 M162 56 L168 62 L174 56" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );

    case 'pull_h':
      return (
        <svg viewBox="0 0 220 124" className="h-full w-full" aria-hidden="true">
          <rect x="88" y="42" width="10" height="46" rx="5" fill="#CBD5E1" />
          <rect x="52" y="84" width="46" height="10" rx="5" fill="#CBD5E1" />
          <circle cx="76" cy="36" r="10" fill="#334155" />
          <line x1="76" y1="48" x2="76" y2="82" stroke="#334155" strokeWidth="10" strokeLinecap="round" />
          <line x1="114" y1="56" x2="164" y2="56" stroke="#94A3B8" strokeWidth="3" strokeDasharray="4 3" />
          <g className="anim-pull-h">
            <line x1="80" y1="56" x2="118" y2="56" stroke="#2563EB" strokeWidth="9" strokeLinecap="round" />
            <rect x="116" y="45" width="9" height="22" rx="4" fill="#1D4ED8" />
          </g>
          <path d="M150 42 L130 42 M136 36 L130 42 L136 48" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );

    case 'squat':
      return (
        <svg viewBox="0 0 220 124" className="h-full w-full" aria-hidden="true">
          <line x1="60" y1="108" x2="160" y2="108" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
          <g className="anim-squat">
            <circle cx="110" cy="24" r="10" fill="#334155" />
            <line x1="110" y1="36" x2="108" y2="66" stroke="#334155" strokeWidth="11" strokeLinecap="round" />
            <line x1="108" y1="66" x2="124" y2="84" stroke="#2563EB" strokeWidth="10" strokeLinecap="round" />
            <line x1="124" y1="84" x2="114" y2="105" stroke="#2563EB" strokeWidth="9" strokeLinecap="round" />
            <line x1="104" y1="66" x2="94" y2="86" stroke="#1D4ED8" strokeWidth="9" strokeLinecap="round" />
            <line x1="94" y1="86" x2="98" y2="105" stroke="#1D4ED8" strokeWidth="8" strokeLinecap="round" />
          </g>
          <path d="M162 42 L162 72 M156 48 L162 42 L168 48 M156 66 L162 72 L168 66" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );

    case 'hinge':
      return (
        <svg viewBox="0 0 220 124" className="h-full w-full" aria-hidden="true">
          <line x1="60" y1="108" x2="160" y2="108" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
          <line x1="106" y1="74" x2="106" y2="105" stroke="#475569" strokeWidth="10" strokeLinecap="round" />
          <g className="anim-hinge">
            <line x1="106" y1="72" x2="108" y2="38" stroke="#2563EB" strokeWidth="11" strokeLinecap="round" />
            <circle cx="110" cy="24" r="9.5" fill="#334155" />
            <line x1="110" y1="44" x2="118" y2="78" stroke="#1D4ED8" strokeWidth="7" strokeLinecap="round" />
            <circle cx="118" cy="82" r="6" fill="#2563EB" />
          </g>
        </svg>
      );

    case 'curl':
      return (
        <svg viewBox="0 0 220 124" className="h-full w-full" aria-hidden="true">
          <circle cx="102" cy="28" r="10" fill="#334155" />
          <line x1="102" y1="40" x2="102" y2="98" stroke="#334155" strokeWidth="11" strokeLinecap="round" />
          <line x1="104" y1="46" x2="108" y2="68" stroke="#475569" strokeWidth="8" strokeLinecap="round" />
          <g className="anim-curl">
            <line x1="108" y1="68" x2="142" y2="68" stroke="#2563EB" strokeWidth="8" strokeLinecap="round" />
            <circle cx="145" cy="68" r="7" fill="#1D4ED8" />
          </g>
        </svg>
      );

    case 'extend':
      return (
        <svg viewBox="0 0 220 124" className="h-full w-full" aria-hidden="true">
          <circle cx="100" cy="28" r="10" fill="#334155" />
          <line x1="100" y1="40" x2="100" y2="98" stroke="#334155" strokeWidth="11" strokeLinecap="round" />
          <line x1="104" y1="46" x2="108" y2="66" stroke="#475569" strokeWidth="8" strokeLinecap="round" />
          <g className="anim-extend">
            <line x1="108" y1="66" x2="142" y2="66" stroke="#2563EB" strokeWidth="8" strokeLinecap="round" />
            <circle cx="145" cy="66" r="6.5" fill="#1D4ED8" />
          </g>
        </svg>
      );

    case 'raise':
      return (
        <svg viewBox="0 0 220 124" className="h-full w-full" aria-hidden="true">
          <circle cx="110" cy="26" r="10" fill="#334155" />
          <line x1="110" y1="38" x2="110" y2="98" stroke="#334155" strokeWidth="11" strokeLinecap="round" />
          <g className="anim-raise">
            <line x1="114" y1="46" x2="118" y2="82" stroke="#2563EB" strokeWidth="8" strokeLinecap="round" />
            <circle cx="118" cy="85" r="6.5" fill="#1D4ED8" />
          </g>
          <path d="M154 78 Q166 56 156 40" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" fill="none" />
        </svg>
      );

    case 'calf':
      return (
        <svg viewBox="0 0 220 124" className="h-full w-full" aria-hidden="true">
          <rect x="82" y="98" width="56" height="12" rx="4" fill="#CBD5E1" />
          <g className="anim-calf">
            <circle cx="110" cy="24" r="9" fill="#334155" />
            <line x1="110" y1="36" x2="110" y2="72" stroke="#334155" strokeWidth="10" strokeLinecap="round" />
            <line x1="110" y1="72" x2="110" y2="96" stroke="#2563EB" strokeWidth="9" strokeLinecap="round" />
            <line x1="108" y1="96" x2="122" y2="96" stroke="#1D4ED8" strokeWidth="6" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'core':
      return (
        <svg viewBox="0 0 220 124" className="h-full w-full" aria-hidden="true">
          <line x1="56" y1="98" x2="164" y2="98" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
          <line x1="108" y1="88" x2="144" y2="88" stroke="#475569" strokeWidth="10" strokeLinecap="round" />
          <g className="anim-core">
            <line x1="108" y1="88" x2="78" y2="62" stroke="#2563EB" strokeWidth="11" strokeLinecap="round" />
            <circle cx="68" cy="52" r="9.5" fill="#334155" />
          </g>
        </svg>
      );

    case 'cardio':
      return (
        <svg viewBox="0 0 220 124" className="h-full w-full" aria-hidden="true">
          <line x1="52" y1="104" x2="168" y2="104" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
          <g className="anim-cardio">
            <circle cx="110" cy="24" r="9.5" fill="#334155" />
            <line x1="109" y1="36" x2="104" y2="68" stroke="#10B981" strokeWidth="11" strokeLinecap="round" />
            <line x1="109" y1="42" x2="128" y2="54" stroke="#059669" strokeWidth="7" strokeLinecap="round" />
            <line x1="109" y1="42" x2="90" y2="56" stroke="#059669" strokeWidth="7" strokeLinecap="round" />
            <line x1="104" y1="68" x2="126" y2="86" stroke="#10B981" strokeWidth="9" strokeLinecap="round" />
            <line x1="126" y1="86" x2="132" y2="101" stroke="#10B981" strokeWidth="8" strokeLinecap="round" />
            <line x1="104" y1="68" x2="86" y2="88" stroke="#059669" strokeWidth="9" strokeLinecap="round" />
            <line x1="86" y1="88" x2="76" y2="100" stroke="#059669" strokeWidth="8" strokeLinecap="round" />
          </g>
          <path d="M44 58 h14 l6-14 l8 24 l6-10 h12" fill="none" stroke="#34D399" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'mobility':
      return (
        <svg viewBox="0 0 220 124" className="h-full w-full" aria-hidden="true">
          <line x1="56" y1="104" x2="164" y2="104" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
          <g className="anim-mobility">
            <circle cx="110" cy="62" r="34" fill="none" stroke="#A7F3D0" strokeWidth="5" strokeDasharray="10 6" />
            <circle cx="110" cy="40" r="8.5" fill="#334155" />
            <line x1="110" y1="50" x2="110" y2="76" stroke="#10B981" strokeWidth="10" strokeLinecap="round" />
            <line x1="110" y1="56" x2="82" y2="42" stroke="#059669" strokeWidth="7" strokeLinecap="round" />
            <line x1="110" y1="56" x2="138" y2="42" stroke="#059669" strokeWidth="7" strokeLinecap="round" />
            <line x1="110" y1="76" x2="94" y2="96" stroke="#10B981" strokeWidth="8" strokeLinecap="round" />
            <line x1="110" y1="76" x2="126" y2="96" stroke="#10B981" strokeWidth="8" strokeLinecap="round" />
          </g>
        </svg>
      );
  }
}

export function ExerciseVisual({
  exercise,
  compact = false,
  cueOverride,
}: ExerciseVisualProps) {
  const isRecovery =
    exercise.muscle === 'cardio' || exercise.muscle === 'mobilidade';
  return (
    <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200/80">
      <div
        className={`relative flex items-center justify-between px-4 ${
          isRecovery
            ? 'bg-gradient-to-br from-slate-50 via-emerald-50/50 to-slate-100/80'
            : 'bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-100/80'
        } ${compact ? 'h-32' : 'h-44'}`}
      >
        {/* Badge de equipamento discreta */}
        <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-600 shadow-xs ring-1 ring-slate-200/80">
          {isRecovery ? 'Recuperação ativa' : EQUIPMENT_LABELS[exercise.equipment]}
        </span>

        {/* Área principal: vídeo/GIF próprio se configurado, senão loop SVG animado */}
        <div className="flex h-full flex-1 items-center justify-center pr-2">
          {exercise.mediaUrl ? (
            exercise.mediaUrl.endsWith('.mp4') || exercise.mediaUrl.endsWith('.webm') ? (
              <video
                src={exercise.mediaUrl}
                autoPlay
                loop
                muted
                playsInline
                className="h-full max-h-40 rounded-2xl object-contain"
              />
            ) : (
              <img
                src={exercise.mediaUrl}
                alt={exercise.name}
                className="h-full max-h-40 rounded-2xl object-contain"
              />
            )
          ) : (
            <div className={compact ? 'h-28 w-48' : 'h-36 w-56'}>
              <MovementAnimation pattern={exercise.pattern} />
            </div>
          )}
        </div>

        {/* Mapa anatômico do músculo alvo */}
        <MuscleMapBadge muscle={exercise.muscle} />
      </div>

      {/* 1 linha de Dica de Ouro — zero texto longo */}
      <div className="flex items-start gap-2.5 border-t border-slate-100 bg-white px-4 py-3">
        <span
          className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
            isRecovery
              ? 'bg-emerald-50 text-emerald-600'
              : 'bg-blue-50 text-blue-600'
          }`}
        >
          ✓
        </span>
        <p className="text-[13px] leading-snug font-medium text-slate-700">
          {cueOverride ?? exercise.goldenCue}
        </p>
      </div>
    </div>
  );
}
