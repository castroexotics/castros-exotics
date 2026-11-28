# Castro's Exotics — Rebrand E-Commerce

Nuovo concept E-Commerce per **Castro's Exotics** (artropodi, rettili esotici, isopodi e substrati bioattivi professionali), sviluppato in **React + TypeScript + Vite**.

---

## Come aprirlo subito in Antigravity

1. **Estrai** l'archivio ZIP in una cartella sul tuo computer (es. `castros-exotics-rebrand`).
2. Apri **Antigravity** e seleziona **Open Folder / Apri cartella** puntando alla cartella estratta.
3. Puoi chiedere direttamente ad Antigravity:
   > *"Installa le dipendenze e avvia il sito in locale nel browser"*
   
   Oppure eseguire dal terminale integrato:
   ```bash
   npm install
   npm run dev
   ```
4. Apri il browser su **`http://localhost:5173`** (o la porta indicata da Vite).

---

## Come pubblicarlo online e ottenere un link condivisibile (gratis, in 10 secondi)

1. Genera la build (se non usi direttamente lo ZIP `castros-exotics-deploy-online.zip`):
   ```bash
   npm run build
   ```
2. Vai su **https://app.netlify.com/drop** (oppure Cloudflare Pages / Vercel).
3. Trascina la cartella `dist/` (o decomprimi `castros-exotics-deploy-online.zip` e trascinala) nell'area di upload: otterrai subito un link pubblico `https://...netlify.app` da inviare via email o WhatsApp.

---

## Struttura del Progetto

- `public/assets/` — Logo ufficiale (`logo.png`), visual hero/banner e foto reali del catalogo.
- `src/data/catalog.ts` — Tutti i 24 prodotti, varianti, parametri di allevamento, fiere 2026, recensioni e contatti.
- `src/styles/theme.css` — Palette colori Castro's Exotics (`#000000`, `#9C0000`, `#D90404`, `#E85D1A`, `#F5A300`) e tipografia (`Oswald` + `Inter` + `Cormorant Garamond` + `JetBrains Mono`).
- `src/components/` — Componenti modulari (Navbar, Hero, CategoryBento, CatalogSection, ProductModal, SubstratesBanner, ShippingLagSection, BreedersAndFairs, CartDrawer, SearchModal, Footer).
