import { useRef, useState } from 'react';
import {
  Download,
  RefreshCcw,
  ShieldCheck,
  Trash2,
  Upload,
  Vibrate,
  Volume2,
} from 'lucide-react';
import { APP_CONFIG } from '../config/app';
import type { FullBackupPayload, UserProfile } from '../types/workout';

interface SettingsPageProps {
  profile: UserProfile;
  onUpdateSettings: (partial: Partial<UserProfile>, regeneratePlan?: boolean) => void;
  onRedoQuiz: () => void;
  onExportBackup: () => Promise<FullBackupPayload>;
  onImportBackup: (payload: FullBackupPayload) => Promise<void>;
  onResetAll: () => Promise<void>;
}

export function SettingsPage({
  profile,
  onUpdateSettings,
  onRedoQuiz,
  onExportBackup,
  onImportBackup,
  onResetAll,
}: SettingsPageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = async () => {
    const payload = await onExportBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pulso-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Backup baixado com sucesso!');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as FullBackupPayload;
      await onImportBackup(parsed);
      setStatusMessage('Backup restaurado com sucesso!');
    } catch {
      setStatusMessage('Não foi possível ler este arquivo de backup.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-md px-5 pt-6 pb-nav-safe">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Ajustes
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          {APP_CONFIG.name} · 100% salvo no seu dispositivo (offline-first)
        </p>
      </header>

      {statusMessage && (
        <div className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200">
          {statusMessage}
        </div>
      )}

      {/* Preferências do Timer */}
      <section className="mt-5 rounded-3xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80">
        <h2 className="mb-3 text-xs font-bold tracking-wide text-slate-400 uppercase">
          Durante o treino
        </h2>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Volume2 className="h-5 w-5 text-blue-600" />
              <div>
                <div className="text-sm font-bold text-slate-900">
                  Som ao fim do descanso
                </div>
                <div className="text-xs text-slate-500">
                  Aviso suave quando o timer zerar
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={profile.soundEnabled}
              onClick={() =>
                onUpdateSettings({ soundEnabled: !profile.soundEnabled })
              }
              className={`relative h-7 w-12 rounded-full transition-colors ${
                profile.soundEnabled ? 'bg-blue-600' : 'bg-slate-200'
              }`}
            >
              <span
                className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  profile.soundEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <div className="flex items-center gap-3">
              <Vibrate className="h-5 w-5 text-blue-600" />
              <div>
                <div className="text-sm font-bold text-slate-900">
                  Vibração do descanso
                </div>
                <div className="text-xs text-slate-500">
                  Vibra ao terminar o tempo de pausa
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={profile.vibrationEnabled}
              onClick={() =>
                onUpdateSettings({
                  vibrationEnabled: !profile.vibrationEnabled,
                })
              }
              className={`relative h-7 w-12 rounded-full transition-colors ${
                profile.vibrationEnabled ? 'bg-blue-600' : 'bg-slate-200'
              }`}
            >
              <span
                className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  profile.vibrationEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Reconfigurar Plano */}
      <section className="mt-4 rounded-3xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80">
        <h2 className="mb-3 text-xs font-bold tracking-wide text-slate-400 uppercase">
          Seu programa atual
        </h2>
        <div className="mb-3 text-xs text-slate-600">
          {profile.presetId === 'masculino_hipertrofia_6d' ? (
            <span className="mb-1 block font-bold text-blue-700">
              Ficha Pronta · Hipertrofia Masculina (6 Dias)
            </span>
          ) : (
            <span className="mb-1 block font-bold text-slate-800">
              Plano automático personalizado
            </span>
          )}
          <strong>{profile.daysPerWeek}×/semana</strong> · ~{profile.durationMinutes}{' '}
          min · Proteína: <strong>{profile.proteinGoalGrams}g/dia</strong>
        </div>
        <button
          type="button"
          onClick={onRedoQuiz}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-slate-100 text-sm font-bold text-slate-800 transition hover:bg-slate-200"
        >
          <RefreshCcw className="h-4 w-4" />
          Refazer quiz de 30s e atualizar plano
        </button>
      </section>

      {/* Backup Offline Local-First */}
      <section className="mt-4 rounded-3xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80">
        <div className="mb-2 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <h2 className="text-xs font-bold tracking-wide text-slate-400 uppercase">
            Seus dados (Offline-First)
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-slate-500">
          Seus treinos e cargas ficam salvos direto no seu celular sem precisar criar conta. Você pode baixar um backup a qualquer momento.
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="flex h-11 items-center justify-center gap-1.5 rounded-2xl bg-blue-50 text-xs font-bold text-blue-700 ring-1 ring-blue-200/80"
          >
            <Download className="h-4 w-4" />
            Exportar backup
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-11 items-center justify-center gap-1.5 rounded-2xl bg-slate-100 text-xs font-bold text-slate-700"
          >
            <Upload className="h-4 w-4" />
            Restaurar
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />
        </div>

        <div className="mt-4 border-t border-slate-100 pt-3">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-1.5 text-xs font-bold text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Apagar todos os dados deste celular
            </button>
          ) : (
            <div className="flex items-center justify-between rounded-2xl bg-rose-50 p-3">
              <span className="text-xs font-bold text-rose-800">
                Tem certeza? Isso limpa todo o histórico.
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-xs font-semibold text-slate-600"
                >
                  Não
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    void onResetAll();
                  }}
                  className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
                >
                  Apagar
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
