/* Cockpit: Dashboard aller Apps, Heute-Übersicht und Funktionswahl.
   Ohne Konto: Wer den Gruppencode hat, sieht die Daten dieser Gruppe (Datenbank-Funktionen grp_*).
   Vertrag für Apps: Jede App legt unter ihrem Namen in der Gruppe ab:
     { funktionen: ["Termine", ...], heute: [{ funktion, titel, zeit (ISO), details }] }
   Die Auswahl liegt unter dem Namen „cockpit“ in derselben Gruppe. */
(function () {
  'use strict';
  // Für ältere Safari-Versionen (iPad): fehlende Funktionen ergänzen, sonst bleibt das Dashboard leer
  if (!Element.prototype.replaceChildren) {
    Element.prototype.replaceChildren = function () {
      while (this.firstChild) this.removeChild(this.firstChild);
      for (let i = 0; i < arguments.length; i++) this.appendChild(typeof arguments[i] === 'string' ? document.createTextNode(arguments[i]) : arguments[i]);
    };
  }
  if (!Promise.allSettled) {
    Promise.allSettled = (ps) => Promise.all(Array.from(ps).map((p) => Promise.resolve(p).then((value) => ({ status: 'fulfilled', value }), (reason) => ({ status: 'rejected', reason }))));
  }
  if (!Object.fromEntries) {
    Object.fromEntries = (paare) => { const o = {}; Array.from(paare).forEach((p) => { o[p[0]] = p[1]; }); return o; };
  }
  // Unerwartete Fehler sichtbar machen, damit man auf einem Gerät sieht, woran es liegt
  const fehlerAnzeigen = (text) => {
    const m = document.getElementById('meldung');
    if (!m || !text) return;
    m.textContent = 'Fehler in der App: ' + text + ' (bitte Julius zeigen)'; m.className = 'meldung fehler'; m.hidden = false;
  };
  window.addEventListener('error', (e) => fehlerAnzeigen(e.message));
  window.addEventListener('unhandledrejection', (e) => fehlerAnzeigen(e.reason && e.reason.message));
  const C = window.JC_CONFIG;
  const $ = (id) => document.getElementById(id);
  const SCHLUESSEL = 'cockpit.gruppe';
  const SITZUNG = 'cockpit.sitzung';
  const DOMAIN = '@haushalt.local';
  const FREI_K = 'cockpit.frei';
  // Registrierung: User-Cockpit mit eigenen Konten (E-Mail, Benutzername, Passwort). Apps nur nach Freischaltung durch Julius.
  const REG = !!C.registrierung;
  document.body.dataset.farben = C.farben || 'user';
  if (C.farben === 'user') { const s = document.querySelector('script[data-szene]').dataset; s.szene = 'kette'; s.farben = '--akzent,--akzent2'; } // Feenstaub gehört nur zu Tinkerbell
  // Wörter je Fassung: Im User-Cockpit heißt der persönliche Bereich „Account“, Gruppen bleiben für Apps mit mehreren Personen.
  const WORTE = C.farben === 'user'
    ? { wort: 'Account', text: 'Mit Code auf einen Account zugreifen oder einen neuen Account anlegen.', neu: 'Oder neuen Account anlegen', knopf: 'Account anlegen', code: 'Account-Code' }
    : { wort: 'Gruppe', text: 'Trete einer Gruppe mit Code bei oder lege eine eigene an.', neu: 'Oder eigene Gruppe anlegen', knopf: 'Gruppe anlegen', code: 'Gruppencode' };

  // Alle Apps mit eigener Seite (Dashboard). Jarvis bleibt Julius' eigene Oberfläche.
  let APPS = [
    { key: 'anouk', name: 'Anouk-App', url: 'https://wildner-visuals.github.io/anouk-app/', c: '#ffc857', konto: true },
    { key: 'meinbaby', name: 'Mein Baby', url: 'https://wildner-visuals.github.io/mein-baby/', c: '#ffd9a0' },
    { key: 'bucketshot', name: 'Bucket-Shot', url: 'https://wildner-visuals.github.io/bucket-shot/', c: '#ffb454' },
    { key: 'bugoutbag', name: 'Bug-Out-Bag', url: 'https://wildner-visuals.github.io/bug-out-bag/', c: '#8fa6c4' },
    { key: 'finanzrechner', name: 'Finanzrechner', url: 'https://wildner-visuals.github.io/finanzrechner/', c: '#4fd1b8' },
    { key: 'fuerdich', name: 'Für dich', url: 'https://wildner-visuals.github.io/fuer-dich/', c: '#ff8fb1' },
    { key: 'habit', name: 'Habit-Tracker', url: 'https://wildner-visuals.github.io/habit-tracker/', c: '#6ee7a8' },
    { key: 'haus', grp: 'haus-cockpit', name: 'Haus-Cockpit', url: 'https://wildner-visuals.github.io/haus-cockpit/', c: '#ff7a7a' },
    { key: 'kochbuch', name: 'Kochbuch', url: 'https://wildner-visuals.github.io/kochbuch-app/', c: '#ff9f6e' },
    { key: 'lager', name: 'Lager', url: 'https://wildner-visuals.github.io/lager/', c: '#d9b98a' },
    { key: 'levelirl', name: 'Level IRL', url: 'https://wildner-visuals.github.io/level-irl/', c: '#b4f06a' },
    { key: 'lougenuss', name: 'Lougenuss', url: 'https://wildner-visuals.github.io/lougenuss/', c: '#e98a9c' },
    { key: 'lougenusscockpit', name: 'Lougenuss-Cockpit', url: 'https://wildner-visuals.github.io/lougenuss-cockpit/', c: '#f2a65a' },
    { key: 'rauchfrei', name: 'Rauchfrei', url: 'https://wildner-visuals.github.io/rauchfrei/', c: '#6fd0ff' },
    { key: 'todo', name: 'To-Do', url: 'https://wildner-visuals.github.io/to-do-app/', c: '#5fd4ff' },
    { key: 'unterstuetzung', name: 'Unterstützung', url: 'https://wildner-visuals.github.io/unterstuetzung/', c: '#7fd8c8' },
    { key: 'vergissmeinnicht', name: 'Vergissmeinnicht', url: 'https://wildner-visuals.github.io/vergissmeinnicht/', c: '#c792ea' },
    { key: 'wochenbild', name: 'Wochenbild', url: 'https://wildner-visuals.github.io/wochenbild/', c: '#9db4ff' }
  ];
  // Was jede App auf „Heute“ anbieten kann. Die Liste steht schon, bevor eine App Einträge liefert.
  const KATALOG = {
    todo: ['Ziele für heute', 'Ziele für die Woche', 'Ziele für den Monat'],
    habit: ['Gewohnheiten heute'],
    kochbuch: ['Wochenplan heute'],
    haus: ['Aufgaben fällig'],
    vergissmeinnicht: ['Reisen: noch nicht gepackt', 'Listen: noch offen'],
    rauchfrei: ['Heute geraucht'],
    lager: ['Nachkaufen'],
    bugoutbag: ['Läuft bald ab'],
    fuerdich: ['Nächste Tage und Geschenke'],
    bucketshot: ['Offene Shots'],
    levelirl: ['Heute gespielt'],
    meinbaby: ['Foto und Video', 'Erinnerungen'],
    finanzrechner: ['Fixkosten', 'Ausgaben im Monat']
  };
  // Ohne Konto (Gast-Cockpit): nur Apps, die über Gruppen geschützt sind. Konto-Apps bleiben persönlich.
  const OHNE_KONTO = !C.konto && !REG;
  if (OHNE_KONTO) APPS = APPS.filter((a) => !a.konto);
  let FREI = null;            // freigeschaltete Apps dieses Kontos (nur Registrierung), null = noch nicht geladen

  let gruppe = null;          // { id, name, code }
  let auswahl = {};           // { appKey: [funktion, ...] }
  let feeds = {};             // { appKey: { funktionen, heute, stand } }
  let layout = { reihe: [], bereiche: [], zu: {}, aus: [] };   // Anordnung dieser Person
  let alleLayouts = {};       // { Person: layout } in der Gruppe
  let anordnen = false;

  /* ---------- Speicher auf dem Gerät ---------- */
  function gruppeLesen() { try { return JSON.parse(localStorage.getItem(SCHLUESSEL) || 'null'); } catch (e) { return null; } }
  function gruppeSpeichern(g) { if (g) localStorage.setItem(SCHLUESSEL, JSON.stringify(g)); else localStorage.removeItem(SCHLUESSEL); }

  /* ---------- Datenbank (nur Gruppenfunktionen, kein Konto) ---------- */
  async function rpc(fn, body, token) {
    let r;
    try {
      r = await fetch(C.url + '/rest/v1/rpc/' + fn, {
        method: 'POST', cache: 'no-store',
        headers: Object.assign({ apikey: C.key, 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}),
        body: JSON.stringify(body)
      });
    } catch (e) { throw new Error('Keine Verbindung. Du siehst den letzten Stand.'); }
    if (!r.ok) {
      let text = '', code = '';
      try { const j = await r.json(); text = j.message || ''; code = j.code || ''; } catch (e) { /* ohne Text */ }
      // Eigene Fehlertexte der Datenbank (P0001) direkt anzeigen, z. B. bei der Registrierung
      throw new Error(/unbekannt/i.test(text) ? 'Gruppencode unbekannt.' : code === 'P0001' && text ? text : 'Serverfehler ' + r.status);
    }
    const t = await r.text();
    return t ? JSON.parse(t) : null;
  }
  const lesen = async (app) => {
    const zeilen = await rpc('grp_lesen', { p_code: gruppe.code, p_app: app });
    return zeilen && zeilen[0] ? { daten: zeilen[0].data || {}, stand: zeilen[0].stand } : null;
  };
  const speichern = (app, daten) => rpc('grp_speichern', { p_code: gruppe.code, p_app: app, p_data: daten });

  /* ---------- Hilfen ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  function zeitText(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    const heute = new Date(); heute.setHours(0, 0, 0, 0);
    const tag = new Date(d); tag.setHours(0, 0, 0, 0);
    const n = Math.round((tag - heute) / 86400000);
    const wann = n === 0 ? 'Heute' : n === 1 ? 'Morgen' : n === -1 ? 'Gestern' : d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' });
    return wann + ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' Uhr';
  }
  const el = (tag, text, klasse) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (klasse) e.className = klasse; return e; };
  function meldung(text, art) {
    const m = $('meldung');
    m.textContent = text; m.className = 'meldung ' + (art || ''); m.hidden = false;
    clearTimeout(meldung.t); meldung.t = setTimeout(() => { m.hidden = true; }, 4000);
  }
  function stand(text) { $('stand').textContent = text; }
  const jsonLesen = (k, ersatz) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? ersatz : v; } catch (e) { return ersatz; } };
  const jsonMerken = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* Speicher voll: nur nicht gemerkt */ } };
  const ERL_K = 'cockpit.erledigt', VERL_K = 'cockpit.verlauf', NUTZ_K = 'cockpit.nutzung', CACHE_K = 'cockpit.cache';
  const tagKey = (d) => { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const uhr = (iso) => { const d = new Date(iso); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  function vorText(iso) {
    const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    return m < 1 ? 'gerade eben' : m < 60 ? 'vor ' + m + ' Min.' : m < 1440 ? 'vor ' + Math.round(m / 60) + ' Std.' : 'vor ' + Math.round(m / 1440) + ' Tg.';
  }
  function inText(iso) {
    const m = Math.round((new Date(iso).getTime() - Date.now()) / 60000), a = Math.abs(m);
    const t = a < 60 ? a + ' Min.' : a < 1440 ? Math.round(a / 60) + ' Std.' : Math.round(a / 1440) + ' Tg.';
    return a < 1 ? 'jetzt' : (m > 0 ? 'in ' : 'vor ') + t;
  }
  // Erledigt-Haken liegen nur auf diesem Gerät (Eintrag-Kennung -> Zeitpunkt), nach 8 Tagen werden sie vergessen
  function erledigtLesen() {
    const o = jsonLesen(ERL_K, {}), grenze = Date.now() - 8 * 86400000, neu = {};
    Object.keys(o).forEach((k) => { if (o[k] > grenze) neu[k] = o[k]; });
    return neu;
  }
  const eintragId = (x) => x.app.key + '|' + x.funktion + '|' + x.titel + '|' + x.zeit;
  function nutzen(key) { const n = jsonLesen(NUTZ_K, {}); n[key] = { n: ((n[key] || {}).n || 0) + 1, t: Date.now() }; jsonMerken(NUTZ_K, n); }
  const vibrieren = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ohne Haptik */ } };
  // Kurze Rückmeldung unten, optional mit Rückgängig
  let toastZeit = null;
  function toast(text, aktion, tun) {
    $('toast-text').textContent = text;
    const b = $('toast-aktion'); b.hidden = !aktion; b.textContent = aktion || '';
    b.onclick = () => { $('toast').hidden = true; clearTimeout(toastZeit); if (tun) tun(); };
    $('toast').hidden = false; clearTimeout(toastZeit);
    toastZeit = setTimeout(() => { $('toast').hidden = true; }, aktion ? 6000 : 3000);
  }
  // Tageszeit steuert den Schein oben (nur CSS)
  function tageszeit() { const h = new Date().getHours(); document.body.dataset.zeit = h < 5 || h >= 22 ? 'nacht' : h < 11 ? 'morgen' : h < 17 ? 'tag' : 'abend'; }
  tageszeit(); setInterval(tageszeit, 600000);
  window.addEventListener('offline', () => meldung('Offline. Du siehst den letzten Stand.', ''));
  window.addEventListener('online', () => { meldung('Wieder online.', 'erfolg'); if (!$('app').hidden) stillNachladen(); });

  /* ---------- Ansichten ---------- */
  function zeige(id) { ['konto', 'gruppe', 'app'].forEach((x) => { $(x).hidden = x !== id; }); }
  let aktuell = 'heute';
  function reiter(name) {
    const wechsel = name !== aktuell;
    aktuell = name;
    ['dashboard', 'heute', 'auswahl'].forEach((n) => { $(n).hidden = n !== name; });
    document.querySelectorAll('.reiter').forEach((b) => b.classList.toggle('aktiv', b.dataset.ansicht === name));
    if (name === 'heute') heuteZeigen();
    if (name === 'dashboard') kachelnZeigen();
    if (name === 'auswahl') auswahlZeigen();
    if (wechsel) window.scrollTo(0, 0);
  }
  document.querySelectorAll('[data-ansicht]').forEach((b) => b.addEventListener('click', () => reiter(b.dataset.ansicht)));

  /* ---------- Konto (Anmeldung als Person) ---------- */
  // Auf diesem Gerät merkt sich die App nur den Namen. Das Passwort wird bei Supabase geprüft.
  function sitzungLesen() { try { return JSON.parse(localStorage.getItem(SITZUNG) || 'null'); } catch (e) { return null; } }
  // Sitzung: Name plus Anmeldetoken (für die Konto-Gruppe in der Datenbank), wird per Refresh-Token erneuert.
  function kontoSpeichern(t, name) {
    localStorage.setItem(SITZUNG, JSON.stringify({ name, token: t.access_token, refresh: t.refresh_token, ablauf: Date.now() + (t.expires_in || 3600) * 1000 }));
  }
  async function kontoToken() {
    const s = sitzungLesen();
    if (!s || !s.token) return null;
    if (s.ablauf && Date.now() < s.ablauf - 60000) return s.token;
    let r;
    try {
      r = await fetch(C.url + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST', cache: 'no-store',
        headers: { apikey: C.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: s.refresh })
      });
    } catch (e) { return s.token; }          // offline: letzter Stand
    if (!r.ok) {
      if (![400, 401, 403].includes(r.status)) return s.token;   // Server gerade gestört: angemeldet bleiben
      localStorage.removeItem(SITZUNG); localStorage.removeItem(CACHE_K); gruppeSpeichern(null); gruppe = null;
      return null;
    }
    const t = await r.json();
    kontoSpeichern(t, s.name);
    return t.access_token;
  }
  $('konto-text').textContent = REG ? 'Melde dich an oder erstelle ein Konto. Apps schaltet Julius für dich frei.' : 'Anmelden als ' + C.anzeigename + '.';
  if (C.konto) { $('kontoname').value = C.konto; $('kontoname').hidden = false; $('kontoname-label').hidden = false; }
  if (REG) {
    $('email').hidden = false; $('email-label').hidden = false; $('email').required = true; $('zu-reg').hidden = false;
    $('zu-reg').addEventListener('click', () => { $('konto-form').hidden = true; $('reg-form').hidden = false; $('konto-fehler').textContent = ''; });
    $('zu-login').addEventListener('click', () => { $('reg-form').hidden = true; $('konto-form').hidden = false; $('konto-fehler').textContent = ''; });
  }
  async function anmelden(email, passwort) {
    let r;
    try {
      r = await fetch(C.url + '/auth/v1/token?grant_type=password', {
        method: 'POST', cache: 'no-store',
        headers: { apikey: C.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: passwort })
      });
    } catch (e) { throw new Error('Keine Verbindung. Bitte später noch einmal.'); }
    if (!r.ok) throw new Error(r.status === 400 ? (REG ? 'E-Mail oder Passwort stimmt nicht.' : 'Passwort stimmt nicht.') : 'Anmeldung fehlgeschlagen (' + r.status + ').');
    const t = await r.json();
    let name = C.anzeigename;
    if (REG) {
      try {
        const p = await fetch(C.url + '/rest/v1/profile?select=benutzername', { cache: 'no-store', headers: { apikey: C.key, Authorization: 'Bearer ' + t.access_token } });
        const z = p.ok ? await p.json() : [];
        if (z[0]) name = z[0].benutzername;
      } catch (e) { /* Name bleibt Standard */ }
    }
    kontoSpeichern(t, name);
  }
  $('konto-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('konto-fehler').textContent = '';
    try {
      await anmelden(REG ? $('email').value.trim().toLowerCase() : C.konto + DOMAIN, $('passwort').value);
      $('passwort').value = '';
      starten();
    } catch (err) { $('konto-fehler').textContent = err.message; }
  });
  $('reg-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('konto-fehler').textContent = '';
    const knopf = e.target.querySelector('button[type=submit]'); knopf.disabled = true;
    const email = $('reg-email').value.trim().toLowerCase(), pass = $('reg-pass').value;
    try {
      await rpc('konto_registrieren', { p_benutzername: $('reg-name').value.trim(), p_email: email, p_passwort: pass });
      await anmelden(email, pass);
      $('reg-pass').value = '';
      $('reg-form').hidden = true; $('konto-form').hidden = false;
      starten();
    } catch (err) { $('konto-fehler').textContent = err.message; }
    finally { knopf.disabled = false; }
  });
  $('abmelden').hidden = OHNE_KONTO;
  $('anlage-form').hidden = OHNE_KONTO;
  $('gruppe-text').textContent = WORTE.text;
  $('code-label').textContent = WORTE.code;
  $('anlage-text').textContent = WORTE.neu;
  $('anlage-knopf').textContent = WORTE.knopf;
  $('gruppe-wechseln').setAttribute('aria-label', WORTE.wort + ' wechseln');
  // Konto-Fassung (Tinkerbell): ein fester Account pro Anmeldung, kein Wechseln
  $('gruppe-wechseln').hidden = (!OHNE_KONTO && C.farben !== 'user') || REG;
  $('abmelden').addEventListener('click', () => {
    blattZu();
    localStorage.removeItem(SITZUNG);
    localStorage.removeItem(CACHE_K);
    localStorage.removeItem(FREI_K);
    gruppeSpeichern(null);
    gruppe = null; feeds = {}; auswahl = {}; FREI = null; VOLL = false;
    $('hinweise').hidden = true; $('hinweise').replaceChildren();
    zeige('konto');
  });

  /* ---------- Gruppe ---------- */
  function gruppeFehler(t) { $('gruppe-fehler').textContent = t || ''; }
  async function beitreten(code) {
    gruppeFehler('');
    try {
      const treffer = await rpc('grp_beitreten', { p_code: code });
      if (!treffer || !treffer[0]) throw new Error('Gruppencode unbekannt.');
      gruppe = { id: treffer[0].id, name: treffer[0].name, code };
      gruppeSpeichern(gruppe);
      starten();
    } catch (err) { gruppeFehler(err.message); }
  }
  $('beitritt-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    beitreten($('code').value.trim().toUpperCase());
  });
  $('anlage-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    gruppeFehler('');
    try {
      const neu = await rpc('grp_create', { p_name: $('gruppen-name').value.trim() });
      if (!neu || !neu[0]) throw new Error('Gruppe konnte nicht angelegt werden.');
      gruppe = { id: neu[0].id, name: neu[0].name, code: neu[0].code };
      gruppeSpeichern(gruppe);
      gruppeFehler('');
      meldung(WORTE.wort + ' angelegt. Code: ' + gruppe.code + ' (den Code an andere weitergeben)', 'erfolg');
      starten();
    } catch (err) { gruppeFehler(err.message); }
  });
  $('gruppe-wechseln').addEventListener('click', () => {
    blattZu();
    if (!confirm(WORTE.wort + ' wechseln? Die Daten bleiben in der Datenbank.')) return;
    gruppeSpeichern(null); gruppe = null; feeds = {}; auswahl = {};
    zeige('gruppe');
  });

  /* ---------- Daten laden ---------- */
  let datenVon = null;        // Gruppe, zu der feeds, Auswahl und Anordnung gehören
  let cockpitDa = false;      // Auswahl und Anordnung sind bekannt; erst dann darf gespeichert werden
  const layoutLeer = () => ({ reihe: [], bereiche: [], zu: {}, aus: [] });
  async function alleLaden() {
    stand('Lade …');
    if (datenVon !== gruppe.id) { datenVon = gruppe.id; cockpitDa = false; feeds = {}; auswahl = {}; alleLayouts = {}; layout = layoutLeer(); }
    const ergebnisse = await Promise.allSettled(APPS.map((a) => lesen(a.grp || a.key)));
    const neu = {};
    let fehler = 0;
    ergebnisse.forEach((r, i) => {
      const key = APPS[i].key;
      if (r.status === 'fulfilled') { if (r.value) neu[key] = { daten: r.value.daten, stand: r.value.stand }; }
      else { fehler++; if (feeds[key]) neu[key] = feeds[key]; }   // nicht erreichbar: letzter Stand bleibt
    });
    feeds = neu;
    const alleWeg = APPS.length > 0 && fehler === APPS.length;
    try {
      const ausw = await lesen('cockpit');
      auswahl = (ausw && ausw.daten && ausw.daten.auswahl) || {};
      alleLayouts = (ausw && ausw.daten && ausw.daten.layouts) || {};
      layout = alleLayouts[C.anzeigename] || (ausw && ausw.daten && ausw.daten.layout) || layoutLeer();
      cockpitDa = true;
    } catch (e) { fehler++; }
    stand(alleWeg ? 'Offline · letzter Stand' : fehler ? 'Stand unvollständig (' + fehler + ' Fehler)' : 'Aktualisiert ' + new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr');
    letzteLadung = fehler ? 0 : Date.now();   // nach Fehlern sofort wieder versuchen, z. B. wenn das Netz zurück ist
    if (!fehler && gruppe) jsonMerken(CACHE_K, { g: gruppe.id, feeds, auswahl, alleLayouts, apps: APPS.map((a) => a.key), t: Date.now() });
  }
  let letzteLadung = 0;
  // Letzten Stand sofort zeigen, die Datenbank liefert danach nach
  function schnellstart() {
    const c = jsonLesen(CACHE_K, null), g0 = gruppeLesen(), sz = sitzungLesen();
    if (!c || !g0 || c.g !== g0.id || !(OHNE_KONTO || (sz && sz.token))) return false;
    if (!ALLE_APPS) ALLE_APPS = APPS.slice();
    APPS = ALLE_APPS.filter((a) => (c.apps || []).includes(a.key));
    gruppe = g0; datenVon = g0.id; cockpitDa = true; feeds = c.feeds || {}; auswahl = c.auswahl || {}; alleLayouts = c.alleLayouts || {};
    layout = alleLayouts[C.anzeigename] || { reihe: [], bereiche: [], zu: {}, aus: [] };
    zeige('app'); kachelnZeigen(); reiter('heute');
    stand('Gespeichert ' + vorText(new Date(c.t).toISOString()));
    return true;
  }

  /* ---------- Dashboard: Reihenfolge, Bereiche, Ausblenden (wie im Jarvis-Cockpit) ---------- */
  const ikon = (a) => a.url + 'icons/icon-192.png';
  const appVon = (key) => APPS.find((a) => a.key === key);
  const bereichVon = (key) => layout.zu[key] || '';

  function layoutAufraeumen() {
    const keys = APPS.map((a) => a.key);
    layout.reihe = layout.reihe.filter((k) => keys.includes(k));
    keys.forEach((k) => { if (!layout.reihe.includes(k)) layout.reihe.push(k); });
    layout.aus = layout.aus.filter((k) => keys.includes(k));
    Object.keys(layout.zu).forEach((k) => { if (!layout.bereiche.some((b) => b.id === layout.zu[k])) delete layout.zu[k]; });
  }
  async function layoutSpeichern() {
    if (!cockpitDa) { meldung('Noch keine Verbindung. Die Änderung ist nicht gespeichert.', 'fehler'); return; }
    alleLayouts[C.anzeigename] = layout;
    try { await speichern('cockpit', { auswahl, layouts: alleLayouts }); } catch (err) { meldung(err.message, 'fehler'); }
  }
  // Anzeige-Reihenfolge (pro Gerät): hand, oft, az, za. layout.reihe bleibt die eigene Reihenfolge.
  const SORT_K = 'cockpit.sortierung';
  function anzeigeReihe() {
    const s = jsonLesen(SORT_K, 'hand'), n = jsonLesen(NUTZ_K, {}), r = [...layout.reihe];
    const name = (k) => appVon(k).name, oft = (k) => (n[k] || {}).n || 0;
    if (s === 'az') r.sort((a, b) => name(a).localeCompare(name(b), 'de'));
    if (s === 'za') r.sort((a, b) => name(b).localeCompare(name(a), 'de'));
    if (s === 'oft') r.sort((a, b) => oft(b) - oft(a));   // Gleichstand: eigene Reihenfolge
    return r;
  }
  function sortSetzen(s) { jsonMerken(SORT_K, s); $('sortierung').value = s; }
  $('sortierung').value = jsonLesen(SORT_K, 'hand');
  $('sortierung').addEventListener('change', (e) => { sortSetzen(e.target.value); kachelnZeigen(); });
  // Mit dem Finger ziehen (Griff „⠿ Ziehen“). Bleibt im eigenen Bereich.
  function ziehen(e, key) {
    e.preventDefault();
    const griff = e.currentTarget, karte = griff.closest('.kachel');
    griff.setPointerCapture(e.pointerId);
    karte.classList.add('zieht');
    const stand = () => [...document.querySelectorAll('#kacheln .kachel[data-key]')].map((x) => x.dataset.key);
    const vorher = stand().join();
    const bewegen = (ev) => {
      const unter = document.elementFromPoint(ev.clientX, ev.clientY);
      const ziel = unter && unter.closest && unter.closest('.kachel[data-key]');
      if (!ziel || ziel === karte || bereichVon(ziel.dataset.key) !== bereichVon(key)) return;
      const r = ziel.getBoundingClientRect();
      const hinten = ev.clientY > r.top + r.height / 2 || ev.clientX > r.left + r.width / 2;
      ziel.parentNode.insertBefore(karte, hinten ? ziel.nextSibling : ziel);
    };
    const ende = () => {
      griff.removeEventListener('pointermove', bewegen);
      griff.removeEventListener('pointerup', ende);
      griff.removeEventListener('pointercancel', ende);
      karte.classList.remove('zieht');
      const ordnung = stand();
      if (ordnung.join() === vorher) return;
      sortSetzen('hand');
      layout.reihe = [...ordnung, ...layout.reihe.filter((k) => !ordnung.includes(k))];
      layoutSpeichern();
    };
    griff.addEventListener('pointermove', bewegen);
    griff.addEventListener('pointerup', ende);
    griff.addEventListener('pointercancel', ende);
  }

  function verschieben(key, richtung) {
    // Tauscht innerhalb des eigenen Bereichs mit dem Nachbarn
    const reihe = anzeigeReihe();
    const gleich = reihe.filter((k) => bereichVon(k) === bereichVon(key) && !layout.aus.includes(k));
    const i = gleich.indexOf(key), j = gleich[i + richtung];
    if (j === undefined) return;
    layout.reihe = reihe; sortSetzen('hand');
    const a = layout.reihe.indexOf(key), b = layout.reihe.indexOf(j);
    [layout.reihe[a], layout.reihe[b]] = [layout.reihe[b], layout.reihe[a]];
    layoutSpeichern(); kachelnZeigen();
  }

  function kachelnZeigen() {
    layoutAufraeumen();
    $('gruppen-titel').textContent = gruppe ? gruppe.name : 'Cockpit';
    const k = $('kacheln'); k.replaceChildren();
    zuletztZeigen();

    const kachel = (a) => {
      const f = feeds[a.key];
      const karte = el(anordnen ? 'div' : 'a', null, 'karte kachel');
      karte.dataset.key = a.key;
      karte.style.setProperty('--c', a.c || 'var(--akzent)');
      if (!anordnen) { karte.href = a.url; karte.target = '_blank'; karte.rel = 'noopener'; }
      const bild = el('img'); bild.src = ikon(a); bild.alt = ''; bild.width = 52; bild.height = 52; bild.loading = 'lazy';
      karte.appendChild(bild);
      karte.appendChild(el('div', a.name, 'kachel-name'));
      const offen = heuteAnzahl()[a.key] || 0;
      const info = el('div', null, 'kachel-info' + (offen ? ' heute' : ''));
      if (offen) info.textContent = offen + ' heute';
      else {
        const alt = f && f.stand ? Date.now() - new Date(f.stand).getTime() : null;
        info.appendChild(el('i', null, 'punkt' + (alt === null ? '' : alt < 3600000 ? ' frisch' : alt < 86400000 ? ' mittel' : '')));
        info.appendChild(el('span', f && f.stand ? vorText(f.stand) : 'Keine Daten'));
      }
      karte.appendChild(info);
      if (!anordnen) karte.addEventListener('click', () => nutzen(a.key));
      if (anordnen) karte.appendChild(werkzeug(a));
      return karte;
    };

    const werkzeug = (a) => {
      const w = el('div', null, 'anordnen-werkzeug');
      const griff = el('button', '⠿ Ziehen'); griff.type = 'button'; griff.className = 'griff';
      griff.setAttribute('aria-label', 'Ziehen zum Verschieben');
      griff.addEventListener('pointerdown', (e) => ziehen(e, a.key));
      w.appendChild(griff);
      const knopf = (text, fn, label) => {
        const b = el('button', text); b.type = 'button'; b.setAttribute('aria-label', label);
        b.addEventListener('click', (e) => { e.preventDefault(); fn(); }); return b;
      };
      w.appendChild(knopf('↑', () => verschieben(a.key, -1), 'nach oben'));
      w.appendChild(knopf('↓', () => verschieben(a.key, 1), 'nach unten'));
      const wahl = el('select'); wahl.setAttribute('aria-label', 'Bereich');
      wahl.appendChild(new Option('Ohne Bereich', ''));
      layout.bereiche.forEach((b) => wahl.appendChild(new Option(b.name, b.id)));
      wahl.value = bereichVon(a.key);
      wahl.addEventListener('change', () => {
        if (wahl.value) layout.zu[a.key] = wahl.value; else delete layout.zu[a.key];
        layoutSpeichern(); kachelnZeigen();
      });
      w.appendChild(wahl);
      w.appendChild(knopf('Ausblenden', () => { layout.aus.push(a.key); layoutSpeichern(); kachelnZeigen(); }, 'ausblenden'));
      return w;
    };

    const abschnitt = (titel, keys, id) => {
      if (!keys.length && !anordnen) return;
      const box = el('section', null, 'bereich');
      const kopf = el('div', null, 'bereich-kopf');
      kopf.appendChild(el('h2', titel));
      if (id && anordnen) {
        const weg = el('button', 'Bereich löschen'); weg.type = 'button';
        weg.addEventListener('click', () => {
          if (!confirm('Bereich „' + titel + '“ löschen? Die Apps bleiben erhalten.')) return;
          layout.bereiche = layout.bereiche.filter((b) => b.id !== id); layoutSpeichern(); kachelnZeigen();
        });
        kopf.appendChild(weg);
      }
      box.appendChild(kopf);
      const raster = el('div', null, 'kacheln');
      keys.forEach((key) => { const a = appVon(key); if (a) raster.appendChild(kachel(a)); });
      if (!keys.length) raster.appendChild(el('p', 'Leer. Apps dem Bereich zuordnen.', 'leise'));
      box.appendChild(raster);
      k.appendChild(box);
    };

    const sichtbar = anzeigeReihe().filter((key) => !layout.aus.includes(key));
    layout.bereiche.forEach((b) => abschnitt(b.name, sichtbar.filter((key) => bereichVon(key) === b.id), b.id));
    abschnitt(layout.bereiche.length ? 'Ohne Bereich' : 'Alle Apps', sichtbar.filter((key) => !bereichVon(key)), null);

    if (REG && !APPS.length) k.appendChild(el('p', 'Noch keine Apps freigeschaltet. Julius schaltet sie für dich frei, du bekommst dann einen Hinweis.', 'leise nichts'));

    if (anordnen && layout.aus.length) {
      const box = el('section', null, 'bereich');
      box.appendChild(el('h2', 'Ausgeblendet'));
      layout.aus.forEach((key) => {
        const a = appVon(key); if (!a) return;
        const zeile = el('div', null, 'ausgeblendet-zeile');
        zeile.appendChild(el('span', a.name));
        const ein = el('button', 'Einblenden'); ein.type = 'button';
        ein.addEventListener('click', () => { layout.aus = layout.aus.filter((x) => x !== key); layoutSpeichern(); kachelnZeigen(); });
        zeile.appendChild(ein); box.appendChild(zeile);
      });
      k.appendChild(box);
    }
  }

  $('anordnen').addEventListener('click', () => {
    anordnen = !anordnen;
    $('anordnen').textContent = anordnen ? 'Fertig' : 'Anordnen';
    $('anordnen-leiste').hidden = !anordnen;
    kachelnZeigen();
  });
  $('bereich-dazu').addEventListener('click', () => {
    const name = $('bereich-name').value.trim().slice(0, 30);
    if (!name) return;
    layout.bereiche.push({ id: 'b' + Date.now().toString(36), name });
    $('bereich-name').value = '';
    layoutSpeichern(); kachelnZeigen();
  });

  /* ---------- Heute ---------- */
  const SYM_HAKEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function heuteEintraege() {
    const liste = [];
    APPS.forEach((a) => {
      const gewaehlt = auswahl[a.key] || [];
      const heute = (feeds[a.key] && feeds[a.key].daten && feeds[a.key].daten.heute) || [];
      heute.forEach((x) => { if (gewaehlt.includes(x.funktion) && !isNaN(new Date(x.zeit))) liste.push({ ...x, app: a }); });
    });
    return liste.sort((x, y) => new Date(x.zeit) - new Date(y.zeit));
  }
  // Einträge, die heute oder früher dran sind (ohne die, die schon vor heute abgehakt wurden)
  function heuteStand() {
    const erl = erledigtLesen(), t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const alle = heuteEintraege(), t1 = t0.getTime() + 86400000, t8 = t0.getTime() + 8 * 86400000;
    const zt = (x) => new Date(x.zeit).getTime();
    const faellig = alle.filter((x) => zt(x) < t1 && (erl[eintragId(x)] === undefined || erl[eintragId(x)] >= t0.getTime()));
    return {
      erl, t0: t0.getTime(), t1, alle,
      faellig, fertig: faellig.filter((x) => erl[eintragId(x)] !== undefined),
      offen: faellig.filter((x) => erl[eintragId(x)] === undefined),
      spaeter: alle.filter((x) => zt(x) >= t1 && zt(x) < t8)
    };
  }
  const heuteAnzahl = () => { const z = {}; heuteStand().offen.forEach((x) => { z[x.app.key] = (z[x.app.key] || 0) + 1; }); return z; };

  function erledigtUmschalten(x, zeile) {
    const erl = erledigtLesen(), id = eintragId(x);
    const an = erl[id] === undefined;
    if (an) erl[id] = Date.now(); else delete erl[id];
    jsonMerken(ERL_K, erl);
    if (an) { vibrieren(12); toast('„' + x.titel + '“ erledigt', 'Rückgängig', () => erledigtUmschalten(x, null)); }
    if (zeile) zeile.classList.toggle('fertig', an);
    setTimeout(heuteZeigen, an ? 380 : 0);
  }

  function ringZeichnen(fertig, gesamt) {
    const r = $('tag-ring'); r.replaceChildren();
    r.hidden = !gesamt;
    if (!gesamt) return;
    const U = 2 * Math.PI * 26, anteil = fertig / gesamt;
    r.className = 'tagring' + (fertig === gesamt ? ' fertig' : '');
    r.setAttribute('aria-label', fertig + ' von ' + gesamt + ' erledigt');
    r.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="spur" cx="32" cy="32" r="26"/><circle class="fuell" cx="32" cy="32" r="26" stroke-dasharray="' + U.toFixed(1) + '" stroke-dashoffset="' + U.toFixed(1) + '"/></svg>';
    r.appendChild(el('b', fertig === gesamt ? '✓' : fertig + '/' + gesamt));
    requestAnimationFrame(() => requestAnimationFrame(() => { const f = r.querySelector('.fuell'); if (f) f.style.strokeDashoffset = (U * (1 - anteil)).toFixed(1); }));
  }

  function eintragZeile(x, st, art) {
    const id = eintragId(x), fertig = st.erl[id] !== undefined;
    const z = el('div', null, 'eintrag' + (fertig ? ' fertig' : '') + (art !== 'spaeter' && new Date(x.zeit).getTime() < Date.now() ? ' vorbei' : ''));
    z.style.setProperty('--c', x.app.c || 'var(--akzent)');
    if (art !== 'spaeter') {
      const h = el('button', null, 'haken'); h.type = 'button'; h.innerHTML = SYM_HAKEN;
      h.setAttribute('aria-label', fertig ? 'Als offen markieren' : 'Als erledigt markieren');
      h.addEventListener('click', () => erledigtUmschalten(x, z));
      z.appendChild(h);
    }
    const text = el('a', null, 'text'); text.href = x.app.url; text.target = '_blank'; text.rel = 'noopener';
    text.addEventListener('click', () => nutzen(x.app.key));
    text.appendChild(el('div', x.titel, 'titel-zeile'));
    text.appendChild(el('div', x.app.name + (x.details ? ' · ' + x.details : ''), 'nebenzeile'));
    z.appendChild(text);
    const d = new Date(x.zeit);
    z.appendChild(el('time', art === 'spaeter' ? d.toLocaleDateString('de-DE', { weekday: 'short' }) + ' ' + uhr(x.zeit) : uhr(x.zeit)));
    return z;
  }

  function naechsteKarte(x, st) {
    const k = el('div', null, 'naechste'); k.style.setProperty('--c', x.app.c || 'var(--akzent)');
    const et = el('div', null, 'etikett');
    const bild = el('img'); bild.src = ikon(x.app); bild.alt = ''; et.appendChild(bild);
    et.appendChild(el('span', 'Als Nächstes · ' + x.app.name));
    k.appendChild(et);
    k.appendChild(el('div', x.titel, 'gross'));
    k.appendChild(el('div', uhr(x.zeit) + ' Uhr · ' + inText(x.zeit) + (x.details ? ' · ' + x.details : ''), 'wann'));
    const akt = el('div', null, 'aktionen');
    const ok = el('button', 'Erledigt', 'knopf klein'); ok.type = 'button';
    ok.addEventListener('click', () => { k.style.opacity = '.5'; erledigtUmschalten(x, null); });
    const auf = el('a', 'Öffnen', 'knopf zweit klein'); auf.href = x.app.url; auf.target = '_blank'; auf.rel = 'noopener';
    auf.style.cssText = 'text-align:center;text-decoration:none;display:grid;place-items:center';
    auf.addEventListener('click', () => nutzen(x.app.key));
    akt.appendChild(ok); akt.appendChild(auf);
    k.appendChild(akt);
    return k;
  }

  /* Wochenstreifen: sieben Tage ab heute, Punkte = Einträge, Antippen zeigt den Tag */
  let wochenTag = 0;
  const tagIndex = (x, t0) => Math.floor((new Date(x.zeit).getTime() - t0) / 86400000);
  function wocheZeichnen(st) {
    const box = $('wochen-streifen'); box.replaceChildren();
    for (let i = 0; i < 7; i++) {
      const d = new Date(st.t0 + i * 86400000 + 43200000);
      const hier = st.alle.filter((x) => tagIndex(x, st.t0) === i);
      const b = el('button', null, 'woche-tag' + (i === 0 ? ' heute' : '') + (i === wochenTag ? ' aktiv' : ''));
      b.type = 'button'; b.setAttribute('aria-pressed', String(i === wochenTag));
      b.setAttribute('aria-label', d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + hier.length + (hier.length === 1 ? ' Eintrag' : ' Einträge'));
      b.appendChild(el('small', d.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '')));
      b.appendChild(el('b', String(d.getDate())));
      const p = el('span', null, 'woche-punkte');
      hier.slice(0, 3).forEach((x) => p.appendChild(el('i', null, st.erl[eintragId(x)] !== undefined ? 'fertig' : '')));
      b.appendChild(p);
      b.addEventListener('click', () => { wochenTag = i === wochenTag ? 0 : i; heuteZeigen(); });
      box.appendChild(b);
    }
  }
  // Ein anderer Tag der Woche: nur dessen Einträge
  function tagListe(st) {
    const liste = $('heute-liste');
    const d = new Date(st.t0 + wochenTag * 86400000 + 43200000);
    const hier = st.alle.filter((x) => tagIndex(x, st.t0) === wochenTag);
    const a = el('div', null, 'abschnitt'); a.appendChild(el('h2', d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }))); a.appendChild(el('span', hier.length + (hier.length === 1 ? ' Eintrag' : ' Einträge')));
    liste.appendChild(a);
    if (!hier.length) liste.appendChild(el('p', 'Frei. Nichts geplant.', 'leise'));
    hier.forEach((x) => liste.appendChild(eintragZeile(x, st, 'spaeter')));
    const z = el('button', 'Zurück zu heute', 'knopf zweit klein zurueck-heute'); z.type = 'button';
    z.addEventListener('click', () => { wochenTag = 0; heuteZeigen(); });
    liste.appendChild(z);
  }

  /* Serie: Tage in Folge, an denen alles Fällige erledigt war (heute zählt, sobald es stimmt) */
  /* Abschluss: kurzes Konfetti, einmal pro Tag, nur wenn die Bewegung erlaubt ist */
  function feiern() {
    vibrieren([30, 60, 30]);
    if ($('toast').hidden) toast('Alles geschafft für heute.');   // „Rückgängig“ bleibt stehen
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = el('div', null, 'konfetti'); box.setAttribute('aria-hidden', 'true');
    const farben = ['var(--akzent)', 'var(--akzent2)', 'var(--gut)', 'var(--warn)'];
    for (let i = 0; i < 28; i++) {
      const p = el('i'); p.style.cssText = 'left:' + Math.round(Math.random() * 100) + '%;background:' + farben[i % 4] + ';animation-delay:' + (Math.random() * 0.5).toFixed(2) + 's;--dx:' + Math.round(Math.random() * 120 - 60) + 'px;--dr:' + Math.round(Math.random() * 720 - 360) + 'deg';
      box.appendChild(p);
    }
    document.body.appendChild(box); setTimeout(() => box.remove(), 2600);
  }
  function serieTage(st) {
    const v = jsonLesen(VERL_K, {}); let n = 0;
    const heuteOk = st.faellig.length && !st.offen.length;
    for (let i = heuteOk ? 0 : 1; i < 30; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const e = v[tagKey(d)];
      if (e && e.t > 0 && e.d >= e.t) n++; else break;
    }
    return n;
  }
  /* Look: Automatisch, Hell, Dunkel; Fokus: nur ein Eintrag */
  const LOOK_K = 'cockpit.look', FOKUS_K = 'cockpit.fokus', LOOKS = ['auto', 'hell', 'dunkel'], LOOK_NAME = { auto: 'Automatisch', hell: 'Hell', dunkel: 'Dunkel' };
  const fokusAn = () => jsonLesen(FOKUS_K, false) === true;
  function lookSetzen(l, merken) {
    if (!LOOKS.includes(l)) l = 'auto';
    const hell = l === 'hell' || (l === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches);
    document.body.dataset.look = hell ? 'hell' : 'dunkel';
    const lou = document.body.dataset.farben === 'partner';
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = hell ? (lou ? '#F6EDE0' : '#eef4fb') : (lou ? '#1E1510' : '#060b16');
    const t = $('look-text'); if (t) t.textContent = 'Look: ' + LOOK_NAME[l];
    if (merken) jsonMerken(LOOK_K, l);
  }
  function heuteZeigen() {
    const liste = $('heute-liste'); liste.replaceChildren();
    const name = REG ? ((sitzungLesen() || {}).name || '') : C.anzeigename;
    const h = new Date().getHours();
    $('gruss').textContent = (h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 17 ? 'Guten Tag' : 'Guten Abend') + (name ? ', ' + name : '');
    const st = heuteStand();
    // Zuerst den heutigen Stand merken, sonst zählt die Serie beim letzten Haken noch den alten
    if (st.faellig.length) { const v = jsonLesen(VERL_K, {}); v[tagKey()] = { d: st.fertig.length, t: st.faellig.length }; Object.keys(v).sort().slice(0, -30).forEach((k) => delete v[k]); jsonMerken(VERL_K, v); }
    const datum = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    const serie = serieTage(st);
    $('heute-sub').textContent = datum + (st.faellig.length ? ' · ' + (st.offen.length ? st.offen.length + ' offen' : 'alles erledigt') : '') + (serie > 1 ? ' · Serie: ' + serie + ' Tage' : '');
    ringZeichnen(st.fertig.length, st.faellig.length);
    if (st.faellig.length && !st.offen.length && wochenTag === 0 && jsonLesen('cockpit.feier', '') !== tagKey()) { jsonMerken('cockpit.feier', tagKey()); feiern(); }
    wocheZeichnen(st);
    if (wochenTag > 0) { tagListe(st); return; }
    const zahl = $('heute-zahl'); zahl.hidden = !st.offen.length; zahl.textContent = st.offen.length;

    if (!st.alle.length) {
      const leer = el('div', null, 'leer');
      leer.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/></svg>';
      leer.appendChild(el('p', 'Noch nichts für heute ausgewählt oder keine Einträge.'));
      const b = el('button', 'Heute einrichten', 'knopf zweit klein'); b.type = 'button'; b.addEventListener('click', () => reiter('auswahl'));
      leer.appendChild(b);
      liste.appendChild(leer); return;
    }
    const abschnitt = (titel, zusatz, art) => {
      const a = el('div', null, 'abschnitt' + (art ? ' ' + art : ''));
      a.appendChild(el('h2', titel)); if (zusatz) a.appendChild(el('span', zusatz));
      liste.appendChild(a);
    };
    const zt = (x) => new Date(x.zeit).getTime();
    const ueber = st.offen.filter((x) => zt(x) < st.t0);
    const heute = st.offen.filter((x) => zt(x) >= st.t0);
    const naechste = heute.find((x) => zt(x) >= Date.now() - 15 * 60000) || heute[0] || null;
    if (naechste) liste.appendChild(naechsteKarte(naechste, st));
    if (fokusAn() && naechste) {
      const mehr = st.offen.length - 1;
      if (mehr > 0) liste.appendChild(el('p', mehr + (mehr === 1 ? ' weiterer Eintrag wartet' : ' weitere Einträge warten') + '. Im Fokus-Modus siehst du nur einen.', 'leise klein fokus-hinweis'));
      return;
    }
    if (ueber.length) { abschnitt('Überfällig', String(ueber.length), 'warn'); ueber.forEach((x) => liste.appendChild(eintragZeile(x, st))); }
    const rest = heute.filter((x) => x !== naechste);
    if (rest.length) { abschnitt('Heute', rest.length + ' weitere'); rest.forEach((x) => liste.appendChild(eintragZeile(x, st))); }
    if (!st.offen.length && st.fertig.length) {
      const f = el('div', null, 'leer');
      f.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/></svg>';
      f.appendChild(el('p', 'Alles erledigt für heute.'));
      liste.appendChild(f);
    }
    if (st.fertig.length) {
      const d = el('details', null, 'erledigt');
      d.appendChild(el('summary', 'Erledigt (' + st.fertig.length + ')'));
      st.fertig.forEach((x) => d.appendChild(eintragZeile(x, st)));
      liste.appendChild(d);
    }
  }

  /* Zuletzt genutzt: die vier Apps, die du zuletzt geöffnet hast */
  function zuletztZeigen() {
    const box = $('zuletzt'); box.replaceChildren();
    const n = jsonLesen(NUTZ_K, {});
    const apps = APPS.filter((a) => n[a.key] && !layout.aus.includes(a.key)).sort((x, y) => n[y.key].t - n[x.key].t).slice(0, 4);
    box.hidden = anordnen || !apps.length;
    if (box.hidden) return;
    box.appendChild(el('h2', 'Zuletzt genutzt'));
    const reihe = el('div', null, 'zuletzt');
    apps.forEach((a) => {
      const c = el('a', null, 'chip'); c.href = a.url; c.target = '_blank'; c.rel = 'noopener';
      const b = el('img'); b.src = ikon(a); b.alt = ''; c.appendChild(b); c.appendChild(el('span', a.name));
      c.addEventListener('click', () => nutzen(a.key));
      reihe.appendChild(c);
    });
    box.appendChild(reihe);
  }

  let auswahlNeu = {};
  function auswahlZeigen() {
    auswahlNeu = JSON.parse(JSON.stringify(auswahl));
    const liste = $('auswahl-liste'); liste.replaceChildren();
    let gezeigt = 0;
    APPS.forEach((a) => {
      const funktionen = (feeds[a.key] && feeds[a.key].daten && feeds[a.key].daten.funktionen) || KATALOG[a.key] || [];
      if (!funktionen.length) return;
      gezeigt++;
      const gruppeBox = el('div', null, 'auswahl-gruppe');
      const kopf = el('h3'); const bild = el('img'); bild.src = ikon(a); bild.alt = ''; kopf.appendChild(bild); kopf.appendChild(el('span', a.name));
      gruppeBox.appendChild(kopf);
      funktionen.forEach((f) => {
        const zeile = el('label', null, 'auswahl-zeile');
        const box = el('input', null, 'schalter'); box.type = 'checkbox'; box.setAttribute('role', 'switch');
        box.checked = (auswahlNeu[a.key] || []).includes(f);
        box.addEventListener('change', () => {
          const liste2 = new Set(auswahlNeu[a.key] || []);
          box.checked ? liste2.add(f) : liste2.delete(f);
          auswahlNeu[a.key] = [...liste2];
        });
        zeile.appendChild(el('span', f)); zeile.appendChild(box);
        gruppeBox.appendChild(zeile);
      });
      liste.appendChild(gruppeBox);
    });
    if (!gezeigt) liste.appendChild(el('p', 'Noch keine Funktionen. Sobald eine App ihre Funktionen in der Gruppe ablegt, erscheinen sie hier.', 'leise'));
  }
  $('auswahl-speichern').addEventListener('click', async () => {
    if (!cockpitDa) { meldung('Noch keine Verbindung. Bitte zuerst aktualisieren.', 'fehler'); return; }
    try {
      await speichern('cockpit', { auswahl: auswahlNeu, layouts: alleLayouts });
      auswahl = auswahlNeu;
      meldung('Gespeichert.', 'erfolg');
      reiter('heute');
    } catch (err) { meldung(err.message, 'fehler'); }
  });

  $('neu-laden').addEventListener('click', () => { vibrieren(8); starten(); });

  /* ---------- Mehr-Menü ---------- */
  function blattZu() { $('blatt-hg').hidden = true; }
  $('mehr-knopf').addEventListener('click', () => { $('blatt-hg').hidden = false; });
  $('blatt-zu').addEventListener('click', blattZu);
  $('blatt-hg').addEventListener('click', (e) => { if (e.target === $('blatt-hg')) blattZu(); });

  /* ---------- Atempause: eine Minute ruhig atmen (4 s ein, 2 s halten, 6 s aus, fünf Runden) ---------- */
  let pauseZeit = null;
  function pauseEnde() {
    clearTimeout(pauseZeit); pauseZeit = null;
    $('pause-hg').hidden = true; $('pause-kreis').className = 'pause-kreis';
  }
  $('pause-karte').addEventListener('click', () => pauseStart());
  function pauseStart() {
    blattZu(); $('suche-hg').hidden = true;
    const kreis = $('pause-kreis'), text = $('pause-text'), rest = $('pause-rest');
    $('pause-hg').hidden = false;
    let runde = 0;
    const phasen = [['ein', 'Einatmen', 4000], ['halten', 'Halten', 2000], ['aus', 'Ausatmen', 6000]];
    const schritt = (i) => {
      if (runde >= 5) { kreis.className = 'pause-kreis'; text.textContent = 'Gut gemacht.'; rest.textContent = ''; pauseZeit = setTimeout(pauseEnde, 2500); return; }
      const p = phasen[i];
      kreis.className = 'pause-kreis laeuft ' + p[0]; text.textContent = p[1];
      rest.textContent = 'Runde ' + (runde + 1) + ' von 5';
      if (i === 0) vibrieren(10);
      if (i === 2) runde++;
      pauseZeit = setTimeout(() => schritt((i + 1) % 3), p[2]);
    };
    kreis.className = 'pause-kreis'; text.textContent = 'Setz dich bequem hin'; rest.textContent = '';
    pauseZeit = setTimeout(() => { kreis.classList.add('laeuft'); schritt(0); }, 1800);
  }
  $('pause-start').addEventListener('click', pauseStart);
  lookSetzen(jsonLesen(LOOK_K, 'auto'));
  if (window.matchMedia) {
    const mq = matchMedia('(prefers-color-scheme: light)'), neu = () => lookSetzen(jsonLesen(LOOK_K, 'auto'));
    if (mq.addEventListener) mq.addEventListener('change', neu); else if (mq.addListener) mq.addListener(neu);   // älteres iPad
  }
  $('look-wahl').addEventListener('click', () => lookSetzen(LOOKS[(LOOKS.indexOf(jsonLesen(LOOK_K, 'auto')) + 1) % 3], true));
  const fokusText = () => { $('fokus-text').textContent = 'Fokus: ' + (fokusAn() ? 'An' : 'Aus'); };
  fokusText();
  $('fokus-wahl').addEventListener('click', () => { jsonMerken(FOKUS_K, !fokusAn()); fokusText(); heuteZeigen(); toast(fokusAn() ? 'Fokus an: nur ein Eintrag' : 'Fokus aus'); });
  $('pause-zu').addEventListener('click', pauseEnde);

  /* ---------- Heute teilen ---------- */
  async function heuteTeilen() {
    blattZu();
    const st = heuteStand();
    const datum = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    const zeile = (x) => (st.erl[eintragId(x)] !== undefined ? '✔ ' : '☐ ') + uhr(x.zeit) + ' ' + x.titel + ' (' + x.app.name + ')';
    const teile = st.faellig.map(zeile);
    if (!teile.length) { toast('Für heute ist nichts zu teilen.'); return; }
    const text = datum + '\n' + teile.join('\n');
    try {
      if (navigator.share) await navigator.share({ title: 'Heute', text });
      else { await navigator.clipboard.writeText(text); toast('Liste kopiert.'); }
    } catch (e) { /* abgebrochen */ }
  }
  $('heute-teilen').addEventListener('click', heuteTeilen);

  /* ---------- Suche und Befehle ---------- */
  let sucheErgebnisse = [];
  function sucheOffen(an) {
    $('suche-hg').hidden = !an;
    if (an) { $('suche-text').value = ''; sucheZeichnen(); setTimeout(() => $('suche-text').focus(), 60); }
  }
  function appOeffnen(a) { nutzen(a.key); window.open(a.url, '_blank', 'noopener'); }
  function sucheZeichnen() {
    const q = $('suche-text').value.trim().toLowerCase();
    const passt = (t) => !q || String(t || '').toLowerCase().includes(q);
    const symHaken = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/></svg>';
    const befehle = [
      { t: 'Aktualisieren', s: 'Daten neu laden', tun: () => starten() },
      { t: 'Zu Heute', s: 'Deine Übersicht', tun: () => reiter('heute') },
      { t: 'Alle Apps', s: 'Zum Dashboard', tun: () => reiter('dashboard') },
      { t: 'Heute einrichten', s: 'Funktionen wählen', tun: () => reiter('auswahl') },
      { t: 'Apps anordnen', s: 'Reihenfolge und Bereiche', tun: () => { reiter('dashboard'); if (!anordnen) $('anordnen').click(); } },
      { t: 'Atempause', s: 'Eine Minute ruhig atmen', tun: () => pauseStart() },
      { t: 'Heute teilen', s: 'Liste senden oder kopieren', tun: () => heuteTeilen() }
    ].filter((b) => passt(b.t) || passt(b.s));
    const apps = APPS.filter((a) => passt(a.name)).map((a) => ({ t: a.name, s: 'App öffnen', bild: ikon(a), tun: () => appOeffnen(a) }));
    const eintraege = q ? heuteEintraege().filter((x) => passt(x.titel) || passt(x.details)).slice(0, 6).map((x) => ({ t: x.titel, s: x.app.name + ' · ' + zeitText(x.zeit), bild: ikon(x.app), tun: () => appOeffnen(x.app) })) : [];
    sucheErgebnisse = [].concat(eintraege, apps, befehle);
    const l = $('suche-liste'); l.replaceChildren();
    const gruppe2 = (titel, arr, sym) => {
      if (!arr.length) return;
      l.appendChild(el('h2', titel));
      arr.forEach((r) => {
        const b = el('button', null, 'treffer' + (sucheErgebnisse[0] === r ? ' erster' : '')); b.type = 'button';
        if (r.bild) { const im = el('img'); im.src = r.bild; im.alt = ''; b.appendChild(im); } else { const sy = el('span', null, 'sym'); sy.innerHTML = sym; b.appendChild(sy); }
        const tx = el('span'); tx.appendChild(document.createTextNode(r.t)); tx.appendChild(el('small', r.s)); b.appendChild(tx);
        b.addEventListener('click', () => { sucheOffen(false); r.tun(); });
        l.appendChild(b);
      });
    };
    gruppe2('Einträge', eintraege); gruppe2('Apps', apps); gruppe2('Befehle', befehle, symHaken);
    if (!sucheErgebnisse.length) l.appendChild(el('p', 'Nichts gefunden.', 'leise'));
  }
  $('suche-knopf').addEventListener('click', () => sucheOffen(true));
  $('suche-zu').addEventListener('click', () => sucheOffen(false));
  $('suche-hg').addEventListener('click', (e) => { if (e.target === $('suche-hg')) sucheOffen(false); });
  $('suche-text').addEventListener('input', sucheZeichnen);
  $('suche-text').addEventListener('keydown', (e) => { if (e.key === 'Enter' && sucheErgebnisse[0]) { e.preventDefault(); const r = sucheErgebnisse[0]; sucheOffen(false); r.tun(); } if (e.key === 'Escape') sucheOffen(false); });
  document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !$('app').hidden) { e.preventDefault(); sucheOffen($('suche-hg').hidden); } });

  /* ---------- Ziehen zum Aktualisieren und stilles Nachladen ---------- */
  (function () {
    const z = $('zieh'); let y0 = null, zug = 0;
    const frei = () => !$('app').hidden && !anordnen && $('blatt-hg').hidden && $('suche-hg').hidden && $('pause-hg').hidden && window.scrollY <= 0;
    document.addEventListener('touchstart', (e) => { y0 = frei() ? e.touches[0].clientY : null; zug = 0; }, { passive: true });
    document.addEventListener('touchmove', (e) => {
      if (y0 === null) return;
      zug = e.touches[0].clientY - y0;
      if (zug > 8) { z.style.opacity = Math.min(1, zug / 80); z.style.transform = 'translateY(' + Math.min(zug / 2, 46) + 'px)'; }
    }, { passive: true });
    document.addEventListener('touchend', () => {
      if (y0 !== null && zug > 90) {
        z.classList.add('laeuft'); vibrieren(8);
        Promise.resolve(starten()).finally(() => { z.classList.remove('laeuft'); z.style.opacity = ''; z.style.transform = ''; });
      } else { z.style.opacity = ''; z.style.transform = ''; }
      y0 = null;
    });
  })();
  // Alle 5 Minuten leise nachladen, solange die App offen und sichtbar ist
  async function stillNachladen() {
    if (document.hidden || $('app').hidden || !gruppe || Date.now() - letzteLadung < 120000) return;
    try { await alleLaden(); kachelnZeigen(); if (aktuell === 'heute') heuteZeigen(); } catch (e) { /* ohne Netz: alter Stand bleibt */ }
  }
  setInterval(stillNachladen, 300000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { stillNachladen(); if (aktuell === 'heute' && !$('app').hidden) heuteZeigen(); } });

  /* ---------- Start ---------- */
  /* Sichtbarkeit (von Jarvis gesetzt, Tabelle app_sichtbarkeit): welche Apps diese Fassung zeigt.
     Ohne Eintrag oder ohne Tabelle bleibt es bei allen Apps. Lougenuss-Cockpit heißt in Jarvis „lougenuss“. */
  const SICHT_FELD = C.farben === 'user' ? 'user_cockpit' : 'lu_cockpit';
  let ALLE_APPS = null;
  const appId = (a) => (a.key === 'lougenusscockpit' ? 'lougenuss' : a.key);
  // Mit Registrierung zählt zusätzlich die Freischaltung des Kontos: ohne Freischaltung keine App.
  // Feste Konten (Pan, Tinkerbell, Altkonto) haben volle Freigabe, nur neue User-Konten brauchen die Freischaltung
  let VOLL = false;
  const freigegeben = (a) => !REG || VOLL || !!(FREI && FREI.has(appId(a)));
  async function sichtbarkeitAnwenden() {
    if (!ALLE_APPS) ALLE_APPS = APPS.slice();
    try {
      const r = await fetch(C.url + '/rest/v1/app_sichtbarkeit?select=app_id,' + SICHT_FELD, { cache: 'no-store', headers: { apikey: C.key } });
      if (!r.ok) throw new Error('Sichtbarkeit ' + r.status);
      const map = Object.fromEntries((await r.json()).map((z) => [z.app_id, z[SICHT_FELD]]));
      APPS = ALLE_APPS.filter((a) => { const id = appId(a); return (!(id in map) || map[id]) && freigegeben(a); });
    } catch (e) { APPS = ALLE_APPS.filter(freigegeben); }
  }

  /* Freigaben und Hinweise des Kontos (nur Registrierung). Ohne Netz gilt der letzte bekannte Stand. */
  function hinweiseZeigen(liste, tok) {
    const box = $('hinweise'); box.replaceChildren();
    liste.forEach((h) => box.appendChild(el('div', h.text, 'hinweis')));
    // Benachrichtigung auf dem Gerät (solange die App geöffnet wird); Push im Hintergrund braucht den Server-Schlüssel
    if ('Notification' in window && liste.length) {
      if (Notification.permission === 'granted') {
        navigator.serviceWorker.ready.then((reg) => liste.forEach((h) => reg.showNotification('Cockpit', { body: h.text, icon: 'icons/icon-192.png', tag: 'hinweis-' + h.id }))).catch(() => {});
      } else if (Notification.permission === 'default') {
        const k = el('button', 'Hinweise als Benachrichtigung erlauben', 'knopf zweit klein'); k.type = 'button';
        k.addEventListener('click', () => Notification.requestPermission().then(() => hinweiseZeigen(liste, tok)));
        box.appendChild(k);
      }
    }
    box.hidden = !box.children.length;
    if (liste.length) rpc('konto_hinweise_gelesen', {}, tok).catch(() => {});
  }
  async function freigabenLaden(tok) {
    const kopf = { apikey: C.key, Authorization: 'Bearer ' + tok };
    try {
      const [a, h, p] = await Promise.all([
        fetch(C.url + '/rest/v1/konto_apps?select=app_id', { cache: 'no-store', headers: kopf }),
        fetch(C.url + '/rest/v1/konto_hinweise?select=id,text&gelesen=eq.false&order=erstellt', { cache: 'no-store', headers: kopf }),
        fetch(C.url + '/rest/v1/profile?select=rolle', { cache: 'no-store', headers: kopf })
      ]);
      if (!a.ok || !p.ok) throw new Error('Freigaben ' + a.status + '/' + p.status);
      const ids = (await a.json()).map((z) => z.app_id);
      const rolle = ((await p.json())[0] || {}).rolle;
      VOLL = !!rolle && rolle !== 'user';
      localStorage.setItem(FREI_K, JSON.stringify({ ids, voll: VOLL }));
      FREI = new Set(ids);
      hinweiseZeigen(h.ok ? await h.json() : [], tok);
    } catch (e) {
      try {
        const z = JSON.parse(localStorage.getItem(FREI_K) || '{}');
        FREI = new Set(z.ids || []); VOLL = !!z.voll;
      } catch (e2) { FREI = new Set(); }
    }
  }

  let erstStart = true;
  async function starten() {
    if (erstStart) schnellstart();
    await sichtbarkeitAnwenden();
    if (OHNE_KONTO) {
      // Gast-Cockpit: Gruppencode aus dem Link (?code=…), sonst nur der Beitritt-Schirm
      const link = new URLSearchParams(location.search).get('code');
      if (!gruppe && link) { const c = link.trim().toUpperCase(); history.replaceState(null, '', location.pathname); await beitreten(c); return; }
      $('person').textContent = '';
    } else {
      // Mit Konto: der Account gehört zur Anmeldung und liegt in der Datenbank, nicht nur auf dem Gerät.
      const tok = await kontoToken();
      if (!tok) { zeige('konto'); return; }
      $('person').textContent = 'Angemeldet als ' + sitzungLesen().name;
      // Tinkerbell (Partner-Fassung): immer ihr Account, ohne Code. Mit Registrierung gehört der Account immer zur Anmeldung.
      // Das User-Cockpit ohne Registrierung nimmt den Account auf diesem Gerät.
      const vorher = gruppe;
      if (C.farben !== 'user' || REG) gruppe = null;
      if (REG) { await freigabenLaden(tok); await sichtbarkeitAnwenden(); }
      if (!gruppe) {
        try {
          const konto = await rpc('konto_gruppe', { p_name: REG ? sitzungLesen().name : C.gruppenName }, tok);
          if (konto && konto[0]) { gruppe = { id: konto[0].id, name: konto[0].name, code: konto[0].code }; gruppeSpeichern(gruppe); }
        } catch (err) {
          meldung(err.message, 'fehler');
          if (/^Keine Verbindung/.test(err.message)) gruppe = vorher;   // ohne Netz beim bisherigen Account bleiben
        }
      }
    }
    if (!gruppe) { zeige('gruppe'); return; }
    zeige('app');
    try {
      await alleLaden();
      kachelnZeigen();
      reiter(aktuell);   // wer schon gewechselt hat, bleibt dort
      erstStart = false;
    } catch (err) { meldung(err.message, 'fehler'); stand('Offline'); }
  }
  gruppe = gruppeLesen();
  starten();

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
