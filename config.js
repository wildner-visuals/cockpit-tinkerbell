/* Verbindung zum Supabase-Projekt. Nur der öffentliche Schlüssel (publishable/anon) steht hier.
   Die Daten sind durch Row Level Security geschützt: ohne Anmeldung gibt es nichts zu sehen. */
window.JC_CONFIG = {
  /* Person und Farbfassung. Zwei Fassungen, gleicher Code:
     partner = Lou's Cockpit, Tinkerbell (Boho, Holzoptik, Bernstein), user = User-Cockpit (dunkles Blau). */
  farben: 'partner',
  konto: 'tinkerbell',                // Anmeldename (Supabase-Konto, E-Mail = name@haushalt.local). Leer (null) = Gast-Cockpit ohne Konto.
  registrierung: false,                // true = User-Cockpit: jeder erstellt ein eigenes Konto (E-Mail, Benutzername, Passwort), Apps nur nach Freischaltung in Jarvis
  anzeigename: 'Tinkerbell',
  gruppenName: 'Tinkerbell',                 // Eigene Gruppe, die bei der ersten Anmeldung angelegt wird (nur user)
  url: 'https://xgutbeabqmyvmvlgqlwu.supabase.co',
  key: 'sb_publishable_AJ5SF86hpWuw_oCHhPSEuA_ah-OVcik',
  /* Öffentlicher Schlüssel für Push-Nachrichten (VAPID). Der geheime Teil liegt nur auf dem Mac. */
  pushSchluessel: 'BFmuY7v7LRsOsY5LVZbRe8WeOSCmMNuQrCMduHHvNK73LtSXbyDsyRIbNb-Zu82rgLxFguw2UiKp2W5QdDK_8t0'
};
