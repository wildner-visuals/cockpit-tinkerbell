# Status: Cockpit (Lou's Cockpit und User-Cockpit)

Ein Code, zwei Fassungen (`config.js`: `farben: 'partner'` = Lou/Tinkerbell, `farben: 'user'` = User-Cockpit). Live: Lou = Repo `cockpit-tinkerbell`, User = Repo `cockpit-gast`. Beim Veröffentlichen alle Dateien außer `config.js` und `README.md` in beide Repos.

## Stand 19.12.2026, Runde 1: neu aufgebaut (cockpit-v15)
- Übersichtlicher: Reiter unten mit Symbolen (Heute, Apps, Einrichten) statt Chips oben; Kopf nur noch Name, Stand, Suche, Aktualisieren, Mehr (Abmelden und Gruppe wechseln wandern ins Mehr-Menü). Heute zeigt Gruß, Datum und eine große Karte „Als Nächstes“, darunter Überfällig, Heute, Demnächst (7 Tage). Warum: Oben standen zwei Erklärsätze und zwei Knöpfe, die dasselbe wie die Reiter taten.
- Idee 1, Tagesring mit Abhaken: Haken links an jedem Eintrag, der Ring zeigt „erledigt/gesamt“, Zahl am Reiter Heute. Die Haken liegen nur auf dem Gerät (8 Tage), nicht in der Datenbank. Warum: Die Apps liefern nur Einträge, keinen Erledigt-Status. Offen: Haken werden nicht mit der App abgeglichen.
- Idee 2, Zuletzt genutzt: die letzten vier geöffneten Apps oben im Dashboard (zählt lokal beim Tippen).
- Idee 3, Suche und Befehle (Lupe oder Strg/Cmd+K): Apps, Einträge und Befehle wie „Heute einrichten“ in einer Liste, Enter öffnet den ersten Treffer.
- Look: Stylesheet komplett neu (vorher 61 KB Reste aus Jarvis, jetzt 19 KB). Kacheln mit App-Farbe, grüner/gelber Punkt zeigt, wie frisch der Stand ist. Schalter statt Kästchen bei „Einrichten“.
- Funktion: Herunterziehen lädt neu, alle 5 Minuten leises Nachladen, letzter Stand erscheint sofort beim Öffnen (auch ohne Netz). Neu laden springt nicht mehr auf Heute.
- Geprüft am Mac mit erfundenen Daten (Mock der Datenbank): beide Fassungen, Abhaken, Dashboard, Einrichten, Suche. Nicht geprüft: iPhone, echte Anmeldung, echte Daten, Herunterziehen per Touch.
