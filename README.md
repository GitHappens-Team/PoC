# Sonar PoC

## Quick start

Installare Docker e assicurarsi di avere il comando `docker` nel proprio PATH.

```bash
git clone <this repo> PoC && cd PoC
pnpm install
pnpm supabase:start
pnpm dev
```

## Primo avvio

Requisiti: Node 22+ (vedi `.nvmrc`), pnpm 10 (`corepack enable`) e Docker in esecuzione.

1. `pnpm install`
2. Creare un client OAuth su [Google Cloud Console](https://console.cloud.google.com/auth/) (tipo _Web application_)
   con redirect URI `http://127.0.0.1:54321/auth/v1/callback`.
3. Copiare `supabase/.env.example` in `supabase/.env` e inserire client ID e secret di Google.
4. `pnpm supabase:start` (il primo avvio scarica le immagini Docker e richiede qualche minuto).
5. Copiare `apps/web/.env.example` in `apps/web/.env.local`; i valori locali si leggono con
   `pnpm exec supabase status`.
6. Compilare in `apps/web/.env.local` le variabili Shopify e di cifratura (vedi
   [Collegamento Shopify](#collegamento-shopify)). Per la chiave di cifratura:
   `pnpm --filter @repo/crypto generate-key`, poi `ENCRYPTION_KEYS=k1:<chiave>` e
   `ENCRYPTION_ACTIVE_KEY_ID=k1`.
7. `pnpm db:migrate`
8. `pnpm dev` e aprire **http://localhost:3000**, lo stesso host di `SHOPIFY_APP_URL`
   (i cookie non passano da `localhost` a `127.0.0.1`).
9. Accedere con Google, poi `pnpm db:seed`: crea l'organizzazione _Test Organization_ e
   rende Admin tutti gli utenti già registrati. Senza un'organizzazione non si può
   collegare uno store. Rilanciarlo dopo che si registra un nuovo utente.

### Se il login Google fallisce

- `Errore 401: invalid_client` / _The OAuth client was not found_: Supabase locale ha
  inviato a Google un client ID inesistente. Controllare che `supabase/.env` (non la
  dashboard di Supabase né `apps/web/.env.local`) contenga i valori veri, senza `...`,
  virgolette o spazi, poi riavviare con `pnpm supabase:stop` e `pnpm supabase:start`:
  le modifiche a `supabase/.env` valgono solo dopo il riavvio.
- `redirect_uri_mismatch`: aggiungere `http://127.0.0.1:54321/auth/v1/callback` ai
  redirect URI del client OAuth su Google Cloud Console.

## Struttura

| Percorso                | Contenuto                                                                                       |
| ----------------------- | ----------------------------------------------------------------------------------------------- |
| `apps/web`              | App Next.js: landing, login (`(auth)`), pannello (`/panel`), callback OAuth                     |
| `packages/auth`         | Factory dei client Supabase (`@supabase/ssr`), senza dipendenze da Next.js                      |
| `packages/db`           | Schema Drizzle, migrazioni SQL, client, helper `withRls` e seed di sviluppo                     |
| `packages/user`         | Utente Sonar (`decorateUser`) a partire dalla sessione Supabase                                 |
| `packages/organization` | Organizzazioni, ruoli e `requireOrgMembership`                                                  |
| `packages/store`        | Store collegati: elenco per utente, salvataggio e lettura dei token (cifrati)                   |
| `packages/shopify`      | Client GraphQL Shopify per store, flusso OAuth di installazione e refresh dei token             |
| `packages/crypto`       | Cifratura dei dati a riposo (XChaCha20-Poly1305) con keyring a rotazione                        |
| `packages/brand`        | `brand.json`: nome, testi e colori                                                              |
| `supabase`              | Configurazione dello stack Supabase locale (`config.toml`)                                      |
| `scripts`               | Script di rebranding del template: non eseguirli finché il brand non è deciso                   |

## Comandi

| Comando                                 | Cosa fa                                                       |
| --------------------------------------- | ------------------------------------------------------------- |
| `pnpm dev`                              | Avvia l'app su http://localhost:3000                          |
| `pnpm build` · `lint` · `typecheck`     | Task Turbo su tutto il workspace                              |
| `pnpm test`                             | Test Vitest (`@repo/crypto`, `@repo/shopify`); gira anche in CI |
| `pnpm supabase:start` · `supabase:stop` | Avvia/ferma lo stack Supabase locale (Studio su :54323)       |
| `pnpm supabase:reset`                   | Ricrea il database locale da zero (cancella anche gli utenti) |
| `pnpm db:generate`                      | Genera una migrazione dopo aver modificato lo schema          |
| `pnpm db:migrate`                       | Applica le migrazioni a `DATABASE_URL`                        |
| `pnpm db:seed`                          | Crea l'organizzazione di test con tutti gli utenti come Admin |

## Autenticazione e accesso ai dati

- Login solo con Google tramite Supabase Auth (flusso PKCE): la server action di
  `sign-in` reindirizza a Google, `/auth/callback` scambia il codice con la sessione.
- `src/proxy.ts` rinnova i cookie di sessione a ogni richiesta e protegge `/panel`;
  le pagine verificano l'utente con `getSession()` / `requireSession()`.
- Gli utenti stanno in `auth.users` di Supabase. Le query fatte per conto di un utente
  passano da `withRls(db, claims, fn)`, che esegue la transazione con ruolo `authenticated`
  così le policy RLS vengono applicate; `createDb()` è la connessione privilegiata
  (migrazioni, scansioni).
- I dati sono divisi per organizzazione: un utente vede gli store delle organizzazioni di
  cui è membro (ruolo per organizzazione, il più alto vince se uno store è condiviso).
  Le policy RLS sono nelle migrazioni `0003`–`0007` di `packages/db/migrations`.
- I secret non vanno mai nel repository: `supabase/.env` e `apps/web/.env.local` sono ignorati da git.

## Collegamento Shopify

1. Creare un'app su Shopify (Dev Dashboard / Partners) e copiarne client ID e secret in
   `SHOPIFY_CLIENT_ID` e `SHOPIFY_CLIENT_SECRET`.
2. `SHOPIFY_APP_URL` è l'URL da cui si apre l'app; la redirect URL da registrare
   nell'app Shopify è `$SHOPIFY_APP_URL/auth-store/callback`. Deve avere lo stesso host
   usato nel browser, altrimenti al ritorno da Shopify si perdono i cookie di sessione e
   di stato.
3. `SHOPIFY_APP_SCOPES`: gli scope richiesti, separati da virgola (vedi `.env.example`).

Flusso: `/panel` porta al primo store dell'utente, o a `/panel/store/new` se non ne ha.
Il form sceglie organizzazione e dominio (`negozio.myshopify.com`), `/panel/store/new/begin`
reindirizza all'autorizzazione Shopify e `/auth-store/callback` verifica la risposta,
ottiene un token offline a scadenza (1 h) con refresh token e lo salva cifrato con la
chiave attiva di `ENCRYPTION_KEYS`. Le query a Shopify (`getShopifyClient` in
`apps/web/src/lib/shopify.ts`) usano il token salvato e lo rinnovano quando sta per scadere.
Se il collegamento fallisce, il form mostra il motivo.

Rotazione delle chiavi: aggiungere la nuova chiave in testa a `ENCRYPTION_KEYS`
(`k2:<nuova>,k1:<vecchia>`) e impostare `ENCRYPTION_ACTIVE_KEY_ID=k2`. I valori già
cifrati con `k1` restano leggibili finché `k1` resta nel keyring.
