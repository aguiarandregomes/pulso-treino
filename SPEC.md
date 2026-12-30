# Pulso — Especificação de Produto (PRD) & Arquitetura do MVP

> **Nome provisório:** `Pulso` (centralizado em `src/config/app.ts` para fácil renomeação)
> **Objetivo:** Aplicativo de acompanhamento de treino de musculação para **ganho de massa (hipertrofia)** que seja o mais *"done for you"* possível — resultado rápido, ultra-intuitivo, baixíssima fricção e sem exigir que o cliente estude ou leia textos técnicos.

---

## 1. Pilares do Produto

1. **Zero estudo, zero siglas:** O cliente nunca vê "ABCDE", "RIR", "RPE", "1RM" ou "periodização ondulatória". Tudo é traduzido em ações diretas e linguagem humana.
2. **Pronto em 30 segundos:** Sem login obrigatório no primeiro acesso. Um quiz rápido de 5 telas gera o programa completo e já libera o treino de hoje.
3. **Resultado rápido guiado por dados (Dupla Progressão Invisível):** O app decide automaticamente peso e repetições para garantir sobrecarga progressiva constante — o principal motor de hipertrofia.
4. **Modo GPS na academia:** Um exercício por vez, valores já pré-preenchidos, botão gigante **"Concluir Série"**, timer automático e solução de 1 toque para **"Aparelho ocupado"**.
5. **Execução visual instantânea:** Loop visual animado mudo (3–5s) rodando na tela + mapa do músculo alvo + 1 linha de "dica de ouro". Arquitetura pronta para plugar vídeos próprios (`mediaUrl`) sem mudar a interface.
6. **Foco 95% treino + Pílula de Resultado:** Sem contar calorias. Apenas meta diária simples de proteína (em gramas e porções práticas) e check-in semanal de peso com tendência.
7. **Visual Light Mode Clean & Amigável:** Inspirado em Apple Health e Hevy — legibilidade impecável sob luz forte de academia, nada intimidante para iniciantes.
8. **Offline-First & Local-First (PWA):** Funciona 100% sem internet dentro da academia (IndexedDB + Service Worker) e instalável direto na tela inicial sem loja.

---

## 2. Fluxos Principais do Usuário

### 2.1 Onboarding de 30 Segundos (5 passos)
Sem criar conta antes de ver o resultado:
1. **Frequência semanal:** Quantos dias por semana pretende treinar? (`2`, `3`, `4`, `5` ou `6` dias).
2. **Tempo por treino:** Quanto tempo tem na academia? (`30 min`, `45 min`, `60 min`, `75 min`).
3. **Perfil & Foco:** Sexo biológico/estrutura (usado para estimativa inicial de cargas e distribuição de volume) + objetivo de foco visual (`Equilibrado`, `Braços e Peito`, `Costas e Ombros`, `Pernas e Glúteos`).
4. **Experiência e Peso atual:** Nível (`Iniciante — nunca treinei ou voltei agora`, `Intermediário — já treino há alguns meses`) + peso corporal atual em kg (para meta de proteína e acompanhamento de ganho de massa).
5. **Cuidado com articulações (opcional, múltipla escolha):** `Nenhum desconforto`, `Ombros`, `Joelhos`, `Lombar`.
   - O gerador substitui automaticamente exercícios de alto estresse articular por alternativas seguras (ex: Supino Máquina no lugar de Supino Barra para sensibilidade no ombro; Leg Press/Cadeira Extensora controlada para joelho; Remada Apoiada no peito para lombar).

Ao concluir, o app exibe um resumo limpo do plano criado (em linguagem simples) com CTA imediato: **"Começar Meu 1º Treino"** ou **"Ir para o Início"**.

---

### 2.2 Home — Clareza em 3 Segundos
A tela inicial é limpa e direta ao ponto:
- **Card Principal ("Próximo Treino"):** Mostra qual treino está na fila (ex: *Treino A · Peito, Ombro e Tríceps*), duração estimada, quantidade de exercícios, badge de semana do ciclo (ex: *Semana 2 de 8*) e botão gigante **"Começar Treino"**.
- **Progresso Semanal:** Contador visual simples (*"2 de 3 treinos esta semana"*) + badge de evolução clara (*"+8% mais forte"* ou *"3 recordes batidos"*).
- **Pílula de Resultado (Opcional e 1 toque):**
  - **Proteína de Hoje:** Meta automática (~1,8g/kg, ex: `140g ≈ 5 porções`), barra de progresso e botão `+1 porção (28g)` com desfazer rápido.
  - **Peso Corporal (1x/semana):** Último peso registrado, mini gráfico de tendência de ganho de massa e botão rápido **"Registrar peso"**.

---

### 2.3 Modo GPS — Treino Ativo na Academia
Experiência pensada para uso com **uma mão só**:
- **Cabeçalho compacto:** Barra de progresso do treino (`Exercício 2 de 6`), tempo decorrido e botão discreto para ver a lista do treino ou finalizar.
- **Área Visual de Execução (zero leitura):**
  - Loop animado leve (3–5s) demonstrando o padrão de movimento (com suporte nativo a MP4/WebM/GIF próprio via campo `mediaUrl` quando houver acervo gravado).
  - Mini mapa anatômico destacando o músculo principal trabalhado.
  - **1 linha de Dica de Ouro** (ex: *"Desça controlando em 2s e empurre firme sem travar os cotovelos."*).
  - Indicador discreto de **Calibração** na 1ª vez que o usuário faz aquele exercício.
- **Card da Série Atual:**
  - Mostra `Série 1 de 3` + meta pré-preenchida (ex: `40 kg × 10 reps`).
  - Botões grandes `-` / `+` para ajuste rápido de peso (incremento inteligente: `2,5 kg` ou `5 kg` conforme o equipamento) e repetições (`±1`).
  - Botão gigante **"Concluir Série"** (cor primária de alto contraste).
- **Timer de Descanso Automático:**
  - Dispara imediatamente ao concluir a série (ex: `90s` compostos, `60s` isolados).
  - Controles grandes: `-15s`, `+30s`, `Pular descanso`.
  - Aviso sonoro suave (Web Audio API, silenciável) + vibração (`navigator.vibrate`) ao terminar.
- **Botão 1-Toque "Aparelho Ocupado":**
  - Abre um bottom sheet instantâneo com duas ações:
    1. **Trocar exercício agora:** Lista 2–3 substitutos biomecanicamente equivalentes do mesmo grupo muscular (respeitando limitações articulares), já convertendo a carga sugerida.
    2. **Fazer depois:** Joga o exercício atual para o final da fila deste treino e avança imediatamente para o próximo.
- **Feedback de 1 Toque ao terminar o exercício:**
  - Antes de avançar para o próximo exercício, uma pergunta rápida com 3 botões grandes:
    - 🟢 **Sobrou** *(faria mais 3+ reps)*
    - 🔵 **No limite** *(últimas reps bem difíceis — ponto ideal)*
    - 🟠 **Pesado demais** *(não completei bem ou perdi a forma)*
  - Essa resposta alimenta diretamente o motor de progressão para o próximo treino.

---

### 2.4 Resumo Pós-Treino (Reforço de Resultado)
Ao concluir o último exercício:
- Celebração limpa e motivadora (sem exagero infantil).
- **Métricas compreensíveis:** Duração total, Séries concluídas, Volume total levantado (kg) e **Recordes Pessoais (PRs)** batidos hoje.
- Prévia motivacional do que já evoluiu para o próximo treino (ex: *"Na próxima vez, seu Supino Máquina sobe para 45 kg!"*).

---

## 3. Motores Inteligentes (Regras Determinísticas)

### 3.1 Fila Inteligente + Ciclos de 8 Semanas
- **Sem calendário rígido:** O programa é uma lista circular de sessões (ex: A → B → C → A...). Se o usuário falta na quarta-feira e vai na quinta, o Treino B continua esperando exatamente onde parou.
- **Divisão automática por frequência:**
  - **2 dias/sem:** Full Body A / Full Body B (Corpo Todo)
  - **3 dias/sem:** Full Body A / B / C (ou Empurrar / Puxar / Pernas para intermediários)
  - **4 dias/sem:** Superiores A / Inferiores A / Superiores B / Inferiores B
  - **5 dias/sem:** Superiores A / Inferiores A / Empurrar / Puxar / Pernas
  - **6 dias/sem:** Empurrar A / Puxar A / Pernas A / Empurrar B / Puxar B / Pernas B
- **Duração do treino** controla automaticamente o número de exercícios (4 a 7) e séries (2 a 4 por exercício) para caber no tempo escolhido (30 a 75 min).
- **Ciclo de 8 semanas + Deload automático:**
  - Semanas 1–7: Acumulação progressiva.
  - Semana 8 (ou antecipada automaticamente se o usuário marcar `"Pesado demais"` em ≥ 40% dos exercícios em duas sessões seguidas após a semana 4): **Semana de Recuperação Inteligente (Deload)** — reduz 1 série por exercício e 15% da carga para consolidar ganhos e renovar a força, iniciando depois o próximo ciclo.

### 3.2 Motor de Dupla Progressão Invisível
Cada exercício tem uma faixa alvo (`minReps`–`maxReps`, ex: `8–12`) e incremento de carga (`weightStep`, ex: `2.5` kg para halteres/isolados, `5` kg para máquinas/compostos pesados).

| Situação no exercício concluído | Próxima prescrição automática |
| :--- | :--- |
| **1ª vez (Calibração)** | Usa a carga que o usuário realmente utilizou + aplica regra de sensação abaixo |
| **Todas séries ≥ `maxReps` + ("Sobrou" ou "No limite")** | **Sobe carga** (`+weightStep`) e reseta meta de reps para `minReps` |
| **Sensação = "Sobrou"** (abaixo de `maxReps`) | **Sobe carga** (`+weightStep`) se já passou da metade da faixa, ou **+2 reps** |
| **Sensação = "No limite"** (dentro da faixa) | Mantém carga e pede **+1 rep** na próxima sessão |
| **Sensação = "Pesado demais"** ou média abaixo de `minReps` | Mantém carga (se completou ≥ `minReps - 1`) ou **reduz 1 degrau** (`-weightStep`, mín. 5%) para recuperar técnica |

---

## 4. Arquitetura Técnica (Local-First PWA)

### 4.1 Stack
- **Frontend:** React 19 + TypeScript + Vite
- **Estilo:** Tailwind CSS v4 (design system Light Mode com tokens CSS limpos e foco mobile-first `max-w-md mx-auto`)
- **Ícones:** `lucide-react`
- **Persistência Offline:** IndexedDB via `dexie` (com abstração em `src/storage/` pronta para adicionar adaptador de sync Supabase na v2)
- **PWA:** `vite-plugin-pwa` (Service Worker com precache de assets, `manifest.webmanifest`, ícones instaláveis)
- **Testes:** `vitest` para cobertura unitária do motor de geração de treinos, substituições articulares e dupla progressão

### 4.2 Estrutura de Pastas
```text
src/
├── config/
│   └── app.ts                  # Nome do app (Pulso), constantes e temas
├── types/
│   └── workout.ts              # Modelos de domínio (Perfil, Exercício, Plano, Sessão, Peso, Proteína)
├── data/
│   └── exercises.ts            # Catálogo curado de exercícios de academia (máquinas/halteres/cabos/barras), dicas de 1 linha, substitutos e tags articulares
├── engine/
│   ├── programGenerator.ts     # Gera plano "done for you" a partir do quiz de 30s + proteção articular
│   ├── progressionEngine.ts    # Dupla progressão invisível, cálculo de PRs, força estimada e deload automático
│   └── __tests__/              # Testes unitários dos motores
├── storage/
│   ├── db.ts                   # Schema Dexie (IndexedDB) + export/import JSON
│   └── repository.ts           # Interface de repositório desacoplada (pronta para sync v2)
├── hooks/
│   ├── useAppState.ts          # Estado reativo sincronizado com IndexedDB
│   └── useRestTimer.ts         # Timer de descanso preciso (baseado em timestamp) + Web Audio + vibração
├── components/
│   ├── ExerciseVisual.tsx      # Loop SVG animado por padrão de movimento + mapa anatômico do músculo + slot para vídeo/GIF próprio
│   ├── BottomNav.tsx           # Navegação limpa (Início, Plano, Progresso, Ajustes)
│   └── SwapExerciseSheet.tsx   # Bottom sheet "Aparelho ocupado" (Trocar / Fazer depois)
├── pages/
│   ├── OnboardingPage.tsx      # Quiz de 30s em 5 passos
│   ├── HomePage.tsx            # Resumo simples, Próximo Treino e Pílula de Resultado (Proteína + Peso)
│   ├── ActiveWorkoutPage.tsx   # Modo GPS (1 exercício por vez, timer automático, feedback 1 toque)
│   ├── WorkoutSummaryPage.tsx  # Pós-treino com PRs e próximas cargas
│   ├── PlanPage.tsx            # Visão simples da fila de treinos e ciclo de 8 semanas
│   ├── ProgressPage.tsx        # Evolução de força, histórico recente e curva de peso corporal
│   └── SettingsPage.tsx        # Ajustes rápidos, refazer quiz, backup/restaurar JSON
└── App.tsx
```

---

## 5. Escopo v1 (MVP) vs v2 (Evolução Futura)

| v1 (Construindo agora) | v2 (Próximo estágio) |
| :--- | :--- |
| Quiz 30s + geração automática de plano | Sincronização em nuvem opcional (Supabase + Google/Magic Link) |
| Motor de dupla progressão + calibração + deload 8 semanas | Substituição das animações SVG por biblioteca de vídeos curtos MP4/WebM próprios |
| Modo GPS completo + timer + swap "Aparelho ocupado" | Notificações push nativas de lembrete de treino |
| Pílula de Resultado (proteína diária + check-in semanal de peso) | Suporte a modo casa/halteres e objetivo de definição (cutting) |
| 100% offline-first (PWA + IndexedDB + backup JSON) | Assinatura / Paywall suave |
