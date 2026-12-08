/* Botkraft – Kundenbereich */
(() => {
  'use strict';
  const API = (window.BOTKRAFT_API || 'https://tamim-chatbot-proxy-1.onrender.com').replace(/\/$/, '');
  const KEY = 'bk_session';
  const COLORS = { teal: 'Türkis', green: 'Grün', blue: 'Blau', violet: 'Lila', orange: 'Orange', rose: 'Rosa' };
  const root = document.getElementById('konto');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const store = { get: () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
    set: v => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) {} } };
  let session = store.get();
  let me = null;
  const ui = {}; // aktiver Tab je Bot

  async function api(path, opts = {}) {
    let res;
    try {
      res = await fetch(API + path, { ...opts, headers: { 'Content-Type': 'application/json', ...(session ? { Authorization: 'Bearer ' + session } : {}), ...(opts.headers || {}) } });
    } catch (e) { throw new Error('Der Server wacht gerade auf. Bitte in 30 Sekunden noch einmal versuchen.'); }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) { session = null; store.set(null); showLogin('Bitte melde dich neu an.'); throw new Error('abgemeldet'); }
    if (!res.ok) throw new Error(data.error || 'Das hat leider nicht geklappt.');
    return data;
  }

  // ---------------------------------------------------------------- Anmelden
  function showLogin(note, prefix = '') {
    root.innerHTML = prefix + `<div class="k-card" style="max-width:560px">
      <h2 style="font-size:1.8rem;margin-bottom:10px">Anmelden</h2>
      <p class="muted" style="margin-bottom:22px">${esc(note || 'Gib die E-Mail-Adresse ein, mit der du deinen Bot angelegt hast. Wir schicken dir einen Anmelde-Link.')}</p>
      <form id="loginForm" class="fields" novalidate>
        <div class="field"><label for="l-mail">E-Mail</label><input id="l-mail" type="email" required autocomplete="email"></div>
        <button class="btn btn-primary" type="submit">Anmelde-Link schicken</button>
        <p class="form-status" id="loginStatus" role="status"></p>
      </form>
      <p class="help-alt">Noch keinen Bot? <a href="/bauen/">Jetzt in 2 Minuten bauen</a></p></div>`;
    document.getElementById('loginForm').addEventListener('submit', async e => {
      e.preventDefault();
      const st = document.getElementById('loginStatus'); const email = document.getElementById('l-mail').value.trim();
      const btn = e.target.querySelector('button'); btn.disabled = true;
      try {
        await api('/auth/login', { method: 'POST', body: JSON.stringify({ email }) });
        st.textContent = 'Wenn zu dieser Adresse ein Bot gehört, ist der Link jetzt unterwegs. Schau auch im Spam-Ordner nach.'; st.className = 'form-status ok';
      } catch (err) { if (err.message !== 'abgemeldet') { st.textContent = err.message; st.className = 'form-status err'; } }
      btn.disabled = false;
    });
  }

  // ---------------------------------------------------------------- Uebersicht
  const PLAN = { monat: 'Monatlich', jahr: 'Jährlich', einmal: 'Einmalig' };
  function statusBadge(b) {
    if (b.status === 'pending_payment') return '<span class="badge warn">Zahlung offen</span>';
    if (b.availability === 'ok' && b.status === 'active') return `<span class="badge">Aktiv${b.plan ? ' · ' + PLAN[b.plan] : ''}</span>`;
    if (b.availability === 'ok') {
      const days = Math.max(0, Math.ceil((new Date(b.trialEnds) - Date.now()) / 864e5));
      return `<span class="badge">Testphase · noch ${days} ${days === 1 ? 'Tag' : 'Tage'}</span>`;
    }
    if (b.availability === 'abgelaufen') return '<span class="badge warn">Testphase abgelaufen</span>';
    if (b.availability === 'pending') return '<span class="badge warn">E-Mail noch nicht bestätigt</span>';
    return '<span class="badge off">Pausiert</span>';
  }

  function render() {
    if (!me) return;
    root.innerHTML = `<div class="k-head"><p class="muted">Angemeldet als <strong style="color:var(--text)">${esc(me.email)}</strong></p>
      <div class="k-actions"><a class="btn btn-ghost btn-sm" href="/bauen/">+ Weiteren Bot bauen</a><button class="btn btn-ghost btn-sm" id="logout">Abmelden</button></div></div>`
      + (me.bots.length ? me.bots.map(card).join('') : `<div class="k-card"><h2 style="font-size:1.6rem;margin-bottom:10px">Noch kein Bot</h2><p class="muted" style="margin-bottom:18px">Bau dir im Baukasten deinen ersten Bot.</p><a class="btn btn-primary" href="/bauen/">Zum Baukasten</a></div>`);
    document.getElementById('logout').onclick = () => { session = null; store.set(null); me = null; showLogin('Du bist abgemeldet.'); };
    me.bots.forEach(b => bindCard(b));
  }

  const TABS = [['einbauen', 'Einbauen'], ['einstellungen', 'Einstellungen'], ['anfragen', 'Anfragen'], ['testen', 'Testen'], ['abo', 'Abo & Kündigung']];

  function card(b) {
    const tab = ui[b.id] || 'einbauen';
    return `<section class="k-card" id="bot-${esc(b.id)}">
      <div class="k-head"><h2>${esc(b.config.name)}</h2>${statusBadge(b)}</div>
      <div class="tabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}" class="${tab === k ? 'on' : ''}" aria-selected="${tab === k}">${l}</button>`).join('')}</div>
      <div class="tab-body">${tabBody(b, tab)}</div></section>`;
  }

  function tabBody(b, tab) {
    if (tab === 'einbauen') return `
      <p style="margin-bottom:14px">Kopiere diese Zeile und füge sie auf deiner Website ein, am besten ganz unten vor <code>&lt;/body&gt;</code>. Der Bot erscheint dann unten rechts. Er funktioniert nur auf <strong>${esc(b.website)}</strong>.</p>
      <div class="codebox"><div class="code" id="code-${esc(b.id)}">${esc(b.embed)}</div><button class="btn btn-primary btn-sm" data-copy>Kopieren</button></div>
      <div class="howto" style="margin-top:20px">
        <details><summary>WordPress</summary><ol><li>Im WordPress-Menü auf <b>Plugins → Installieren</b>, nach „WPCode“ suchen und aktivieren.</li><li><b>Code Snippets → Header &amp; Footer</b> öffnen.</li><li>Die Zeile ins Feld <b>Footer</b> einfügen und speichern.</li></ol></details>
        <details><summary>Wix</summary><ol><li><b>Einstellungen → Benutzerdefinierter Code</b> (unter „Erweitert“).</li><li><b>+ Code hinzufügen</b>, Zeile einfügen.</li><li>„Alle Seiten“ und „Body – Ende“ wählen, anwenden.</li></ol></details>
        <details><summary>Jimdo</summary><ol><li><b>Einstellungen → Header bearbeiten</b> (bei Jimdo Creator) bzw. <b>Website → Einstellungen → Eigener Code</b>.</li><li>Zeile einfügen und speichern.</li></ol></details>
        <details><summary>Squarespace</summary><ol><li><b>Einstellungen → Erweitert → Code-Injektion</b>.</li><li>Zeile ins Feld <b>Footer</b> einfügen und speichern.</li></ol></details>
        <details><summary>Shopify</summary><ol><li><b>Onlineshop → Themes → … → Code bearbeiten</b>.</li><li>Datei <b>theme.liquid</b> öffnen, Zeile direkt vor <code>&lt;/body&gt;</code> einfügen, speichern.</li></ol></details>
        <details><summary>Eigene Website / Webdesigner</summary><ol><li>Schick die Zeile an deinen Webdesigner: Sie muss auf allen Seiten vor <code>&lt;/body&gt;</code> stehen.</li><li>Bei Next.js: <code>&lt;Script src="…" data-bot="…" strategy="afterInteractive" /&gt;</code> im Layout.</li></ol></details>
        <details><summary>Datenschutzerklärung ergänzen</summary><p class="muted" style="margin-bottom:14px">Füge sinngemäß diesen Absatz in deine Datenschutzerklärung ein:</p><div class="code" style="white-space:pre-wrap;margin-bottom:16px">Auf unserer Website bieten wir einen Chat-Assistenten an, der Fragen automatisch mithilfe künstlicher Intelligenz beantwortet. Betrieben wird er in unserem Auftrag von Botkraft (Tamim Raschidi, Hamburg). Ihre Nachrichten werden zur Beantwortung an Botkraft und dessen Dienstleister übermittelt. Bitten Sie im Chat um einen Rückruf oder Termin, erhalten wir Ihre Angaben per E-Mail. Mit Botkraft besteht ein Vertrag zur Auftragsverarbeitung. Bitte geben Sie im Chat keine sensiblen Daten ein.</div></details>
      </div>`;

    if (tab === 'einstellungen') {
      const c = b.config, f = c.features || {};
      return `<form class="fields" data-settings novalidate>
        <div class="two"><div class="field"><label>Name des Betriebs</label><input name="name" value="${esc(c.name)}" required></div>
          <div class="field"><label>Website <span>(nur hier läuft der Bot)</span></label><input name="website" value="${esc(b.website)}" required></div></div>
        <div class="two"><div class="field"><label>Adresse / Gebiet</label><input name="ort" value="${esc(c.ort)}"></div>
          <div class="field"><label>Öffnungszeiten</label><input name="zeiten" value="${esc(c.zeiten)}"></div></div>
        <div class="two"><div class="field"><label>Telefon <span>(nennt der Bot bei Bedarf)</span></label><input name="telefon" value="${esc(c.telefon)}"></div>
          <div class="field"><label>E-Mail für Anfragen <span>(leer = deine Login-Adresse)</span></label><input name="leadEmail" type="email" value="${esc(c.leadEmail)}" placeholder="${esc(me.email)}"></div></div>
        <div class="field"><label>Leistungen &amp; Preise</label><div data-svcs>${(c.services || []).map(svcRow).join('')}</div>
          <button type="button" class="add" data-addsvc>+ Leistung hinzufügen</button></div>
        <div class="field"><label>Weitere Infos für den Bot <span>(z. B. Parken, Zahlungsarten, häufige Fragen)</span></label><textarea name="extra" rows="5" placeholder="Parkplätze im Hof. Kartenzahlung möglich. Hunde willkommen.">${esc(c.extra)}</textarea></div>
        <div class="field"><label>Was soll der Bot können?</label><div class="checks">
          <label><input type="checkbox" name="termine" ${f.termine ? 'checked' : ''}> Terminwünsche aufnehmen</label>
          <label><input type="checkbox" name="rueckruf" ${f.rueckruf ? 'checked' : ''}> Rückrufwünsche aufnehmen</label>
          <label><input type="checkbox" name="sprachen" ${f.sprachen ? 'checked' : ''}> In der Sprache des Kunden antworten</label>
          <label><input type="checkbox" name="link" ${f.link ? 'checked' : ''}> Auf meine Online-Buchung verlinken</label></div>
          <input name="buchungslink" value="${esc(c.buchungslink)}" placeholder="https://… (Link zur Online-Buchung)" style="margin-top:10px"></div>
        <div class="two"><div class="field"><label>Ansprache</label><select name="du"><option value="1" ${c.du ? 'selected' : ''}>Du</option><option value="0" ${c.du ? '' : 'selected'}>Sie</option></select></div>
          <div class="field"><label>Farbe</label><select name="farbe">${Object.entries(COLORS).map(([k, l]) => `<option value="${k}" ${c.farbe === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
        <div class="two"><div class="field"><label>Name des Bots <span>(optional)</span></label><input name="botname" value="${esc(c.botname)}"></div>
          <div class="field"><label>Begrüßung <span>(leer = Standard)</span></label><input name="begruessung" value="${esc(c.begruessung)}"></div></div>
        <div class="k-actions"><button class="btn btn-primary" type="submit">Speichern</button><p class="form-status" role="status"></p></div>
      </form>`;
    }

    if (tab === 'anfragen') return `<div data-leads><p class="muted">Lädt …</p></div>`;

    if (tab === 'testen') return `<p style="margin-bottom:18px">Teste deinen Bot hier mit echten Fragen. Er antwortet genau wie später auf deiner Website. Anfragen, die du hier abschickst, landen wirklich in deinem Postfach.</p>
      ${b.availability === 'ok' ? `<button class="btn btn-primary" data-test>Bot hier öffnen</button>` : '<p class="muted">Der Bot ist gerade nicht aktiv.</p>'}`;

    if (tab === 'abo') return `
      ${b.hasBilling ? `<p style="margin-bottom:18px">${b.status === 'active' ? 'Dein Paket ist aktiv. Danke! 🙌' : 'Dein Abo ist beendet, der Bot ist pausiert.'} Rechnungen, Zahlungsart und Kündigung verwaltest du hier:</p>
        <button class="btn btn-primary" data-portal>Abo &amp; Rechnungen verwalten</button><p class="form-status" data-portal-st role="status"></p>`
      : b.status === 'active' ? '<p style="margin-bottom:18px">Dein Bot ist aktiv. Danke! 🙌</p>'
        : `<p style="margin-bottom:18px">${b.availability === 'abgelaufen' ? 'Deine Testphase ist abgelaufen. Der Bot ist pausiert, bis du ein Abo abschließt.' : 'Du testest gerade kostenlos. Damit dein Bot danach weiterläuft, schließ ein Abo ab: 49 € im Monat, monatlich kündbar.'}</p>
           ${b.payLink ? `<a class="btn btn-primary" href="${esc(b.payLink)}" target="_blank" rel="noopener">Abo abschließen</a>` : '<a class="btn btn-primary" href="/kontakt/?paket=start">Abo anfragen</a>'}`}
      <div class="divider" style="margin:30px 0"></div>
      <h3 style="font-size:1.2rem;margin-bottom:8px">Bot löschen</h3>
      <p class="muted" style="margin-bottom:14px">Der Bot hört sofort auf zu antworten. Alle Einstellungen und gespeicherten Anfragen werden gelöscht.</p>
      <div data-del-area><button class="btn btn-ghost danger" data-del>Bot löschen</button></div>`;
    return '';
  }

  const svcRow = s => `<div class="svc-edit"><input value="${esc(s[0])}" placeholder="Leistung" aria-label="Leistung"><input value="${esc(s[1])}" placeholder="Preis" aria-label="Preis"><button type="button" data-rmsvc aria-label="Entfernen">×</button></div>`;

  function bindCard(b) {
    const el = document.getElementById('bot-' + b.id);
    if (!el) return;
    el.querySelectorAll('[data-tab]').forEach(t => t.onclick = () => { ui[b.id] = t.dataset.tab; el.outerHTML = card(b); bindCard(b); });
    const copy = el.querySelector('[data-copy]');
    if (copy) copy.onclick = async () => {
      try { await navigator.clipboard.writeText(b.embed); copy.textContent = 'Kopiert ✓'; }
      catch (e) { const r = document.createRange(); r.selectNodeContents(el.querySelector('.code')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); copy.textContent = 'Markiert – Strg+C'; }
      setTimeout(() => { copy.textContent = 'Kopieren'; }, 2500);
    };
    const form = el.querySelector('[data-settings]');
    if (form) {
      form.querySelector('[data-addsvc]').onclick = () => form.querySelector('[data-svcs]').insertAdjacentHTML('beforeend', svcRow(['', '']));
      form.addEventListener('click', e => { const r = e.target.closest('[data-rmsvc]'); if (r) r.parentElement.remove(); });
      form.addEventListener('submit', async e => {
        e.preventDefault();
        const st = form.querySelector('.form-status'); const btn = form.querySelector('button[type=submit]');
        const v = n => form.elements[n].value.trim(); const ch = n => form.elements[n].checked;
        const config = {
          branche: b.config.branche, name: v('name'), ort: v('ort'), zeiten: v('zeiten'), telefon: v('telefon'), leadEmail: v('leadEmail'),
          services: [...form.querySelectorAll('.svc-edit')].map(r => [r.children[0].value.trim(), r.children[1].value.trim()]).filter(s => s[0]),
          extra: form.elements.extra.value.trim(),
          features: { termine: ch('termine'), rueckruf: ch('rueckruf'), sprachen: ch('sprachen'), link: ch('link') },
          buchungslink: v('buchungslink'), du: v('du') === '1', farbe: v('farbe'), botname: v('botname'), begruessung: v('begruessung')
        };
        btn.disabled = true; st.className = 'form-status';
        try {
          const r = await api('/me/bots/' + encodeURIComponent(b.id), { method: 'PUT', body: JSON.stringify({ config, website: v('website') }) });
          Object.assign(b, r.bot);
          st.textContent = 'Gespeichert ✓ Dein Bot nutzt die neuen Infos ab sofort.'; st.className = 'form-status ok';
          el.querySelector('.k-head h2').textContent = b.config.name;
        } catch (err) { if (err.message !== 'abgemeldet') { st.textContent = err.message; st.className = 'form-status err'; } }
        btn.disabled = false;
      });
    }
    const leads = el.querySelector('[data-leads]');
    if (leads) api('/me/bots/' + encodeURIComponent(b.id) + '/leads').then(d => {
      const ART = { termin: 'Terminanfrage', rueckruf: 'Rückrufbitte', frage: 'Frage', projektanfrage: 'Projektanfrage', bewerbung: 'Bewerbung' };
      leads.innerHTML = d.leads.length ? d.leads.map(l => `<div class="lead-item"><small>${new Date(l.created_at).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })} · ${esc(ART[l.data.art] || 'Anfrage')}</small>
        <p><strong>${esc(l.data.name || '–')}</strong> · ${esc(l.data.kontakt || '–')}</p><p>${esc(l.data.wunsch || '')}</p>${l.data.zusammenfassung ? `<p class="muted">${esc(l.data.zusammenfassung)}</p>` : ''}</div>`).join('')
        + '<p class="muted" style="font-size:.85rem;margin-top:12px">Anfragen werden nach 90 Tagen automatisch gelöscht.</p>'
        : '<p class="muted">Noch keine Anfragen. Sobald ein Kunde über den Bot einen Termin oder Rückruf anfragt, steht er hier und du bekommst eine E-Mail.</p>';
    }).catch(err => { if (err.message !== 'abgemeldet') leads.innerHTML = `<p class="form-status err" style="display:block">${esc(err.message)}</p>`; });
    const test = el.querySelector('[data-test]');
    if (test) test.onclick = () => {
      if (window.__botkraftLoaded && window.__botkraftTest !== b.id) { location.href = `/konto/?test=${encodeURIComponent(b.id)}`; return; }
      if (window.Botkraft && window.__botkraftTest === b.id) { window.Botkraft.open(); return; }
      loadTestBot(b.id, true);
    };
    const portal = el.querySelector('[data-portal]');
    if (portal) portal.onclick = async () => {
      portal.disabled = true;
      try { const r = await api('/me/billing/' + encodeURIComponent(b.id), { method: 'POST' }); location.href = r.url; }
      catch (err) { if (err.message !== 'abgemeldet') { const st = el.querySelector('[data-portal-st]'); st.textContent = err.message; st.className = 'form-status err'; } portal.disabled = false; }
    };
    const del = el.querySelector('[data-del]');
    if (del) del.onclick = () => {
      const area = el.querySelector('[data-del-area]');
      area.innerHTML = `<p style="margin-bottom:12px"><strong>Wirklich löschen?</strong> Das kann nicht rückgängig gemacht werden.</p>
        <div class="k-actions"><button class="btn btn-ghost danger" data-del-yes>Ja, endgültig löschen</button><button class="btn btn-ghost" data-del-no>Abbrechen</button></div>`;
      area.querySelector('[data-del-no]').onclick = () => { el.outerHTML = card(b); bindCard(b); };
      area.querySelector('[data-del-yes]').onclick = async () => {
        try { await api('/me/bots/' + encodeURIComponent(b.id), { method: 'DELETE' }); me.bots = me.bots.filter(x => x.id !== b.id); render(); }
        catch (err) { if (err.message !== 'abgemeldet') area.insertAdjacentHTML('beforeend', `<p class="form-status err" style="display:block">${esc(err.message)}</p>`); }
      };
    };
  }

  function loadTestBot(id, open) {
    window.__botkraftTest = id;
    const s = document.createElement('script');
    s.src = '/chatbot.js'; s.defer = true; s.dataset.bot = id;
    if (window.BOTKRAFT_API) s.dataset.api = window.BOTKRAFT_API;
    if (open) s.onload = () => setTimeout(() => window.Botkraft && window.Botkraft.open(), 1200);
    document.body.appendChild(s);
  }

  // ---------------------------------------------------------------- Start
  async function load() {
    root.innerHTML = '<p class="muted">Lädt deinen Kundenbereich … (beim ersten Aufruf kann das bis zu 30 Sekunden dauern)</p>';
    try { me = await api('/me'); render(); }
    catch (err) { if (err.message !== 'abgemeldet') root.innerHTML = `<div class="k-card"><p class="form-status err" style="display:block">${esc(err.message)}</p><button class="btn btn-ghost" id="retry" style="margin-top:14px">Nochmal versuchen</button></div>`, document.getElementById('retry').onclick = load; }
  }

  (async () => {
    const params = new URLSearchParams(location.search);
    const t = params.get('t'), testId = params.get('test');
    if (params.get('kauf') === 'ok') {
      history.replaceState(null, '', '/konto/');
      if (!session) {
        root.innerHTML = `<div class="k-card" style="max-width:640px"><div class="done-badge"><svg class="icon"><use href="#i-check"/></svg></div>
          <h2 style="font-size:2rem;margin-bottom:12px">Danke für deinen Kauf! 🎉</h2>
          <p style="margin-bottom:14px">Dein Bot wird gerade freigeschaltet. In wenigen Minuten bekommst du eine E-Mail mit deinem Code, einer Anleitung zum Einbauen und dem Zugang zu deinem Kundenbereich.</p>
          <p class="muted">Keine Mail da? Schau im Spam-Ordner nach oder fordere unten einen Anmelde-Link an.</p></div>`;
        showLogin(null, root.innerHTML);
        return;
      }
    }
    if (t) {
      history.replaceState(null, '', '/konto/');
      root.innerHTML = '<p class="muted">Bestätige … (beim ersten Aufruf kann das bis zu 30 Sekunden dauern)</p>';
      try {
        const r = await api('/auth/verify', { method: 'POST', body: JSON.stringify({ token: t }) });
        session = r.session; store.set(session);
        if (r.bot) ui[r.bot] = 'einbauen';
      } catch (err) { showLogin(err.message); return; }
    }
    if (!session) { showLogin(); return; }
    await load();
    if (testId) { ui[testId] = 'testen'; render(); loadTestBot(testId, true); }
  })();
})();
