# Sync-Inventur der Apps (Stand 18.12.2026, nur Lesen)

| App | cloud.js | lokale Speicherung | Export/Import | grp_ |
|---|---|---|---|---|
| Anouk-App | ja: app_state (app=anouk) | localStorage anouk-v1 (+ .sync, .vor-sync) | JSON | nein |
| Lougenuss-Cockpit | ja: app_state (app=lougenuss) | localStorage lougenuss-cockpit-v1 | JSON, CSV | nein |
| Haus-Cockpit | ja: app_state (app=haus-cockpit) | localStorage haus-cockpit-v1 | JSON | nein |
| Unterstuetzungs-App | ja: app_state (app=unterstuetzung) | localStorage unterstuetzung-v1 | JSON | nein |
| Finanzrechner | ja: app_state (app=finanzrechner) | localStorage finanzrechner.v1, IndexedDB | JSON, CSV | nein |
| Kochbuch-App | ja: RPCs kb_* | kochbuch-v1, kochbuch.gruppen, kochbuch.aktiv, kochbuch.name | JSON | eigenes Gruppenmodell (Gruppencode) |
| Beziehungs-App | nein | fuer-dich:v1 | JSON | nein |
| Bucket-Shot | nein | bucketshot.v1, IndexedDB | JSON | nein |
| Bug-Out-Bag | nein | bugoutbag.v3, bugoutbag.alarm | JSON | nein |
| Foto-Challenge | nein | Datenschlüssel unklar | JSON | nein |
| Habit-Tracker | nein | habit.v1 | JSON | nein |
| Lager | nein | lager.v1 | JSON, CSV | nein |
| Rauchfrei | nein | rauchfrei.v1 | JSON | nein |
| Tagebuch | nein | tagebuch.v1, IndexedDB tagebuch-fotos | JSON | nein |
| To-Do-App | nein | ziele.v1, ziele.partner.v1 | JSON | nein |
| Vergissmeinnicht | nein | vergissmeinnicht.v1 | JSON | nein |
| Level-IRL | nein | levelirl.v1 | JSON | nein |
| Agenten-Fabrik | nein | nur Bestwert | nein | nein |
| Lougenuss | nein | keine | nein | nein |
| Wildner-Visuals | nein | keine | nein | nein |

Nicht ausgewertet: Lager Aushang, Weihnachtsmarkt-Lieder, Wildner-Visuals-werkzeug (keine index.html/js).

## Zusammenfassung
- cloud.js in 6 Apps: Anouk, Lougenuss-Cockpit, Haus-Cockpit, Unterstuetzungs-App, Finanzrechner (app_state) und Kochbuch-App (kb_*-RPCs).
- grp_ kommt in keiner App vor. Kochbuch ist das Vorbild für die Gruppen-Synchronisation.
- 14 Apps haben nur lokale Speicherung ohne Cloud.
- Schlüssel umfrage.* und *.news sind überall gleich und gehören nicht zu den Nutzdaten.
- Für die Sicherung zählen: app_state (Cloud), localStorage-Schlüssel mit .v1 bzw. -v1, und die IndexedDB-Datenbanken (Bucket-Shot, Tagebuch, Finanzrechner).
