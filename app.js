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
    lougenusscockpit: ['Lieferungen', 'Neue Anfragen'],
    unterstuetzung: ['Offener Betrag'],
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

  /* ---------- Ansichten ---------- */
  function zeige(id) { ['konto', 'gruppe', 'app'].forEach((x) => { $(x).hidden = x !== id; }); }
  function reiter(name) {
    ['dashboard', 'heute', 'auswahl'].forEach((n) => { $(n).hidden = n !== name; });
    document.querySelectorAll('.reiter').forEach((b) => b.classList.toggle('aktiv', b.dataset.ansicht === name));
    if (name === 'heute') heuteZeigen();
    if (name === 'auswahl') auswahlZeigen();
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
    if (!r.ok) { localStorage.removeItem(SITZUNG); return null; }
    const t = await r.json();
    kontoSpeichern(t, s.name);
    return t.access_token;
  }
  $('konto-text').textContent = REG ? 'Melde dich an oder erstelle ein Konto. Apps schaltet Julius für dich frei.' : 'Anmelden als ' + C.anzeigename + '.';
  if (REG) {
    $('email').hidden = false; $('email-label').hidden = false; $('email').required = true; $('zu-reg').hidden = false;
    $('zu-reg').addEventListener('click', () => { $('konto-form').hidden = true; $('reg-form').hidden = false; $('konto-fehler').textContent = ''; });
    $('zu-login').addEventListener('click', () => { $('reg-form').hidden = true; $('konto-form').hidden = false; $('konto-fehler').textContent = ''; });
  }
  async function anmelden(email, passwort) {
    const r = await fetch(C.url + '/auth/v1/token?grant_type=password', {
      method: 'POST', cache: 'no-store',
      headers: { apikey: C.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: passwort })
    });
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
    localStorage.removeItem(SITZUNG);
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
    if (!confirm(WORTE.wort + ' wechseln? Die Daten bleiben in der Datenbank.')) return;
    gruppeSpeichern(null); gruppe = null; feeds = {}; auswahl = {};
    zeige('gruppe');
  });

  /* ---------- Daten laden ---------- */
  async function alleLaden() {
    stand('Lade …');
    const ergebnisse = await Promise.allSettled(APPS.map((a) => lesen(a.grp || a.key)));
    feeds = {};
    let fehler = 0;
    ergebnisse.forEach((r, i) => {
      if (r.status === 'fulfilled' && r.value) feeds[APPS[i].key] = { daten: r.value.daten, stand: r.value.stand };
      else if (r.status === 'rejected') fehler++;
    });
    const ausw = await lesen('cockpit').catch(() => null);
    auswahl = (ausw && ausw.daten && ausw.daten.auswahl) || {};
    alleLayouts = (ausw && ausw.daten && ausw.daten.layouts) || {};
    layout = alleLayouts[C.anzeigename] || (ausw && ausw.daten && ausw.daten.layout) || { reihe: [], bereiche: [], zu: {}, aus: [] };
    stand(fehler ? 'Stand unvollständig (' + fehler + ' Fehler)' : 'Stand: ' + new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }));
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
    alleLayouts[C.anzeigename] = layout;
    try { await speichern('cockpit', { auswahl, layouts: alleLayouts }); } catch (err) { meldung(err.message, 'fehler'); }
  }
  // Mit dem Finger ziehen (Griff „⠿ Ziehen“). Bleibt im eigenen Bereich.
  function ziehen(e, key) {
    e.preventDefault();
    const griff = e.currentTarget, karte = griff.closest('.kachel');
    griff.setPointerCapture(e.pointerId);
    karte.classList.add('zieht');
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
      const ordnung = [...document.querySelectorAll('#kacheln .kachel[data-key]')].map((x) => x.dataset.key);
      layout.reihe = [...ordnung, ...layout.reihe.filter((k) => !ordnung.includes(k))];
      layoutSpeichern();
    };
    griff.addEventListener('pointermove', bewegen);
    griff.addEventListener('pointerup', ende);
    griff.addEventListener('pointercancel', ende);
  }

  function verschieben(key, richtung) {
    // Tauscht innerhalb des eigenen Bereichs mit dem Nachbarn
    const gleich = layout.reihe.filter((k) => bereichVon(k) === bereichVon(key) && !layout.aus.includes(k));
    const i = gleich.indexOf(key), j = gleich[i + richtung];
    if (j === undefined) return;
    const a = layout.reihe.indexOf(key), b = layout.reihe.indexOf(j);
    [layout.reihe[a], layout.reihe[b]] = [layout.reihe[b], layout.reihe[a]];
    layoutSpeichern(); kachelnZeigen();
  }

  function kachelnZeigen() {
    layoutAufraeumen();
    $('gruppen-titel').textContent = gruppe ? gruppe.name : 'Cockpit';
    const k = $('kacheln'); k.replaceChildren();

    const kachel = (a) => {
      const f = feeds[a.key];
      const karte = el(anordnen ? 'div' : 'a', null, 'karte kachel');
      karte.dataset.key = a.key;
      karte.style.setProperty('--c', a.c || 'var(--akzent)');
      if (!anordnen) { karte.href = a.url; karte.target = '_blank'; karte.rel = 'noopener'; }
      const bild = el('img'); bild.src = ikon(a); bild.alt = ''; bild.width = 52; bild.height = 52; bild.loading = 'lazy';
      karte.appendChild(bild);
      karte.appendChild(el('div', a.name, 'kachel-name'));
      karte.appendChild(el('div', f ? 'Daten vorhanden' : 'Noch keine Daten', 'leise'));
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

    const sichtbar = layout.reihe.filter((key) => !layout.aus.includes(key));
    layout.bereiche.forEach((b) => abschnitt(b.name, sichtbar.filter((key) => bereichVon(key) === b.id), b.id));
    abschnitt(layout.bereiche.length ? 'Ohne Bereich' : 'Alle Apps', sichtbar.filter((key) => !bereichVon(key)), null);

    if (REG && !APPS.length) k.appendChild(el('p', 'Noch keine Apps freigeschaltet. Julius schaltet sie für dich frei, du bekommst dann einen Hinweis.', 'leise'));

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

  function heuteZeigen() {
    const liste = $('heute-liste'); liste.replaceChildren();
    const eintraege = [];
    APPS.forEach((a) => {
      const gewaehlt = auswahl[a.key] || [];
      const heute = (feeds[a.key] && feeds[a.key].daten && feeds[a.key].daten.heute) || [];
      heute.forEach((x) => { if (gewaehlt.includes(x.funktion)) eintraege.push({ ...x, app: a }); });
    });
    eintraege.sort((x, y) => new Date(x.zeit) - new Date(y.zeit));
    if (!eintraege.length) { liste.appendChild(el('p', 'Noch nichts ausgewählt oder keine Einträge. Wähle unter „Heute einrichten“ aus.', 'leise')); return; }
    eintraege.forEach((x) => {
      const karte = el('a', null, 'karte heute-karte');
      karte.href = x.app.url; karte.target = '_blank'; karte.rel = 'noopener';
      karte.appendChild(el('div', x.app.name + ' · ' + x.funktion, 'leise'));
      karte.appendChild(el('div', x.titel, 'heute-titel'));
      karte.appendChild(el('div', zeitText(x.zeit), 'leise'));
      if (x.details) karte.appendChild(el('div', x.details, 'leise'));
      liste.appendChild(karte);
    });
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
      liste.appendChild(el('h3', a.name));
      funktionen.forEach((f) => {
        const zeile = el('label', null, 'auswahl-zeile');
        const box = el('input'); box.type = 'checkbox';
        box.checked = (auswahlNeu[a.key] || []).includes(f);
        box.addEventListener('change', () => {
          const liste2 = new Set(auswahlNeu[a.key] || []);
          box.checked ? liste2.add(f) : liste2.delete(f);
          auswahlNeu[a.key] = [...liste2];
        });
        zeile.appendChild(box); zeile.appendChild(el('span', f));
        liste.appendChild(zeile);
      });
    });
    if (!gezeigt) liste.appendChild(el('p', 'Noch keine Funktionen. Sobald eine App ihre Funktionen in der Gruppe ablegt, erscheinen sie hier.', 'leise'));
  }
  $('auswahl-speichern').addEventListener('click', async () => {
    try {
      await speichern('cockpit', { auswahl: auswahlNeu, layouts: alleLayouts });
      auswahl = auswahlNeu;
      meldung('Gespeichert.', 'erfolg');
    } catch (err) { meldung(err.message, 'fehler'); }
  });

  $('neu-laden').addEventListener('click', () => starten());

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

  async function starten() {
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
      if (C.farben !== 'user' || REG) gruppe = null;
      if (REG) { await freigabenLaden(tok); await sichtbarkeitAnwenden(); }
      if (!gruppe) {
        try {
          const konto = await rpc('konto_gruppe', { p_name: REG ? sitzungLesen().name : C.gruppenName }, tok);
          if (konto && konto[0]) { gruppe = { id: konto[0].id, name: konto[0].name, code: konto[0].code }; gruppeSpeichern(gruppe); }
        } catch (err) { meldung(err.message, 'fehler'); }
      }
    }
    if (!gruppe) { zeige('gruppe'); return; }
    zeige('app');
    try {
      await alleLaden();
      kachelnZeigen();
      reiter('heute');
    } catch (err) { meldung(err.message, 'fehler'); stand('Offline'); }
  }
  gruppe = gruppeLesen();
  starten();

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
