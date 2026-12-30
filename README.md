# Pulso — App de Treino de Massa "Done For You" (PWA)

MVP funcional construído em **React + TypeScript + Vite + Tailwind CSS + IndexedDB (Dexie) + PWA Offline-First**.

Consulte a especificação completa de produto e arquitetura em [SPEC.md](./SPEC.md).

## Como rodar localmente

```bash
npm install
npm run dev
```

## Testes e Build de Produção

```bash
npm test
npm run build
npm run preview
```

## Personalização rápida

- **Renomear o app:** edite `APP_CONFIG.name` em `src/config/app.ts` e o manifesto em `vite.config.ts`.
- **Usar vídeos/GIFs próprios nos exercícios:** basta preencher o campo opcional `mediaUrl` em `src/data/exercises.ts` — o componente `src/components/ExerciseVisual.tsx` já suporta `.mp4`, `.webm` e imagens/GIFs automaticamente.
- **Evoluir para sincronização em nuvem (v2):** implemente um adaptador com a mesma interface de `src/storage/repository.ts` (ex: Supabase).
