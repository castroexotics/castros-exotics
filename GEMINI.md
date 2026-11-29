# Castro's Exotics V2 — Regole Permanenti di Flusso Git & Progetto

Queste regole valgono **sempre** per ogni richiesta di modifica su questo progetto (`castros-exotics-rebrand-v2` · repository `https://github.com/castroexotics/castros-exotics.git`, branch `main`).

## 1. Sincronizzazione obbligatoria PRIMA di modificare qualsiasi file
- Prima di iniziare qualsiasi modifica ai file del progetto, esegui **sempre** `git pull origin main` per sincronizzare eventuali modifiche salvate dal sito live tramite **Castro's Owner Studio** (es. `src/data/siteContent.json` e foto in `public/assets/uploads/`).
- **Fallback su Windows (Smart App Control)**: se `git pull origin main` fallisce perché Windows blocca `libcurl-4.dll` di `MinGit`, esegui immediatamente l'equivalente script incluso nel repository:
  ```powershell
  node scripts/git-sync.mjs pull
  ```

## 2. Commit & Push automatici SUBITO DOPO aver completato e verificato la modifica
- Appena completata e verificata ogni modifica richiesta dall'utente (es. `npm run build` con 0 errori), esegui **sempre automaticamente** senza aspettare conferma:
  1. `git add .` (verificando che `.gitignore` continui a escludere `.env`, sessioni, backup e `dist/`)
  2. `git commit -m "<messaggio breve e chiaro>"`
  3. `git push origin main`
- **Fallback su Windows (Smart App Control)**: se `git push origin main` fallisce per `libcurl-4.dll`, esegui immediatamente:
  ```powershell
  node scripts/git-sync.mjs push
  ```

## 3. Confini di sicurezza del progetto
- Modifica **solo** la cartella `castros-exotics-rebrand-v2` (non toccare mai la cartella V1 `castros-exotics-rebrand`).
- Non committare mai token, API key, file `.env` o credenziali nel codice sorgente.
- Rispondi all'utente in italiano in modo conciso indicando sempre l'esito del pull/build/commit/push (incluso l'hash breve del commit pushato su `main`).
