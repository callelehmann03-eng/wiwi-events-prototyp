# Design: Event-Prototyp für WiWi-Studierende

## Kontext & Vision

Langfristiges Ziel: eine Plattform, die Studierenden einer WiWi-Fakultät hilft,
Anschluss zu finden — von spontanen Treffen ("Bierball im Park") über
Lerngruppen und Sportpartner (z.B. Padel) bis zu Ankündigungen der
Studentenräte. Zielgruppe sind vor allem Studierende mit wenig sozialem
Kontakt an der Uni. Die Vision umfasst zwei Mechaniken:

1. **Offene Treffen/Events**, denen man beitritt (dieser Spec)
2. **1:1-Matching** für Partnersuche (z.B. Lernpartner, Sportpartner) — bewusst
   nicht Teil dieser Spec, folgt als eigenständiges Projekt

Die spätere "richtige" App soll production-grade sein: nativ (React Native),
modular aufgebaut (Team-tauglich, klare Schnittstellen zwischen Modulen) und
mit Sicherheit/Datenschutz als durchgehendem Prinzip (u.a. echte
Uni-E-Mail-Verifizierung). Dieser Prototyp ist explizit **kein** Vorgriff auf
diese Architektur — er dient nur dazu, mit echten Nutzern (Freundeskreis) zu
testen, ob das Grundprinzip trägt, bevor in die "richtige" App investiert wird.

## Ziel dieses Prototyps

Ein Web-Prototyp, mit dem ein kleiner Freundeskreis testen kann: Studierende
legen Treffen an, andere entdecken sie im Feed und treten sofort bei. Ziel ist
echtes Nutzerfeedback in 1-2 Wochen, nicht Produktionsreife.

## Out of Scope (bewusst verschoben)

- Uni-E-Mail-Verifizierung (Prototyp nutzt normalen E-Mail/Passwort-Login)
- Matching-System (1:1-Partnersuche) — eigene Spec nach diesem Prototyp
- Native App / App-Store-Release
- Push-Benachrichtigungen
- Moderation, Melde-Funktion, Bewertungen nach Treffen
- Die spätere modulare, production-grade Zielarchitektur

## Datenmodell

Vier Kern-Tabellen in Supabase/Postgres:

**users** (größtenteils von Supabase Auth verwaltet)
- `id`, `email`, `name`, `created_at`

**events**
- `id`, `creator_id` (→ users)
- `title`, `description`
- `category` (enum: `party`, `sport`, `lerngruppe`, `ankuendigung`, `sonstiges`)
- `location_text`, `location_lat`, `location_lng` (Mapbox-Pin)
- `starts_at` (Datum/Uhrzeit)
- `max_participants` (nullable = unbegrenzt)
- `created_at`

**event_participants** (Join-Tabelle)
- `event_id` (→ events), `user_id` (→ users), `joined_at`
- Der Ersteller zählt automatisch als erster Teilnehmer

**messages** (Gruppenchat pro Treffen)
- `id`, `event_id` (→ events), `user_id` (→ users), `content`, `created_at`

Kein separates Freundschafts- oder Hobby-Tag-Datenmodell in diesem Prototyp —
das gehört zum späteren Matching-Feature.

## Kernflows

**Auth:** Registrierung/Login mit E-Mail + Passwort über Supabase Auth (kein
Verifizierungslink nötig für den Prototyp, da geschlossener Freundeskreis).

**Feed:** Liste aller kommenden Treffen (sortiert nach `starts_at`), Filter
nach Kategorie über Chips/Buttons oben. Jede Karte zeigt Icon, Titel, Zeit,
Ort, Teilnehmerzahl (z.B. "5/10").

**Event erstellen:** Formular mit Titel, Beschreibung, Kategorie-Auswahl, Ort
(Mapbox-Suche/Pin), Datum/Uhrzeit, optionalem Teilnehmerlimit. Nach dem
Absenden landet man auf der Event-Detailseite.

**Beitreten:** "Dabei!"-Button auf der Detailseite → sofortiger Eintrag in
`event_participants`, Zähler aktualisiert sich (Realtime via Supabase). Ist
`max_participants` erreicht, wird der Button deaktiviert.

**Chat:** Auf der Event-Detailseite ein einfacher Gruppenchat (nur für
Teilnehmer sichtbar/schreibbar), Nachrichten laden via Supabase Realtime, kein
Lesestatus/Threading.

## Technische Architektur

- **Frontend:** React + Vite + TypeScript, einfaches Routing (react-router),
  Tailwind für schnelles Styling
- **Backend:** Supabase (Postgres, Auth, Realtime, Row Level Security für
  Zugriffskontrolle — z.B. nur Teilnehmer dürfen im Chat schreiben)
- **Karte:** Mapbox (Geocoding-Suche + Pin-Auswahl beim Erstellen, statische
  Karte in der Detailansicht)
- **Hosting:** Vercel/Netlify für das Frontend, Supabase Cloud (Free Tier) für
  Backend

Da der Prototyp später komplett neu und professionell aufgebaut wird, lohnt
sich hier kein Investment in Wiederverwendbarkeit oder modulare Trennung —
Priorität ist Tempo und echtes Nutzerfeedback.
