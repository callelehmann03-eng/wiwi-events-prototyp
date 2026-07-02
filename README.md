# WiWi Events – Prototyp

Web-Prototyp einer Event-/Treffen-Plattform für Studierende. Details siehe
[Design-Spec](docs/superpowers/specs/2026-07-01-events-prototyp-design.md).

## Setup (lokal, gegen Supabase Cloud)

1. `npm install`
2. Supabase-Projekt anlegen auf https://supabase.com/dashboard
3. `.env` aus `.env.example` erstellen und füllen:
   - `VITE_SUPABASE_URL` und `VITE_SUPABASE_ANON_KEY`: Supabase-Dashboard →
     Project Settings → API
   - `VITE_MAPBOX_TOKEN`: https://account.mapbox.com/access-tokens/ (Default
     Public Token reicht)
4. Migration auf das Cloud-Projekt anwenden:
   ```
   npx supabase link --project-ref <project-ref>
   npx supabase db push
   ```
5. `npm run dev` und im Browser öffnen

## Tests

`npm test`

## Deployment (Vercel)

1. Repo auf GitHub pushen
2. Auf https://vercel.com „New Project" → Repo auswählen
3. Environment Variables im Vercel-Projekt setzen (dieselben drei wie in `.env`)
4. Deploy — Vercel erkennt Vite automatisch (Build Command `npm run build`,
   Output-Verzeichnis `dist`)

## Lokale Supabase-Instanz (optional, nur für Migrationsentwicklung)

Erfordert Docker Desktop. `npx supabase start`, danach `npx supabase db reset`,
um Migrationen lokal statt gegen die Cloud zu testen.

## Status

Die komplette Frontend-Logik (Auth, Event-Feed, Erstellen, Beitreten, Chat)
ist implementiert und getestet (42 automatisierte Tests, `npm test` grün;
`npm run build` grün). Die Datenbank-Migration wurde gegen eine echte
Postgres-Instanz verifiziert (Trigger, Views, RLS-Policies bestätigt
funktionsfähig — siehe Commit-Historie).

Noch offen, weil ein echter Account nötig ist (siehe oben):
- Supabase-Cloud-Projekt anlegen und Migration darauf anwenden
- Mapbox-Token besorgen
- `.env` befüllen und `npm run dev` gegen die echte Cloud-Instanz testen
