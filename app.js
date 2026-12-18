/* Cockpit: Dashboard aller Apps, Heute-Übersicht und Funktionswahl.
   Ohne Konto: Wer den Gruppencode hat, sieht die Daten dieser Gruppe (Datenbank-Funktionen grp_*).
   Vertrag für Apps: Jede App legt unter ihrem Namen in der Gruppe ab:
     { funktionen: ["Termine", ...], heute: [{ funktion, titel, zeit (ISO), details }] }
   Die Auswahl liegt unter dem Namen „cockpit“ in derselben Gruppe. */
(function () {
  'use strict';
  const C = window.JC_CONFIG;
  const $ = (id) => document.getElementById(id);
  const SCHLUESSEL = 'cockpit.gruppe';
  const SITZUNG = 'cockpit.sitzung';
  const DOMAIN = '@haushalt.local';
  document.body.dataset.farben = C.farben || 'user';

  // Alle Apps mit eigener Seite (Dashboard). Jarvis bleibt Julius' eigene Oberfläche.
  const APPS = [
    { key: 'anouk', name: 'Anouk-App', url: 'https://wildner-visuals.github.io/anouk-app/' },
    { key: 'bucketshot', name: 'Bucket-Shot', url: 'https://wildner-visuals.github.io/bucket-shot/' },
    { key: 'bugoutbag', name: 'Bug-Out-Bag', url: 'https://wildner-visuals.github.io/bug-out-bag/' },
    { key: 'finanzrechner', name: 'Finanzrechner', url: 'https://wildner-visuals.github.io/finanzrechner/' },
    { key: 'fuerdich', name: 'Für dich', url: 'https://wildner-visuals.github.io/fuer-dich/' },
    { key: 'habit', name: 'Habit-Tracker', url: 'https://wildner-visuals.github.io/habit-tracker/' },
    { key: 'haus', name: 'Haus-Cockpit', url: 'https://wildner-visuals.github.io/haus-cockpit/' },
    { key: 'kochbuch', name: 'Kochbuch', url: 'https://wildner-visuals.github.io/kochbuch-app/' },
    { key: 'lager', name: 'Lager', url: 'https://wildner-visuals.github.io/lager/' },
    { key: 'levelirl', name: 'Level IRL', url: 'https://wildner-visuals.github.io/level-irl/' },
    { key: 'lougenuss', name: 'Lougenuss', url: 'https://wildner-visuals.github.io/lougenuss/' },
    { key: 'lougenusscockpit', name: 'Lougenuss-Cockpit', url: 'https://wildner-visuals.github.io/lougenuss-cockpit/' },
    { key: 'rauchfrei', name: 'Rauchfrei', url: 'https://wildner-visuals.github.io/rauchfrei/' },
    { key: 'todo', name: 'To-Do', url: 'https://wildner-visuals.github.io/to-do-app/' },
    { key: 'unterstuetzung', name: 'Unterstützung', url: 'https://wildner-visuals.github.io/unterstuetzung/' },
    { key: 'vergissmeinnicht', name: 'Vergissmeinnicht', url: 'https://wildner-visuals.github.io/vergissmeinnicht/' },
    { key: 'wochenbild', name: 'Wochenbild', url: 'https://wildner-visuals.github.io/wochenbild/' }
  ];

  let gruppe = null;          // { id, name, code }
  let auswahl = {};           // { appKey: [funktion, ...] }
  let feeds = {};             // { appKey: { funktionen, heute, stand } }

  /* ---------- Speicher auf dem Gerät ---------- */
  function gruppeLesen() { try { return JSON.parse(localStorage.getItem(SCHLUESSEL) || 'null'); } catch (e) { return null; } }
  function gruppeSpeichern(g) { if (g) localStorage.setItem(SCHLUESSEL, JSON.stringify(g)); else localStorage.removeItem(SCHLUESSEL); }

  /* ---------- Datenbank (nur Gruppenfunktionen, kein Konto) ---------- */
  async function rpc(fn, body) {
    let r;
    try {
      r = await fetch(C.url + '/rest/v1/rpc/' + fn, {
        method: 'POST', cache: 'no-store',
        headers: { apikey: C.key, 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
    } catch (e) { throw new Error('Keine Verbindung. Du siehst den letzten Stand.'); }
    if (!r.ok) {
      let text = '';
      try { text = (await r.json()).message || ''; } catch (e) { /* ohne Text */ }
      throw new Error(/unbekannt/i.test(text) ? 'Gruppencode unbekannt.' : 'Serverfehler ' + r.status);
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
  document.querySelectorAll('.reiter').forEach((b) => b.addEventListener('click', () => reiter(b.dataset.ansicht)));

  /* ---------- Konto (Anmeldung als Person) ---------- */
  // Auf diesem Gerät merkt sich die App nur den Namen. Das Passwort wird bei Supabase geprüft.
  function sitzungLesen() { try { return JSON.parse(localStorage.getItem(SITZUNG) || 'null'); } catch (e) { return null; } }
  $('konto-text').textContent = 'Anmelden als ' + C.anzeigename + '.';
  $('konto-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('konto-fehler').textContent = '';
    try {
      const r = await fetch(C.url + '/auth/v1/token?grant_type=password', {
        method: 'POST', cache: 'no-store',
        headers: { apikey: C.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: C.konto + DOMAIN, password: $('passwort').value })
      });
      if (!r.ok) throw new Error(r.status === 400 ? 'Passwort stimmt nicht.' : 'Anmeldung fehlgeschlagen (' + r.status + ').');
      localStorage.setItem(SITZUNG, JSON.stringify({ name: C.anzeigename }));
      $('passwort').value = '';
      starten();
    } catch (err) { $('konto-fehler').textContent = err.message; }
  });
  $('abmelden').addEventListener('click', () => {
    localStorage.removeItem(SITZUNG);
    gruppe = null; feeds = {}; auswahl = {};
    zeige('konto');
  });

  /* ---------- Gruppe ---------- */
  function gruppeFehler(t) { $('gruppe-fehler').textContent = t || ''; }
  $('beitritt-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = $('code').value.trim().toUpperCase();
    gruppeFehler('');
    try {
      const treffer = await rpc('grp_beitreten', { p_code: code });
      if (!treffer || !treffer[0]) throw new Error('Gruppencode unbekannt.');
      gruppe = { id: treffer[0].id, name: treffer[0].name, code };
      gruppeSpeichern(gruppe);
      starten();
    } catch (err) { gruppeFehler(err.message); }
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
      meldung('Gruppe angelegt. Code: ' + gruppe.code + ' (den Code an andere weitergeben)', 'erfolg');
      starten();
    } catch (err) { gruppeFehler(err.message); }
  });
  $('gruppe-wechseln').addEventListener('click', () => {
    if (!confirm('Gruppe wechseln? Die Daten bleiben in der Datenbank.')) return;
    gruppeSpeichern(null); gruppe = null; feeds = {}; auswahl = {};
    zeige('gruppe');
  });

  /* ---------- Daten laden ---------- */
  async function alleLaden() {
    stand('Lade …');
    const ergebnisse = await Promise.allSettled(APPS.map((a) => lesen(a.key)));
    feeds = {};
    let fehler = 0;
    ergebnisse.forEach((r, i) => {
      if (r.status === 'fulfilled' && r.value) feeds[APPS[i].key] = { daten: r.value.daten, stand: r.value.stand };
      else if (r.status === 'rejected') fehler++;
    });
    const ausw = await lesen('cockpit').catch(() => null);
    auswahl = (ausw && ausw.daten && ausw.daten.auswahl) || {};
    stand(fehler ? 'Stand unvollständig (' + fehler + ' Fehler)' : 'Stand: ' + new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }));
  }

  function kachelnZeigen() {
    const k = $('kacheln'); k.replaceChildren();
    APPS.forEach((a) => {
      const f = feeds[a.key];
      const karte = el('a', null, 'karte kachel');
      karte.href = a.url; karte.target = '_blank'; karte.rel = 'noopener';
      karte.appendChild(el('div', a.name, 'kachel-name'));
      karte.appendChild(el('div', f ? 'Daten vorhanden' : 'Noch keine Daten', 'leise'));
      k.appendChild(karte);
    });
    $('gruppen-titel').textContent = gruppe ? gruppe.name : 'Cockpit';
  }

  function heuteZeigen() {
    const liste = $('heute-liste'); liste.replaceChildren();
    const eintraege = [];
    APPS.forEach((a) => {
      const gewaehlt = auswahl[a.key] || [];
      const heute = (feeds[a.key] && feeds[a.key].daten && feeds[a.key].daten.heute) || [];
      heute.forEach((x) => { if (gewaehlt.includes(x.funktion)) eintraege.push({ ...x, app: a }); });
    });
    eintraege.sort((x, y) => new Date(x.zeit) - new Date(y.zeit));
    if (!eintraege.length) { liste.appendChild(el('p', 'Noch nichts ausgewählt oder keine Einträge. Wähle unter „Funktionen“ aus.', 'leise')); return; }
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
      const funktionen = (feeds[a.key] && feeds[a.key].daten && feeds[a.key].daten.funktionen) || [];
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
      await speichern('cockpit', { auswahl: auswahlNeu });
      auswahl = auswahlNeu;
      meldung('Gespeichert.', 'erfolg');
    } catch (err) { meldung(err.message, 'fehler'); }
  });

  $('neu-laden').addEventListener('click', () => starten());

  /* ---------- Start ---------- */
  async function starten() {
    if (!sitzungLesen()) { zeige('konto'); return; }
    $('person').textContent = 'Angemeldet als ' + sitzungLesen().name;
    if (!gruppe && C.farben === 'user') {
      // Julius' Fassung: eigene Gruppe für sich selbst, beim ersten Start angelegt
      try {
        const neu = await rpc('grp_create', { p_name: C.gruppenName });
        if (neu && neu[0]) { gruppe = { id: neu[0].id, name: neu[0].name, code: neu[0].code }; gruppeSpeichern(gruppe); }
      } catch (err) { meldung(err.message, 'fehler'); }
    }
    if (!gruppe) { zeige('gruppe'); return; }
    zeige('app');
    try {
      await alleLaden();
      kachelnZeigen();
      heuteZeigen();
    } catch (err) { meldung(err.message, 'fehler'); stand('Offline'); }
  }
  gruppe = gruppeLesen();
  starten();

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
