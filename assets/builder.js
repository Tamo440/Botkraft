/* Botkraft – Bot-Baukasten */
(() => {
  'use strict';

  // --------------------------------------------------------------- Einstellungen
  const API_BASE = (window.BOTKRAFT_API || 'https://tamim-chatbot-proxy-1.onrender.com').replace(/\/$/, '');
  const PROXY_URL = API_BASE + '/chat';
  const FALLBACK_FORM = 'https://formspree.io/f/xpwradny';
  const AI_WAIT_MS = 15000;           // so lange warten wir auf die KI, sonst antwortet die Vorschau selbst
  const STORE_KEY = 'botkraft_builder_v1';

  const COLORS = { teal: '#2dd4bf', green: '#4ade80', blue: '#38bdf8', violet: '#a78bfa', orange: '#fb923c', rose: '#fb7185' };

  const TEMPLATES = {
    friseur: { label: 'Friseur & Kosmetik', icon: 'i-scissors', hint: 'Termine, Preise, Öffnungszeiten',
      name: 'Salon Lina', ort: 'Osterstraße 12, Hamburg-Eimsbüttel', zeiten: 'Di–Fr 9–19 Uhr, Sa 9–15 Uhr',
      services: [['Damenhaarschnitt', 'ab 45 €'], ['Herrenhaarschnitt', '29 €'], ['Färben', 'ab 65 €'], ['Balayage', 'ab 140 €']] },
    praxis: { label: 'Praxis & Therapie', icon: 'i-pulse', hint: 'Rezepte, Termine, Selbstzahler',
      name: 'Physio am Park', ort: 'Mühlenkamp 30, Hamburg-Winterhude', zeiten: 'Mo–Fr 7:30–19 Uhr',
      services: [['Krankengymnastik (30 Min.)', '38 €'], ['Manuelle Therapie', '45 €'], ['Massage (30 Min.)', '35 €'], ['Lymphdrainage', '42 €']] },
    handwerk: { label: 'Handwerk', icon: 'i-tool', hint: 'Anfragen, Notdienst, Kosten',
      name: 'Elektro Hansen', ort: 'Hamburg-Wandsbek und 20 km Umkreis', zeiten: 'Mo–Fr 7–17 Uhr',
      services: [['Anfahrt Hamburg', '39 €'], ['Arbeitsstunde', '69 €'], ['E-Check', 'ab 89 €'], ['Wallbox-Installation', 'ab 900 €']] },
    gastro: { label: 'Restaurant & Café', icon: 'i-food', hint: 'Reservierung, Karte, Mittagstisch',
      name: 'Trattoria Fiume', ort: 'Ottenser Hauptstraße 8, Hamburg-Ottensen', zeiten: 'Di–So 12–15 Uhr und 17:30–22:30 Uhr',
      services: [['Mittagstisch', '12,90 €'], ['Pizza', 'ab 11 €'], ['Pasta', 'ab 13 €'], ['Tiramisu', '6,50 €']] },
    fitness: { label: 'Fitness & Studio', icon: 'i-gym', hint: 'Probetraining, Mitgliedschaft',
      name: 'Studio Puls', ort: 'Schanzenstraße 20, Hamburg-Sternschanze', zeiten: 'Mo–Fr 6–23 Uhr, Sa–So 8–20 Uhr',
      services: [['Probetraining', 'kostenlos'], ['Mitgliedschaft', '39 € / Monat'], ['Personal Training', '60 € / Std.']] },
    kfz: { label: 'Kfz & Gutachter', icon: 'i-car', hint: 'Unfall, Gutachten, Termine',
      name: 'Gutachter Nord', ort: 'Hamburg und Umland', zeiten: 'Mo–So erreichbar, Termine innerhalb von 24 Std.',
      services: [['Unfallgutachten', 'bei unverschuldetem Unfall meist kostenlos für Geschädigte'], ['Kostenvoranschlag', '89 €'], ['Fahrzeugbewertung', 'ab 280 €']] },
    bau: { label: 'Bau & Rohbau', icon: 'i-crane', hint: 'Projektanfragen, Bewerbungen',
      name: 'Hansa Rohbau', ort: 'Hamburg, Einsatz bundesweit', zeiten: 'Mo–Fr 7–17 Uhr',
      services: [['Rohbau komplett', 'Angebot nach Prüfung von Plänen/LV'], ['Betonarbeiten', 'auf Anfrage'], ['Mauerwerk', 'auf Anfrage']] },
    andere: { label: 'Andere Branche', icon: 'i-store', hint: 'Alles selbst eintragen',
      name: '', ort: '', zeiten: 'Mo–Fr 9–18 Uhr', services: [['', '']] }
  };

  const FEATURES = [
    { key: 'fragen', title: 'Kundenfragen beantworten', text: 'Öffnungszeiten, Preise, Leistungen – rund um die Uhr.', icon: 'i-chat', locked: true },
    { key: 'termine', title: 'Terminwünsche aufnehmen', text: 'Der Bot sammelt Wünsche und schickt sie dir per E-Mail.', icon: 'i-calendar' },
    { key: 'rueckruf', title: 'Rückrufwunsch', text: 'Kunden können um einen Rückruf bitten.', icon: 'i-phone' },
    { key: 'link', title: 'Link zur Online-Buchung', text: 'Hast du schon ein Buchungssystem? Der Bot verlinkt es.', icon: 'i-link' },
    { key: 'sprachen', title: 'Mehrsprachig', text: 'Antwortet auch auf Englisch, Türkisch, Arabisch …', icon: 'i-globe' }
  ];

  const STEPS = ['branche', 'betrieb', 'leistungen', 'funktionen', 'stil', 'fertig'];
  const PLANS = [
    { key: 'monat', title: 'Monatlich', price: '39 € / Monat', note: 'monatlich kündbar', badge: 'Beliebt' },
    { key: 'jahr', title: 'Jährlich', price: '349 € / Jahr', note: '≈ 29 € im Monat · 2 Monate gratis' },
    { key: 'einmal', title: 'Einmalig', price: '299 €', note: 'inkl. 12 Monate Betrieb, danach 9 € / Monat' }
  ];

  // --------------------------------------------------------------- Zustand
  const fresh = () => ({
    step: 0, branche: null, name: '', ort: '', zeiten: '', telefon: '', services: [],
    features: { fragen: true, termine: true, rueckruf: false, link: false, sprachen: false }, buchungslink: '',
    farbe: 'teal', du: true, botname: '', begruessung: '', begruessungEdited: false,
    extra: '', website: '', imported: 0, plan: 'monat'
  });
  let S = fresh();
  try { const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); if (saved && typeof saved === 'object') S = Object.assign(fresh(), saved); } catch (e) {}
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) {} };

  const $ = sel => document.querySelector(sel);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const icon = id => `<svg class="icon"><use href="#${id}"/></svg>`;
  const T = (du, sie) => (S.du ? du : sie);
  const bizName = () => S.name.trim() || 'Dein Betrieb';
  const defaultGreeting = () => T(
    `Hi! Ich bin ${S.botname.trim() || 'der digitale Assistent'} von ${bizName()}. Wie kann ich dir helfen?`,
    `Guten Tag! Ich bin ${S.botname.trim() || 'der digitale Assistent'} von ${bizName()}. Wie kann ich Ihnen helfen?`);
  const greeting = () => (S.begruessungEdited && S.begruessung.trim()) ? S.begruessung.trim() : defaultGreeting();

  // --------------------------------------------------------------- Schritte
  const stepHost = $('#stepHost'), nextBtn = $('#nextBtn'), backBtn = $('#backBtn');
  let lastStep = S.step;

  function renderStep() {
    const key = STEPS[S.step];
    const dir = S.step < lastStep ? ' back' : '';
    lastStep = S.step;
    let html = '';

    if (key === 'branche') {
      html = `<div class="import-box">
          <h3>Schnellstart: Bot lernt von deiner Website</h3>
          <p class="sub">Gib deine Website ein – dein Bot liest Leistungen, Preise, Zeiten und häufige Fragen automatisch ein. Danach prüfst du nur noch.</p>
          <form class="import-row" id="importForm" novalidate>
            <input id="importUrl" value="${esc(S.website)}" placeholder="dein-betrieb.de" inputmode="url" autocomplete="url" aria-label="Adresse deiner Website">
            <button class="btn btn-primary" type="submit">Website einlesen ${icon('i-arrow')}</button>
          </form>
          <p class="form-status" id="importStatus" role="status"></p>
        </div>
        <div class="or-line"><span>oder Branche wählen und selbst ausfüllen</span></div>
        <div class="choice-grid">${Object.entries(TEMPLATES).map(([k, t]) => `
          <button type="button" class="choice${S.branche === k ? ' on' : ''}" data-branche="${k}">
            <span class="ci">${icon(t.icon)}</span><strong>${t.label}</strong><small>${t.hint}</small></button>`).join('')}</div>`;
    }
    if (key === 'betrieb') {
      html = `${S.imported ? `<p class="import-ok">✓ ${S.imported} ${S.imported === 1 ? 'Seite' : 'Seiten'} deiner Website gelesen. Prüf kurz, ob alles stimmt.</p>` : ''}<h3>Erzähl uns von deinem Betrieb.</h3><p class="sub">Diese Infos nutzt dein Bot, um Kunden zu antworten.</p>
        <div class="fields">
          <div class="field"><label for="f-name">Name deines Betriebs</label><input id="f-name" data-k="name" value="${esc(S.name)}" placeholder="z. B. Salon Lina"></div>
          <div class="field"><label for="f-ort">Adresse oder Stadtteil</label><input id="f-ort" data-k="ort" value="${esc(S.ort)}" placeholder="z. B. Osterstraße 12, Hamburg"></div>
          <div class="two">
            <div class="field"><label for="f-zeiten">Öffnungszeiten</label><input id="f-zeiten" data-k="zeiten" value="${esc(S.zeiten)}" placeholder="z. B. Mo–Fr 9–18 Uhr"></div>
            <div class="field"><label for="f-tel">Telefon <span>(optional)</span></label><input id="f-tel" data-k="telefon" value="${esc(S.telefon)}" placeholder="040 …" inputmode="tel"></div>
          </div>
        </div>`;
    }
    if (key === 'leistungen') {
      html = `<h3>Deine Leistungen &amp; Preise.</h3><p class="sub">Was bietest du an und was kostet es? Das sind die Fragen, die du sonst ständig am Telefon hörst.</p>
        <div class="svc-list" id="svcList">${S.services.map((sv, i) => `
          <div class="svc"><input data-svc="${i}" data-part="0" value="${esc(sv[0])}" placeholder="Leistung" aria-label="Leistung ${i + 1}">
          <input data-svc="${i}" data-part="1" value="${esc(sv[1])}" placeholder="Preis" aria-label="Preis ${i + 1}">
          <button type="button" data-del="${i}" aria-label="Leistung entfernen">×</button></div>`).join('')}</div>
        <button type="button" class="add" id="addSvc">+ Leistung hinzufügen</button>
        <div class="field" style="margin-top:26px"><label for="f-extra">Wissen für deinen Bot <span>(Ablauf, Einsatzgebiet, häufige Fragen, Parken, Zahlungsarten …)</span></label>
          <textarea id="f-extra" data-k="extra" rows="8" placeholder="z. B. Termine meist innerhalb von 2 Tagen. Parkplätze im Hof. Kartenzahlung möglich. Wir kommen im Umkreis von 30 km auch zu dir.">${esc(S.extra)}</textarea>
          <small class="muted">Je mehr hier steht, desto besser antwortet dein Bot. Was hier nicht steht, erfindet er nicht.</small></div>`;
    }
    if (key === 'funktionen') {
      html = `<h3>Was soll dein Bot können?</h3><p class="sub">Schalte ein, was für deinen Betrieb Sinn ergibt.</p>
        <div class="toggles">${FEATURES.map(f => `
          <div class="toggle${S.features[f.key] ? ' on' : ''}${f.locked ? ' locked' : ''}" data-feat="${f.key}" role="switch" aria-checked="${!!S.features[f.key]}" tabindex="${f.locked ? -1 : 0}">
            <span class="ti">${icon(f.icon)}</span><span class="tt"><strong>${f.title}</strong><small>${f.text}</small></span><span class="switch"></span></div>
          ${f.key === 'link' && S.features.link ? `<div class="field sub-field"><input data-k="buchungslink" value="${esc(S.buchungslink)}" placeholder="https://dein-buchungssystem.de/…" aria-label="Link zur Online-Buchung"></div>` : ''}`).join('')}</div>`;
    }
    if (key === 'stil') {
      html = `<h3>Wie soll dein Bot aussehen und klingen?</h3><p class="sub">Farbe, Name und Ton – passend zu deinem Laden.</p>
        <div class="fields">
          <div class="field"><label>Farbe</label><div class="swatches">${Object.entries(COLORS).map(([k, c]) => `<button type="button" class="swatch${S.farbe === k ? ' on' : ''}" data-color="${k}" style="background:${c}" aria-label="Farbe ${k}"></button>`).join('')}</div></div>
          <div class="field"><label>Ansprache deiner Kunden</label><div class="seg"><button type="button" data-du="1" class="${S.du ? 'on' : ''}">Du</button><button type="button" data-du="0" class="${S.du ? '' : 'on'}">Sie</button></div></div>
          <div class="field"><label for="f-bot">Name deines Bots <span>(optional)</span></label><input id="f-bot" data-k="botname" value="${esc(S.botname)}" placeholder="z. B. Lina, Max, Assistent"></div>
          <div class="field"><label for="f-greet">Begrüßung</label><textarea id="f-greet" data-k="begruessung">${esc(greeting())}</textarea></div>
        </div>`;
    }
    if (key === 'fertig') {
      const n = S.services.filter(s => s[0].trim()).length;
      const on = FEATURES.filter(f => S.features[f.key]).length;
      html = `<div class="done-badge">${icon('i-check')}</div>
        <h3>Dein Bot ist fertig!</h3><p class="sub">Probier ihn rechts aus: Frag nach Preisen, Öffnungszeiten oder einem Termin.</p>
        <button type="button" class="btn btn-ghost jump" id="jumpPreview">Bot jetzt testen ↓</button>
        <div class="summary"><span>${esc(bizName())}</span><span>${n} Leistungen</span><span>${on} Funktionen</span><span>${S.du ? 'Du' : 'Sie'}-Ansprache</span></div>
        <form class="activate" id="activateForm" novalidate>
          <h4>Auf meiner Website hinzufügen</h4>
          <p>Wähl ein Paket. Nach der Bezahlung bekommst du sofort deinen Code, eine Anleitung zum Einbauen und Zugang zu deinem Kundenbereich.</p>
          <div class="plans">${PLANS.map(p => `
            <label class="plan-opt${S.plan === p.key ? ' on' : ''}"><input type="radio" name="plan" value="${p.key}" ${S.plan === p.key ? 'checked' : ''}>
              ${p.badge ? `<span class="plan-badge">${p.badge}</span>` : ''}<strong>${p.title}</strong><b>${p.price}</b><small>${p.note}</small></label>`).join('')}</div>
          <div class="fields">
            <div class="field"><label for="a-mail">Deine E-Mail <span>(hierhin gehen auch die Kundenanfragen)</span></label><input id="a-mail" name="email" type="email" required autocomplete="email" placeholder="du@dein-betrieb.de"></div>
            <div class="field"><label for="a-web">Deine Website <span>(nur dort läuft dein Bot)</span></label><input id="a-web" name="website" required autocomplete="url" inputmode="url" placeholder="dein-betrieb.de" value="${esc(S.website)}"></div>
            <input type="text" name="website2" style="display:none" tabindex="-1" autocomplete="off" aria-hidden="true">
            <label class="consent"><input type="checkbox" name="agb" required> <span>Ich bestelle als Unternehmer und stimme den <a href="/agb/" target="_blank">Nutzungsbedingungen</a> inkl. Auftragsverarbeitung zu. Die <a href="/datenschutz/" target="_blank">Datenschutzhinweise</a> habe ich gelesen.</span></label>
            <button class="btn btn-primary" type="submit" id="buyBtn">Weiter zur Bezahlung ${icon('i-arrow')}</button>
            <p class="pay-note">Sichere Bezahlung über Stripe · Karte, PayPal, SEPA · Rechnung automatisch per E-Mail</p>
          </div>
          <p class="form-status" id="formStatus" role="status"></p>
          <p class="help-alt">Lieber alles einrichten lassen? <a href="/kontakt/">Rundum-Service anfragen</a></p>
        </form>
        <div class="activate sent" id="sentBox" hidden>
          <h4>Danke! Wir melden uns 🙌</h4>
          <p>Deine Bestellung für <strong id="sentMail"></strong> ist bei uns. Der Online-Kauf ist gerade noch im Aufbau – wir schicken dir innerhalb eines Werktags den Link zur Bezahlung und schalten deinen Bot direkt danach frei.</p>
        </div>`;
    }

    stepHost.innerHTML = `<div class="step${dir}">${html}</div>`;
    $('#barFill').style.width = `${((S.step + 1) / STEPS.length) * 100}%`;
    $('#stepLabel').textContent = `Schritt ${S.step + 1} von ${STEPS.length}`;
    backBtn.disabled = S.step === 0;
    nextBtn.style.display = key === 'fertig' ? 'none' : '';
    nextBtn.innerHTML = (key === 'stil' ? 'Bot erstellen ' : 'Weiter ') + icon('i-arrow');
    nextBtn.disabled = key === 'branche' && !S.branche;
    if (key === 'branche') $('#importForm').addEventListener('submit', runImport);
    if (key === 'fertig') {
      const form = $('#activateForm');
      form.addEventListener('submit', submitActivation);
      form.querySelectorAll('input[name=plan]').forEach(r => r.addEventListener('change', () => {
        S.plan = r.value; save(); form.querySelectorAll('.plan-opt').forEach(l => l.classList.toggle('on', l.querySelector('input').checked));
      }));
      if (abgebrochen) { const st = $('#formStatus'); st.textContent = 'Die Bezahlung wurde abgebrochen. Du kannst es jederzeit noch einmal versuchen.'; st.className = 'form-status err'; }
      $('#jumpPreview').addEventListener('click', () => { document.querySelector('.preview').scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => pvInput.focus({ preventScroll: true }), 600); });
    }
  }

  function go(delta) {
    S.step = Math.max(0, Math.min(STEPS.length - 1, S.step + delta));
    save(); renderStep(); renderPreview(false);
    const panel = document.querySelector('.panel');
    if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  nextBtn.addEventListener('click', () => go(1));
  backBtn.addEventListener('click', () => go(-1));

  function applyTemplate(k) {
    const t = TEMPLATES[k];
    S.branche = k; S.name = t.name; S.ort = t.ort; S.zeiten = t.zeiten;
    S.services = t.services.map(s => s.slice());
    S.features.termine = k !== 'fitness' ? true : S.features.termine;
    S.begruessungEdited = false;
    resetChat();
  }

  // Ereignisse im Schritt-Bereich (Delegation)
  stepHost.addEventListener('click', e => {
    const b = e.target.closest('[data-branche]');
    if (b) { applyTemplate(b.dataset.branche); save(); renderStep(); renderPreview(); setTimeout(() => go(1), 280); return; }
    const del = e.target.closest('[data-del]');
    if (del) { S.services.splice(+del.dataset.del, 1); save(); renderStep(); renderPreview(); return; }
    if (e.target.closest('#addSvc')) {
      S.services.push(['', '']); save(); renderStep();
      const inputs = stepHost.querySelectorAll('[data-part="0"]'); inputs[inputs.length - 1].focus(); return;
    }
    const f = e.target.closest('[data-feat]');
    if (f && !f.classList.contains('locked')) { S.features[f.dataset.feat] = !S.features[f.dataset.feat]; save(); renderStep(); renderPreview(); return; }
    const col = e.target.closest('[data-color]');
    if (col) { S.farbe = col.dataset.color; save(); renderStep(); renderPreview(); return; }
    const du = e.target.closest('[data-du]');
    if (du) { S.du = du.dataset.du === '1'; save(); renderStep(); resetChat(); renderPreview(); }
  });
  stepHost.addEventListener('keydown', e => {
    const f = e.target.closest('[data-feat]');
    if (f && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); f.click(); }
  });
  stepHost.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.k) {
      S[el.dataset.k] = el.value;
      if (el.dataset.k === 'begruessung') S.begruessungEdited = true;
      if (el.dataset.k === 'botname' && !S.begruessungEdited) { const g = $('#f-greet'); if (g) g.value = greeting(); }
    }
    if (el.dataset.svc !== undefined) S.services[+el.dataset.svc][+el.dataset.part] = el.value;
    save(); renderPreview();
  });

  // --------------------------------------------------------------- Vorschau-Chat
  const pvBody = $('#pvBody'), pvChips = $('#pvChips'), pvInput = $('#pvInput');
  let chat = [];          // {role, content}
  let bookingStage = 0;
  let busy = false;

  function resetChat() { chat = []; bookingStage = 0; }

  function chipList() {
    const firstSvc = S.services.find(s => s[0].trim());
    const list = [T('Wann habt ihr offen?', 'Wann haben Sie geöffnet?')];
    if (firstSvc) list.push(`Was kostet ${firstSvc[0].replace(/\s*\(.*\)$/, '')}?`);
    if (S.features.termine) list.push(T('Ich hätte gern einen Termin', 'Ich hätte gern einen Termin'));
    if (S.ort.trim()) list.push(T('Wo finde ich euch?', 'Wo finde ich Sie?'));
    return list;
  }

  function renderPreview(scroll = true) {
    const color = COLORS[S.farbe] || COLORS.teal;
    document.documentElement.style.setProperty('--bot', color);
    $('#pvTitle').textContent = bizName();
    $('#pvAvatar').textContent = (S.botname.trim() || bizName()).charAt(0).toUpperCase();
    $('#pvSub').textContent = `${S.botname.trim() ? S.botname.trim() + ' · ' : ''}KI-Assistent · online`;
    const msgs = [{ role: 'assistant', content: greeting() }, ...chat];
    pvBody.innerHTML = msgs.map(m => `<div class="m ${m.role === 'user' ? 'user' : 'bot'}">${formatMsg(m.content)}</div>`).join('')
      + (busy ? '<div class="typing"><i></i><i></i><i></i></div>' : '');
    pvChips.innerHTML = chat.length ? '' : chipList().map(c => `<button type="button">${esc(c)}</button>`).join('');
    if (scroll) pvBody.scrollTop = pvBody.scrollHeight;
  }

  function formatMsg(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>')
      .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener" style="color:inherit;font-weight:700">$1</a>');
  }

  pvChips.addEventListener('click', e => { const b = e.target.closest('button'); if (b) ask(b.textContent); });
  $('#pvForm').addEventListener('submit', e => { e.preventDefault(); ask(pvInput.value); });

  function systemPrompt() {
    const svc = S.services.filter(s => s[0].trim()).map(s => `- ${s[0]}: ${s[1] || 'Preis auf Anfrage'}`).join('\n') || '- (keine Angaben)';
    const f = S.features;
    return `Du bist ${S.botname.trim() || 'der digitale Assistent'} von "${bizName()}"${TEMPLATES[S.branche] ? ' (' + TEMPLATES[S.branche].label + ')' : ''}.
Adresse/Gebiet: ${S.ort || 'nicht angegeben'}. Oeffnungszeiten: ${S.zeiten || 'nicht angegeben'}. Telefon: ${S.telefon || 'nicht angegeben'}.
Leistungen und Preise:
${svc}
Funktionen: ${f.termine ? 'Terminwuensche aufnehmen (Leistung, Tag, Uhrzeit erfragen und zusammenfassen). ' : 'Keine Terminbuchung im Chat; verweise auf Telefon. '}${f.rueckruf ? 'Rueckrufwuensche aufnehmen. ' : ''}${f.link && S.buchungslink ? 'Online-Buchung: ' + S.buchungslink + '. ' : ''}${f.sprachen ? 'Antworte in der Sprache des Kunden. ' : 'Antworte auf Deutsch. '}
Sprich den Kunden mit "${S.du ? 'du' : 'Sie'}" an. Antworte kurz (max. 3 Saetze), freundlich, ohne Emojis.
Erfinde nichts, was oben nicht steht. Wenn du etwas nicht weisst, verweise auf den direkten Kontakt.
Dies ist eine Vorschau: Frage nie nach echten Kontaktdaten. Wenn ein Termin vereinbart wird, sage, dass im echten Betrieb jetzt Name und Telefonnummer aufgenommen und an den Betrieb geschickt wuerden.`;
  }

  // Eingebaute Antworten: damit die Vorschau immer funktioniert, auch wenn die KI gerade nicht erreichbar ist
  function localAnswer(q) {
    const s = q.toLowerCase();
    const svcs = S.services.filter(x => x[0].trim());
    const contact = S.telefon.trim() ? T(`Ruf uns am besten kurz an: ${S.telefon.trim()}.`, `Rufen Sie uns am besten kurz an: ${S.telefon.trim()}.`) : T('Schreib uns am besten direkt, dann klären wir das persönlich.', 'Melden Sie sich am besten direkt bei uns, dann klären wir das persönlich.');

    if (bookingStage === 1) {
      bookingStage = 0;
      return T(`Super, ich habe deinen Wunsch notiert: „${q.trim()}“. Im echten Betrieb nehme ich jetzt noch deinen Namen und deine Telefonnummer auf und schicke alles an ${bizName()}. (In dieser Vorschau wird nichts gespeichert.)`,
        `Vielen Dank, ich habe Ihren Wunsch notiert: „${q.trim()}“. Im echten Betrieb nehme ich jetzt noch Ihren Namen und Ihre Telefonnummer auf und schicke alles an ${bizName()}. (In dieser Vorschau wird nichts gespeichert.)`);
    }
    if (/^(hi|hallo|hey|moin|servus|guten (tag|morgen|abend))\b/.test(s)) return T('Hi! Was möchtest du wissen – Preise, Öffnungszeiten oder einen Termin?', 'Guten Tag! Möchten Sie etwas zu Preisen, Öffnungszeiten oder einem Termin wissen?');
    if (/danke|dankeschön|super|perfekt/.test(s)) return T('Gern geschehen! Bis bald bei uns.', 'Sehr gern! Wir freuen uns auf Sie.');
    if (/termin|buch|frei|reserv|platz|vorbeikommen|probetraining/.test(s)) {
      if (S.features.link && S.buchungslink.trim()) return T(`Am schnellsten buchst du direkt hier: ${S.buchungslink.trim()}`, `Am schnellsten buchen Sie direkt hier: ${S.buchungslink.trim()}`);
      if (S.features.termine) { bookingStage = 1; return T('Sehr gern! Für welche Leistung und an welchem Tag hättest du gern einen Termin?', 'Sehr gern! Für welche Leistung und an welchem Tag hätten Sie gern einen Termin?'); }
      return T(`Termine vergeben wir persönlich. ${contact}`, `Termine vergeben wir persönlich. ${contact}`);
    }
    const hit = svcs.find(x => s.includes(x[0].toLowerCase().replace(/\s*\(.*\)$/, '').split(' ')[0]));
    if (hit) return `${hit[0]}: ${hit[1] || 'Preis auf Anfrage'}.` + (S.features.termine ? T(' Soll ich dir einen Termin notieren?', ' Soll ich Ihnen einen Termin notieren?') : '');
    if (/preis|kost|€|euro|teuer|günstig|billig|angebot|leistung|bietet|macht ihr/.test(s)) {
      if (!svcs.length) return T(`Die Preise hängen vom Aufwand ab. ${contact}`, `Die Preise hängen vom Aufwand ab. ${contact}`);
      return T('Hier ein Überblick:\n', 'Hier ein Überblick:\n') + svcs.slice(0, 6).map(x => `• ${x[0]}: ${x[1] || 'auf Anfrage'}`).join('\n');
    }
    if (/öffn|oeffn|offen|geöffnet|wann|uhr|zeiten|heute|morgen|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|wochenende/.test(s)) {
      return S.zeiten.trim() ? T(`Unsere Öffnungszeiten: ${S.zeiten.trim()}.`, `Unsere Öffnungszeiten: ${S.zeiten.trim()}.`) : contact;
    }
    if (/wo |wo\?|adresse|anfahrt|finde|parken|weg|standort|gebiet|kommt ihr/.test(s)) {
      return S.ort.trim() ? T(`Du findest uns hier: ${S.ort.trim()}.`, `Sie finden uns hier: ${S.ort.trim()}.`) : contact;
    }
    if (/rückruf|rueckruf|zurückrufen|anrufen|telefon|nummer/.test(s)) {
      if (S.features.rueckruf) return T('Klar! Im echten Betrieb nehme ich jetzt deine Nummer auf und wir rufen dich zurück. (In der Vorschau wird nichts gespeichert.)', 'Gern! Im echten Betrieb nehme ich jetzt Ihre Nummer auf und wir rufen Sie zurück. (In der Vorschau wird nichts gespeichert.)');
      return contact;
    }
    if (S.features.sprachen && /\b(hello|hi there|price|open|english|how much|appointment)\b/.test(s)) return `Of course! Our opening hours: ${S.zeiten || 'please call us'}. How can I help you?`;
    return T(`Das kann ich dir gerade nicht sicher beantworten. ${contact}`, `Das kann ich Ihnen gerade nicht sicher beantworten. ${contact}`);
  }

  async function askAI() {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), AI_WAIT_MS);
    try {
      const res = await fetch(PROXY_URL, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
        body: JSON.stringify({ draft: draftConfig(), messages: chat.slice(-12) })
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const reply = (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content || '').trim();
      if (!reply) throw new Error('leer');
      return reply;
    } finally { clearTimeout(timer); }
  }

  async function ask(text) {
    const q = String(text || '').trim();
    if (!q || busy) return;
    pvInput.value = '';
    chat.push({ role: 'user', content: q });
    busy = true; renderPreview();
    let reply;
    // Bei laufender Terminabfrage oder ohne Server: eingebaute Antwort. Sonst erst die KI fragen.
    if (bookingStage === 0) {
      try { reply = await askAI(); } catch (e) { reply = null; }
    }
    if (!reply) {
      await new Promise(r => setTimeout(r, 650));
      reply = localAnswer(q);
    }
    busy = false;
    chat.push({ role: 'assistant', content: reply });
    renderPreview();
  }

  // --------------------------------------------------------------- Aktivierung
  function draftConfig() {
    return {
      branche: S.branche, name: S.name, ort: S.ort, zeiten: S.zeiten, telefon: S.telefon, services: S.services,
      features: S.features, buchungslink: S.buchungslink, farbe: S.farbe, du: S.du, botname: S.botname,
      begruessung: S.begruessungEdited ? S.begruessung : '', extra: S.extra
    };
  }

  // --------------------------------------------------------------- Website einlesen
  async function runImport(e) {
    e.preventDefault();
    const url = $('#importUrl').value.trim(), st = $('#importStatus'), btn = e.target.querySelector('button');
    if (!url) { st.textContent = 'Bitte gib die Adresse deiner Website ein.'; st.className = 'form-status err'; return; }
    btn.disabled = true; const label = btn.innerHTML; btn.textContent = 'Liest deine Website …';
    st.textContent = 'Das dauert meist 20–40 Sekunden. Dein Bot liest gerade deine Seiten.'; st.className = 'form-status ok';
    try {
      const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 120000);
      const res = await fetch(API_BASE + '/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }), signal: ctrl.signal });
      clearTimeout(timer);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Das Einlesen hat nicht geklappt.');
      const c = data.config;
      const tpl = TEMPLATES[c.branche] ? c.branche : 'andere';
      S.branche = tpl; S.name = c.name || S.name; S.ort = c.ort; S.zeiten = c.zeiten; S.telefon = c.telefon;
      S.services = c.services.length ? c.services : S.services; S.extra = c.extra; S.du = c.du;
      if (c.begruessung) { S.begruessung = c.begruessung; S.begruessungEdited = true; } else S.begruessungEdited = false;
      S.website = url; S.imported = data.pages || 1; S.step = 1;
      resetChat(); save(); renderStep(); renderPreview();
    } catch (ex) {
      st.textContent = ex.name === 'AbortError' ? 'Das hat zu lange gedauert. Versuch es noch einmal oder wähl unten deine Branche.' : (ex.name === 'TypeError' ? 'Der Server wacht gerade auf. Bitte in 30 Sekunden noch einmal klicken.' : ex.message);
      st.className = 'form-status err';
    } finally { btn.disabled = false; btn.innerHTML = label; }
  }

  // --------------------------------------------------------------- Kaufen
  async function submitActivation(e) {
    e.preventDefault();
    const form = e.target, btn = form.querySelector('button[type="submit"]'), status = $('#formStatus');
    const fd = new FormData(form);
    const email = String(fd.get('email') || '').trim(), website = String(fd.get('website') || '').trim();
    const plan = String(fd.get('plan') || S.plan);
    status.className = 'form-status';
    const err = msg => { status.textContent = msg; status.className = 'form-status err'; };
    if (!/^\S+@\S+\.\S+$/.test(email)) return err('Bitte gib eine gültige E-Mail-Adresse ein.');
    if (!website) return err('Bitte gib die Adresse deiner Website ein.');
    if (!fd.get('agb')) return err('Bitte stimme den Nutzungsbedingungen zu.');
    S.website = website; save();
    btn.disabled = true; const label = btn.innerHTML; btn.textContent = 'Bezahlseite wird geöffnet …';
    try {
      const res = await fetch(API_BASE + '/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, website, plan, agb: true, website2: fd.get('website2') || '', config: draftConfig() })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) { location.href = data.url; return; }
      if (data.fallback) { await sendFallback(email, website, plan); form.hidden = true; $('#sentMail').textContent = email; $('#sentBox').hidden = false; return; }
      throw new Error(data.error || 'Das hat leider nicht geklappt. Bitte versuch es noch einmal.');
    } catch (ex) {
      err(ex.name === 'TypeError' ? 'Der Server wacht gerade auf. Bitte in 30 Sekunden noch einmal klicken.' : ex.message);
    } finally { btn.disabled = false; btn.innerHTML = label; }
  }

  // Solange der Online-Kauf noch nicht freigeschaltet ist: Bestellung per E-Mail an Botkraft
  async function sendFallback(email, website, plan) {
    const c = draftConfig();
    const body = new FormData();
    body.append('_subject', `Bot-Bestellung: ${c.name} (${plan})`);
    body.append('email', email); body.append('website', website); body.append('paket', plan);
    body.append('betrieb', c.name); body.append('branche', c.branche || ''); body.append('telefon', c.telefon || '');
    body.append('bot_einstellungen', JSON.stringify(c, null, 2));
    const res = await fetch(FALLBACK_FORM, { method: 'POST', body, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('Senden fehlgeschlagen. Schreib uns gern per WhatsApp: +49 176 70726250');
  }

  // --------------------------------------------------------------- Start
  let abgebrochen = false;
  try { abgebrochen = new URLSearchParams(location.search).get('kauf') === 'abbruch'; if (abgebrochen && S.branche) S.step = STEPS.indexOf('fertig'); } catch (e) {}
  if (!S.branche) S.step = 0;
  try {
    const pre = new URLSearchParams(location.search).get('branche');
    if (pre && TEMPLATES[pre]) { applyTemplate(pre); S.step = 1; lastStep = 1; save(); }
    const web = new URLSearchParams(location.search).get('website');
    if (web && /^[\w.-]+\.[a-z]{2,}$/i.test(web)) { S.website = web; S.step = 0; lastStep = 0; }
  } catch (e) {}
  renderStep(); renderPreview();

})();
