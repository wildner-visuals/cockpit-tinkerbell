## 22.12.2026 abends: Lebender Hintergrund
- Neu: `szene.js` (gemeinsamer Baustein aus `_gemeinsam`), Motiv: Feenstaub (Tinkerbell), im User-Cockpit Sternketten. Warum: Julius wollte alle Apps und Websites schöner, mit Animation im Hintergrund; jede soll ein eigenes, passendes Motiv haben.
- 30 Bilder pro Sekunde, Pause beim Scrollen und im Hintergrund, Standbild bei „Bewegung reduzieren“. Warum: Akku und Lesbarkeit.
- Geprüft am Mac (headless, hell und dunkel, erfundene Daten). Nicht geprüft: iPhone, Akkuverbrauch, angemeldete Ansicht mit echten Daten.

# Status: Cockpit (Lou's Cockpit und User-Cockpit)

Ein Code, zwei Fassungen (`config.js`: `farben: 'partner'` = Lou/Tinkerbell, `farben: 'user'` = User-Cockpit). Live: Lou = Repo `cockpit-tinkerbell`, User = Repo `cockpit-gast`. Beim Veröffentlichen alle Dateien außer `config.js` und `README.md` in beide Repos.

## Stand 22.12.2026: Fehlerrunde (cockpit-v24, beide Fassungen)
- Start ohne Netz zeigt den letzten Stand. Vorher sprang die App auf „Gruppe beitreten“ oder leerte „Heute“. Warum: fehlgeschlagene Abrufe wurden wie „keine Daten“ behandelt.
- Anordnen und „Einrichten“ speichern erst, wenn die Datenbank oder der letzte Stand gelesen ist. Warum: sonst hätte ein Start ohne Netz Auswahl und Anordnung aller mit leeren Werten überschrieben.
- Eine kurze Serverstörung beim Erneuern der Anmeldung meldet nicht mehr ab (nur noch bei 400/401/403).
- Serie zählt beim letzten Haken sofort mit; „Rückgängig“ wird nicht mehr vom Abschluss-Hinweis verdrängt; Ziehen beim Anordnen oder in der Atempause lädt nicht mehr neu; Tipp auf eine Nachricht öffnet das Cockpit statt der Startseite der Domain; ältere iPads brechen beim Look-Wechsel nicht ab.
- Geprüft am Mac mit erfundenen Daten (Datenbank-Attrappe), beide Fassungen. Nicht geprüft: iPhone, echte Anmeldung, Push.
- Erledigt (cockpit-v26): Der Satz zum Support-Knopf steht im einmaligen Push-Hinweis der beiden Cockpits nicht mehr. Grund: Dort gibt es den Knopf nicht (Julius, 22.12.2026). Die Bedingung steht auch in `_gemeinsam/push.js`, damit ein neues Verteilen sie nicht überschreibt.

## Stand 22.12.2026: Apps sortieren (cockpit-v22)
- Auf der Apps-Seite neben „Anordnen“: Manuell, Meist genutzt, A–Z, Z–A (innerhalb jedes Bereichs). Warum: bei vielen Apps nicht alles von Hand ordnen. Ziehen oder Pfeile in einer Sortierung übernehmen sie als neue eigene Reihenfolge. Je Gerät. Offen: nur mit Schein-Konto am Mac geprüft. Das Cockpit hat keine Umschaltung groß/klein (nur Jarvis).

## Stand 19.12.2026, Runde 5 (cockpit-v19)
- Atempause fest oben bei Heute: Karte mit atmendem Kreis und Start-Knopf (auch im Mehr-Menü und in der Suche). Vollbild schöner: Fortschrittsring über die ganze Minute, Wellen beim Ein- und Ausatmen, Leuchten beim Halten, Schein im Hintergrund. Mit „Bewegung reduzieren“ keine Animation. Warum: Julius wollte die Pause immer sichtbar bei Heute statt im Menü versteckt. Offen: nur am Mac geprüft, nicht auf dem iPhone/iPad. Gilt auch im Gast-Cockpit (ein Code), weil keine eigene Trennung gewünscht war.

## Stand 19.12.2026, Runde 4 (cockpit-v18)
- Abschluss-Moment: wenn alles Fällige erledigt ist, einmal pro Tag kurzes Konfetti, Vibration und Hinweis. Mit „Bewegung reduzieren“ nur der Hinweis. Warum: Erledigen soll sich nach etwas anfühlen. Offen: nur am Mac mit Mock geprüft.
- Entscheidungen: Haken und Serie bleiben nur auf dem Gerät (kein Abgleich über die Datenbank, damit nichts Persönliches ins Backend wandert). Statusleiste im installierten Symbol bleibt dunkel (manifest ist fest).

## Stand 19.12.2026, Runde 3 (cockpit-v17)
- Idee 1, Serie: im Untertitel „Serie: 3 Tage“, wenn an mehreren Tagen in Folge alles Fällige erledigt war. Warum: kleine Belohnung, kein Druck, erscheint erst ab zwei Tagen.
- Idee 2, Fokus-Modus (Mehr): nur der nächste Eintrag, der Rest wartet. Warum: bei vielen Einträgen ist eine Liste Stress.
- Idee 3, Look-Wahl (Mehr): Automatisch, Hell, Dunkel; theme-color der Statusleiste passt sich an. Warum: tagsüber im Hellen ist Dunkel schwer lesbar.
- Geprüft: Syntax und Vorschau am Mac. Nicht geprüft: iPhone, echte Daten. Offen: Statusleisten-Farbe im installierten App-Symbol (manifest) bleibt dunkel.

## Stand 19.12.2026, Runde 2 (cockpit-v16)
- Übersichtlicher: Statt der langen Liste „Demnächst“ gibt es oben einen Wochenstreifen (sieben Tage, Punkte = Einträge, grün = erledigt). Antippen zeigt nur diesen Tag, „Zurück zu heute“ kehrt um. Warum: Die Liste wurde mit vielen Terminen lang und schob „Heute“ nach unten.
- Idee 1, Wochenstreifen (siehe oben).
- Idee 2, Atempause: Mehr-Menü oder Suche, eine Minute (5 Runden: 4 s ein, 2 s halten, 6 s aus) mit wachsendem Kreis. Warum: Eine kleine, ruhige Funktion für den Alltag, ohne dass eine App etwas liefern muss.
- Idee 3, Heute teilen: Liste mit ☐/✔ über das Teilen-Menü, sonst in die Zwischenablage.
- Funktion: Abhaken zeigt unten „Rückgängig“ (6 Sekunden). Offline und wieder online melden sich kurz.
- Look: Der Schein oben ändert sich leise mit der Tageszeit (Morgen, Tag, Abend, Nacht).
- Geprüft am Mac mit erfundenen Daten: Wochenstreifen und Tagesansicht, Mehr-Menü, Atempause. Nicht geprüft: iPhone, Teilen-Menü, Rückgängig-Toast nur durch Code gelesen.

## Stand 19.12.2026, Runde 1: neu aufgebaut (cockpit-v15)
- Übersichtlicher: Reiter unten mit Symbolen (Heute, Apps, Einrichten) statt Chips oben; Kopf nur noch Name, Stand, Suche, Aktualisieren, Mehr (Abmelden und Gruppe wechseln wandern ins Mehr-Menü). Heute zeigt Gruß, Datum und eine große Karte „Als Nächstes“, darunter Überfällig, Heute, Demnächst (7 Tage). Warum: Oben standen zwei Erklärsätze und zwei Knöpfe, die dasselbe wie die Reiter taten.
- Idee 1, Tagesring mit Abhaken: Haken links an jedem Eintrag, der Ring zeigt „erledigt/gesamt“, Zahl am Reiter Heute. Die Haken liegen nur auf dem Gerät (8 Tage), nicht in der Datenbank. Warum: Die Apps liefern nur Einträge, keinen Erledigt-Status. Offen: Haken werden nicht mit der App abgeglichen.
- Idee 2, Zuletzt genutzt: die letzten vier geöffneten Apps oben im Dashboard (zählt lokal beim Tippen).
- Idee 3, Suche und Befehle (Lupe oder Strg/Cmd+K): Apps, Einträge und Befehle wie „Heute einrichten“ in einer Liste, Enter öffnet den ersten Treffer.
- Look: Stylesheet komplett neu (vorher 61 KB Reste aus Jarvis, jetzt 19 KB). Kacheln mit App-Farbe, grüner/gelber Punkt zeigt, wie frisch der Stand ist. Schalter statt Kästchen bei „Einrichten“.
- Funktion: Herunterziehen lädt neu, alle 5 Minuten leises Nachladen, letzter Stand erscheint sofort beim Öffnen (auch ohne Netz). Neu laden springt nicht mehr auf Heute.
- Geprüft am Mac mit erfundenen Daten (Mock der Datenbank): beide Fassungen, Abhaken, Dashboard, Einrichten, Suche. Nicht geprüft: iPhone, echte Anmeldung, echte Daten, Herunterziehen per Touch.

## 21.12.2026 Feinschliff-Durchgang
- Knöpfe reagieren beim Antippen, sauberere Überschriften, sichtbarer Tastaturfokus; wo vorhanden: Support/Account scrollen mit statt zu verdecken, Anmelde-Tor in App-Farbe mit Symbol. Warum: Julius wollte alle Apps schöner und feiner. Geprüft: Mac (headless, erfundene Daten), nicht am iPhone.
