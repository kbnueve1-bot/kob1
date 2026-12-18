/* Carnet Leonida — logique de l'application (100 % local, sans serveur). */
(function () {
  'use strict';
  const D = window.LC_DATA;
  const KEY = 'carnet-leonida-v1';
  const APP_VERSION = '0.2.0';

  // ---------- Utilitaires ----------
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const uid = (p) => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  let toastTimer;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2400); }

  // ---------- Définition des outils ----------
  const TOOLS = [
    { id: 'planificateur', title: "Planificateur d'exploration", desc: 'Crée tes tournées et ordonne les étapes.', icon: '➤', kind: 'routes' },
    { id: 'assistant', title: 'Assistant de complétion', desc: 'Te propose ce qu\'il te reste à terminer.', icon: '✎', kind: 'assistant' },
    { id: 'collections', title: 'Collections', desc: 'Regroupe des éléments, des lieux et des guides.', icon: '▤', kind: 'collections' },
    { id: 'objectifs', title: 'Objectifs', desc: 'Fixe tes propres objectifs et suis-les.', icon: '◉', kind: 'goals' },
    { id: 'missions', title: 'Missions', desc: 'Histoire, du prologue au chapitre 4, avec objectifs.', icon: '▦', kind: 'list', data: 'missions', groupLabel: 'Chapitre' },
    { id: 'armes', title: 'Armes et véhicules', desc: 'Variantes d\'armes uniques : type, stats, lieu.', icon: '✜', kind: 'weapons' },
    { id: 'personnages', title: 'Personnages', desc: 'Jason, Lucia et leur entourage (source officielle).', icon: '☻', kind: 'list', data: 'characters', groupLabel: 'Rôle' },
    { id: 'trophees', title: 'Trophées et succès', desc: 'Les 55 trophées, visibles et cachés.', icon: '♛', kind: 'list', data: 'trophies', groupLabel: 'Type', spoilers: true },
    { id: 'triches', title: 'Codes de triche', desc: 'Les 61 triches : effet, déblocage, combinaison.', icon: '⌘', kind: 'list', data: 'cheats', groupLabel: 'Catégorie' },
    { id: 'coffres', title: 'Codes des coffres et des portes', desc: 'Codes de coffres par région et où trouver l\'indice.', icon: '▣', kind: 'list', data: 'safes', groupLabel: 'Région' },
    { id: 'completion', title: 'Complétion à 100 %', desc: 'Les 33 critères du 100 % et ta progression.', icon: '⚑', kind: 'hundred' },
    { id: 'manquables', title: 'Éléments manquables', desc: 'Points de non-retour, sauvegardes conseillées, armes manquables.', icon: '⌛', kind: 'missables', spoilers: true },
    { id: 'fins', title: 'Fins', desc: 'Les 14 fins et leurs conditions.', icon: '◈', kind: 'list', data: 'endings', groupLabel: 'Type', spoilers: true },
    { id: 'defis', title: 'Défis', desc: 'Défis cités par les trophées ; liste complète à compléter.', icon: '✪', kind: 'challenges' },
    { id: 'bestiaire', title: 'Bestiaire', desc: 'Animaux par groupe : données à compléter.', icon: '🐾', kind: 'custom', cat: 'bestiaire', todo: 'Aucune liste d\'animaux vérifiée n\'est incluse pour l\'instant (le 100 % demande 100 animaux découverts, selon Eurogamer). Tu peux ajouter tes propres fiches.' },
    { id: 'equipement', title: 'Outils et équipement', desc: 'Données à compléter.', icon: '⚒', kind: 'custom', cat: 'equipement', todo: 'Pas encore de liste vérifiée des outils et de l\'équipement. Tu peux ajouter tes propres fiches.' },
    { id: 'accessoires', title: 'Accessoires', desc: 'Données à compléter.', icon: '◐', kind: 'custom', cat: 'accessoires', todo: 'Pas encore de liste vérifiée des accessoires (vêtements, bijoux…). Tu peux ajouter tes propres fiches.' },
    { id: 'profil', title: 'Profil criminel', desc: 'Les 5 niveaux et ce qui les fait changer.', icon: '☯', kind: 'profile' },
    { id: 'carte', title: 'Carte et lieux', desc: 'Carte schématique interactive : régions, coffres, missions, tes marqueurs.', icon: '⌖', kind: 'map' },
    { id: 'sources', title: 'Sources et données', desc: 'D\'où viennent les données, et ce qui reste à compléter.', icon: 'ℹ', kind: 'sources' },
  ];
  const toolById = (id) => TOOLS.find((t) => t.id === id);

  // Index de tous les éléments cochables
  const INDEX = new Map();
  function addIndex(arr, type, tool) { (arr || []).forEach((x) => INDEX.set(x.id, Object.assign({ _type: type, _tool: tool }, x))); }
  addIndex(D.characters, 'Personnage', 'personnages');
  addIndex(D.places, 'Région', 'carte');
  addIndex(D.missions, 'Mission', 'missions');
  addIndex(D.trophies, 'Trophée', 'trophees');
  addIndex(D.cheats, 'Code de triche', 'triches');
  addIndex(D.safes, 'Coffre', 'coffres');
  addIndex(D.hundred, 'Critère 100 %', 'completion');
  addIndex(D.missables, 'Manquable', 'manquables');
  addIndex(D.endings, 'Fin', 'fins');
  addIndex(D.challenges, 'Défi', 'defis');
  addIndex(D.profile, 'Profil criminel', 'profil');
  addIndex(D.weapons, 'Arme', 'armes');
  const missableWeapons = D.weapons.filter((w) => w.missable);

  // ---------- État ----------
  function defaultState() {
    return { app: 'carnet-leonida', version: 1, done: {}, fav: {}, notes: {}, collections: [], routes: [], goals: [], custom: [], places: [], recent: [],
      settings: { hideSpoilers: true }, updatedAt: null };
  }
  let S = load();
  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) return sanitize(JSON.parse(raw)); } catch (e) { console.warn('lecture impossible', e); }
    return defaultState();
  }
  function sanitize(o) {
    const d = defaultState();
    if (!o || typeof o !== 'object') throw new Error('format');
    const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
    const arr = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object' && typeof x.id === 'string') : []);
    d.done = obj(o.done); d.fav = obj(o.fav); d.notes = obj(o.notes);
    d.collections = arr(o.collections).map((c) => ({ id: c.id, name: String(c.name || 'Sans nom'), items: Array.isArray(c.items) ? c.items.filter((i) => typeof i === 'string') : [] }));
    d.routes = arr(o.routes).map((r) => ({ id: r.id, name: String(r.name || 'Sans nom'), created: r.created || null, stops: arr(r.stops).map((s) => ({ id: s.id, label: String(s.label || ''), ref: typeof s.ref === 'string' ? s.ref : null, done: !!s.done })) }));
    d.goals = arr(o.goals).map((g) => ({ id: g.id, title: String(g.title || ''), target: Math.max(1, parseInt(g.target, 10) || 1), value: Math.max(0, parseInt(g.value, 10) || 0), done: !!g.done, note: String(g.note || '') }));
    d.custom = arr(o.custom).map((c) => ({ id: c.id, cat: String(c.cat || 'perso'), name: String(c.name || ''), group: String(c.group || ''), detail: String(c.detail || '') }));
    d.places = arr(o.places).map((p) => { const q = { id: p.id, name: String(p.name || ''), region: String(p.region || ''), note: String(p.note || '') };
      if (typeof p.x === 'number' && isFinite(p.x)) q.x = p.x; if (typeof p.y === 'number' && isFinite(p.y)) q.y = p.y;
      if (typeof p.color === 'string') q.color = p.color; if (typeof p.cat === 'string') q.cat = p.cat; return q; });
    d.recent = Array.isArray(o.recent) ? o.recent.filter((i) => typeof i === 'string').slice(0, 20) : [];
    d.settings = Object.assign(d.settings, obj(o.settings));
    d.updatedAt = o.updatedAt || null;
    return d;
  }
  function save() { S.updatedAt = new Date().toISOString(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Stockage plein ou bloqué : exporte ta progression.'); } }

  // Éléments perso indexés
  function reindexCustom() {
    for (const [k, v] of INDEX) if (v._custom) INDEX.delete(k);
    S.custom.forEach((c) => INDEX.set(c.id, Object.assign({ _type: 'Fiche perso', _tool: c.cat, _custom: true }, c)));
    S.places.forEach((p) => INDEX.set(p.id, Object.assign({ _type: 'Repère perso', _tool: 'carte', _custom: true, group: p.region, summary: p.note }, p)));
  }
  reindexCustom();

  const isDone = (id) => !!S.done[id];
  const isFav = (id) => !!S.fav[id];
  function toggleDone(id) { if (S.done[id]) delete S.done[id]; else S.done[id] = true; save(); }
  function toggleFav(id) { if (S.fav[id]) delete S.fav[id]; else S.fav[id] = true; save(); }
  function addRecent(id) { S.recent = [id].concat(S.recent.filter((x) => x !== id)).slice(0, 20); save(); }
  function label(id) { const x = INDEX.get(id); return x ? x.name : '(élément supprimé)'; }

  // ---------- Rendu générique ----------
  const view = $('#view');
  const ui = {}; // état d'interface non persistant (filtres)
  function srcLine(key) { const s = D.sources[key]; return s ? '<div class="src">Source : <a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.name) + '</a></div>' : ''; }
  function subtitle(x) {
    switch (x._type) {
      case 'Mission': return x.group + ' · ' + x.character + (x.alt ? ' · ' + x.alt : '');
      case 'Trophée': return x.grade + ' · ' + x.unlock;
      case 'Code de triche': return x.group + ' · ' + x.effect;
      case 'Coffre': return x.group + ' · code : ' + (x.code || '—');
      case 'Critère 100 %': return 'Objectif : ' + x.target;
      case 'Manquable': return x.group;
      case 'Fin': return x.group ? 'Fin ' + x.group : '';
      case 'Défi': return x.detail;
      case 'Profil criminel': return x.achieved;
      case 'Arme': return x.type + (x.location ? ' · ' + x.location : '');
      default: return [x.group, x.summary || x.detail].filter(Boolean).join(' · ');
    }
  }
  function isSpoiler(x) { return !!x.spoiler; }
  function itemRow(x, opts) {
    opts = opts || {};
    const done = isDone(x.id), fav = isFav(x.id);
    const hide = S.settings.hideSpoilers && isSpoiler(x);
    const tags = [];
    if (x._custom) tags.push('<span class="badge">perso</span>');
    if (x.missable) tags.push('<span class="badge warn">manquable</span>');
    if (isSpoiler(x)) tags.push('<span class="badge spoil">spoil</span>');
    if (S.notes[x.id]) tags.push('<span class="badge">note</span>');
    if (x._type === 'Code de triche' && x.controls && x.controls !== 'TBA') tags.push('<span class="badge">combinaison publiée</span>');
    const q = opts.q || '';
    return '<div class="item' + (done ? ' done' : '') + '" data-id="' + esc(x.id) + '">' +
      '<button class="check" data-act="done" data-id="' + esc(x.id) + '" aria-pressed="' + done + '" aria-label="Marquer comme fait">' + (done ? '✓' : '') + '</button>' +
      '<div class="it-body" data-act="open" data-id="' + esc(x.id) + '"><div class="it-title' + (hide ? ' spoilerbox' : '') + '">' + (q && !hide ? highlight(x.name, q) : esc(x.name)) + '</div>' +
      '<div class="it-sub' + (hide ? ' spoilerbox' : '') + '">' + (q && !hide ? highlight(subtitle(x), q) : esc(subtitle(x))) + '</div>' +
      (tags.length ? '<div class="it-tags">' + tags.join('') + '</div>' : '') + '</div>' +
      '<button class="fav" data-act="fav" data-id="' + esc(x.id) + '" aria-pressed="' + fav + '" aria-label="Favori">' + (fav ? '★' : '☆') + '</button></div>';
  }
  function progressBar(a, b) { return '<div class="progress" role="progressbar" aria-valuenow="' + pct(a, b) + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pct(a, b) + '%"></i></div>'; }
  function listHeader(items, title, desc) {
    const d = items.filter((x) => isDone(x.id)).length;
    return '<h1>' + esc(title) + '</h1>' + (desc ? '<p class="muted small">' + esc(desc) + '</p>' : '') +
      '<div class="row between small muted"><span>' + items.length + ' élément' + (items.length > 1 ? 's' : '') + '</span><span data-lh-count>' + d + ' / ' + items.length + ' faits (' + pct(d, items.length) + ' %)</span></div>' + progressBar(d, items.length).replace('class="progress"', 'class="progress" data-lh-bar');
  }
  function filterBar(key, groups, extra) {
    const st = ui[key] || (ui[key] = { q: '', group: '', status: 'all' });
    let h = '<div class="toolbar"><div class="searchwrap">' + searchIcon + '<input class="searchbox" type="search" placeholder="Rechercher…" value="' + esc(st.q) + '" data-filter-q="' + key + '" aria-label="Rechercher dans la liste" autocomplete="off"></div>';
    if (groups && groups.length > 1) {
      h += '<div class="chips"><button class="chip" data-filter-g="' + key + '" data-val="" aria-pressed="' + (st.group === '') + '">Tout</button>' +
        groups.map((g) => '<button class="chip" data-filter-g="' + key + '" data-val="' + esc(g) + '" aria-pressed="' + (st.group === g) + '">' + esc(g) + '</button>').join('') + '</div>';
    }
    h += '<div class="chips">' + [['all', 'Tous'], ['todo', 'À faire'], ['done', 'Faits'], ['fav', 'Favoris']].map(([v, l]) => '<button class="chip" data-filter-s="' + key + '" data-val="' + v + '" aria-pressed="' + (st.status === v) + '">' + l + '</button>').join('') + (extra || '') + '</div></div>';
    return h;
  }
  function applyFilters(key, items, groupFn, textFn) {
    const st = ui[key] || { q: '', group: '', status: 'all' };
    const q = norm(st.q);
    return items.filter((x) => {
      if (st.group && groupFn(x) !== st.group) return false;
      if (st.status === 'todo' && isDone(x.id)) return false;
      if (st.status === 'done' && !isDone(x.id)) return false;
      if (st.status === 'fav' && !isFav(x.id)) return false;
      if (st.status === 'missable' && !x.missable) return false;
      if (q && !norm(textFn(x)).includes(q)) return false;
      return true;
    });
  }
  function highlight(text, q) {
    const t = String(text == null ? '' : text); q = String(q || '').trim();
    if (!q) return esc(t);
    const nt = norm(t), nq = norm(q);
    if (nt.length !== t.length) return esc(t); // normalisation qui change la longueur : pas de surlignage
    let out = '', i = 0, j;
    while ((j = nt.indexOf(nq, i)) !== -1) { out += esc(t.slice(i, j)) + '<mark>' + esc(t.slice(j, j + nq.length)) + '</mark>'; i = j + nq.length; }
    return out + esc(t.slice(i));
  }
  const searchIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>';
  const textOf = (x) => [x.name, x.alt, x.group, x.summary, x.detail, x.unlock, x.effect, x.controls, x.code, x.hint, x.location, x.type, x.character, x.target, (x.objectives || []).join(' '), (x.requirements || []).join(' '), x.save, (x.advice || []).join(' ')].filter(Boolean).join(' ');
  function uniq(arr) { return Array.from(new Set(arr.filter(Boolean))); }

  // ---------- Pages ----------
  const REGION_COLORS = { 'lieu:vice-city': '#ff6f91', 'lieu:leonida-keys': '#4fc3ff', 'lieu:grassrivers': '#3fd6b0', 'lieu:port-gellhorn': '#b79cff', 'lieu:ambrosia': '#ffb25c', 'lieu:mount-kalaga': '#5fd38a' };
  function ringHtml(p, cls) {
    const C = 100.53;
    return '<div class="ring ' + (cls || '') + '" role="img" aria-label="Progression ' + p + ' %"><svg viewBox="0 0 40 40" aria-hidden="true"><circle class="rp-bg" cx="20" cy="20" r="16"/><circle class="rp-fg" cx="20" cy="20" r="16" style="stroke-dasharray:' + C + ';stroke-dashoffset:' + (C * (1 - p / 100)).toFixed(2) + '"/></svg><div class="ring-txt"><b>' + p + '%</b><small>complété</small></div></div>';
  }
  function regionCard(p) {
    const x = INDEX.get(p.id), done = isDone(p.id);
    return '<div class="region-card item' + (done ? ' done' : '') + '" data-id="' + esc(p.id) + '" style="--rc:' + (REGION_COLORS[p.id] || 'var(--accent)') + '">' +
      '<div class="rc-top"><button class="check" data-act="done" data-id="' + esc(p.id) + '" aria-pressed="' + done + '" aria-label="Marquer la région comme explorée">' + (done ? '✓' : '') + '</button>' +
      '<div class="rc-name it-title" data-act="open" data-id="' + esc(p.id) + '">' + esc(p.name) + '</div>' +
      '<button class="fav" data-act="fav" data-id="' + esc(p.id) + '" aria-pressed="' + isFav(p.id) + '" aria-label="Favori" style="width:30px;height:30px;font-size:16px">' + (isFav(p.id) ? '★' : '☆') + '</button></div>' +
      '<div class="rc-sum">' + esc(p.summary || '') + '</div>' +
      '<div class="rc-actions"><a class="btn small" href="#/carte/' + encodeURIComponent(p.id) + '">⌖ Voir sur la carte</a></div></div>';
  }
  function pageExplorer() {
    const all = Array.from(INDEX.values());
    const d = all.filter((x) => isDone(x.id)).length;
    const favs = Object.keys(S.fav).length;
    const sug = suggestions()[0];
    const started = d > 0;
    const cats = [['missions', 'Missions'], ['trophees', 'Trophées'], ['coffres', 'Coffres'], ['completion', '100 %']];
    return '<section class="hero"><div class="hero-top"><div><div class="eyebrow">GTA VI · Leonida</div><h1>Carnet Leonida</h1><p class="small">Ton compagnon <strong>100 % gratuit</strong> : aucun premium, aucun achat, aucune pub, aucun compte. Ta progression reste dans ce navigateur.</p></div>' + ringHtml(pct(d, all.length)) + '</div>' +
      '<div class="badges"><span class="badge free">Tout est gratuit</span><span class="badge">Hors ligne après la 1ʳᵉ ouverture</span><span class="badge">Export / import</span><span class="badge coral">Carte interactive</span></div>' +
      (sug ? '<div class="next-card"><div class="nx-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z"/></svg></div><div class="nx-body" data-act="open" data-id="' + esc(sug.x.id) + '"><small>' + (started ? 'Continuer' : 'Prochaine étape') + (sug.why ? ' · ' + esc(sug.why) : '') + '</small><strong>' + esc(sug.x.name) + '</strong></div><button class="check" data-act="done" data-id="' + esc(sug.x.id) + '" aria-pressed="' + isDone(sug.x.id) + '" aria-label="Marquer comme fait">' + (isDone(sug.x.id) ? '✓' : '') + '</button></div>' : '') +
      '</section>' +
      '<div class="quick">' +
      '<a href="#/carte"><svg viewBox="0 0 24 24"><path d="M9 4 3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5 9 4z"/><path d="M9 4v13M15 6.5v13"/></svg>Carte</a>' +
      '<a href="#/outil/missions"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg>Missions</a>' +
      '<a href="#/outil/coffres"><svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="12" cy="12" r="3"/></svg>Coffres</a>' +
      '<a href="#/outil/assistant"><svg viewBox="0 0 24 24"><path d="M12 3l2.2 5.3L20 9l-4.3 3.8L17 18l-5-3-5 3 1.3-5.2L4 9l5.8-.7z"/></svg>Assistant</a></div>' +
      '<div class="statgrid" style="margin-top:10px">' + cats.map(([id, lab]) => { const t = toolById(id); const it = toolItems(t) || []; const dd = it.filter((x) => isDone(x.id)).length; return '<a class="stat" href="#/outil/' + id + '"><b>' + dd + ' / ' + it.length + '</b><span class="small muted">' + lab + '</span>' + progressBar(dd, it.length) + '</a>'; }).join('') +
      '</div>' +
      '<div class="statgrid" style="margin-top:8px"><a class="stat" href="#/parcours"><b>' + favs + '</b><span class="small muted">favoris · voir mon parcours →</span></a>' +
      '<a class="stat" href="#/outil/planificateur"><b>' + S.routes.length + '</b><span class="small muted">tournée' + (S.routes.length > 1 ? 's' : '') + ' d\'exploration →</span></a></div>' +
      '<div class="sec-head"><h2>Régions de Leonida</h2><a href="#/carte">Ouvrir la carte →</a></div><p class="muted small">Les six régions présentées par le site officiel de Rockstar Games, sur une carte schématique non officielle.</p>' +
      '<div class="region-grid">' + D.places.map(regionCard).join('') + '</div>' + srcLine('rockstar-leonida') +
      '<div class="sec-head"><h2>Outils</h2><a href="#/outils">Tout voir →</a></div>' + toolsGrid(TOOLS.filter((t) => t.id !== 'sources' && t.id !== 'carte').slice(0, 6)) + footer();
  }
  function toolCount(t) {
    if (t.kind === 'routes') return S.routes.length + ' tournée' + (S.routes.length > 1 ? 's' : '');
    if (t.kind === 'collections') return S.collections.length + '';
    if (t.kind === 'goals') return S.goals.length + '';
    if (t.kind === 'custom') { const n = S.custom.filter((c) => c.cat === t.cat).length; return n ? n + ' fiche' + (n > 1 ? 's' : '') : 'à compléter'; }
    if (t.kind === 'map') return D.places.length + ' régions' + (S.places.length ? ' · ' + S.places.length + ' perso' : '');
    const items = toolItems(t);
    if (!items) return '';
    return items.filter((x) => isDone(x.id)).length + '/' + items.length;
  }
  function toolItems(t) {
    switch (t.kind) {
      case 'list': return D[t.data].map((x) => INDEX.get(x.id));
      case 'weapons': return D.weapons.map((x) => INDEX.get(x.id));
      case 'hundred': return D.hundred.map((x) => INDEX.get(x.id));
      case 'missables': return D.missables.map((x) => INDEX.get(x.id)).concat(missableWeapons.map((x) => INDEX.get(x.id)));
      case 'challenges': return D.challenges.map((x) => INDEX.get(x.id)).concat(S.custom.filter((c) => c.cat === 'defis').map((c) => INDEX.get(c.id)));
      case 'profile': return D.profile.map((x) => INDEX.get(x.id));
      default: return null;
    }
  }
  function toolsGrid(list) {
    return '<div class="grid">' + list.map((t) => { const it = toolItems(t); const mini = it && it.length ? '<span class="mini"><i style="width:' + pct(it.filter((x) => isDone(x.id)).length, it.length) + '%"></i></span>' : '';
      return '<a class="tile' + (t.kind === 'custom' ? ' todo' : '') + '" href="#/outil/' + t.id + '"><span class="count">' + esc(toolCount(t)) + '</span><span class="ico" aria-hidden="true">' + t.icon + '</span><strong>' + esc(t.title) + '</strong><small>' + esc(t.desc) + '</small>' + mini + '</a>'; }).join('') + '</div>';
  }
  function pageOutils() {
    return '<h1>Outils</h1><p class="muted small">Tous les outils sont gratuits et débloqués. Les tuiles en pointillés attendent des données vérifiées.</p>' + toolsGrid(TOOLS) + footer();
  }
  function pageDecouvrir() {
    return '<h1>Découvrir</h1><p class="muted small">Le jeu, ses personnages et ses régions, d\'après les sources officielles.</p>' +
      '<div class="card"><h3>Grand Theft Auto VI</h3><p class="small">Disponible sur PlayStation 5 et Xbox Series X|S depuis le 19 novembre 2026. L\'histoire suit Jason et Lucia, pris dans une conspiration criminelle à travers l\'État de Leonida.</p>' +
      srcLine('take2-launch') + srcLine('rockstar-vi') + '</div>' +
      '<h2>Personnages</h2><div class="list">' + D.characters.map((c) => itemRow(INDEX.get(c.id))).join('') + '</div>' + srcLine('rockstar-leonida') +
      '<h2>Régions</h2><div class="list">' + D.places.map((p) => itemRow(INDEX.get(p.id))).join('') + '</div>' +
      '<h2>À explorer ensuite</h2>' + toolsGrid(['missions', 'fins', 'profil', 'sources'].map(toolById)) + footer();
  }

  function pageList(t) {
    const items = D[t.data].map((x) => INDEX.get(x.id));
    const groups = uniq(items.map((x) => x.group));
    const shown = applyFilters(t.id, items, (x) => x.group, textOf);
    let extra = '';
    let html = listHeader(items, t.title, t.desc);
    if (t.id === 'missions') html += '<div class="notice"><strong>Données à compléter :</strong> la source liste le prologue et les chapitres 1 à 4 (90 entrées) et indique qu\'elle sera complétée. Les missions du chapitre 5 ne sont pas encore incluses.</div>';
    if (t.id === 'coffres') html += '<div class="notice"><strong>Liste partielle :</strong> la source précise que sa liste est en cours. « Random » veut dire que le code change et se trouve sur place grâce à l\'indice.</div>';
    if (t.id === 'triches') html += '<div class="notice small">Selon la source, utiliser une triche désactive la sauvegarde et les trophées. « TBA » = information pas encore publiée par la source.</div>';
    if (t.spoilers && S.settings.hideSpoilers && items.some(isSpoiler)) html += '<p class="small muted">Spoilers masqués : touche un texte flouté pour le lire. <button class="btn small" data-act="spoilers-off">Tout afficher</button></p>';
    html += filterBar(t.id, groups, extra);
    html += '<div class="list cols">' + (shown.length ? shown.map((x) => itemRow(x, { q: (ui[t.id] || {}).q })).join('') : '<div class="empty">Aucun résultat.</div>') + '</div>';
    html += srcLine(items[0] && items[0].source);
    return html + footer();
  }

  function pageWeapons() {
    const t = toolById('armes');
    const items = D.weapons.map((x) => INDEX.get(x.id));
    const groups = uniq(items.map((x) => x.group));
    const st = ui.armes || (ui.armes = { q: '', group: '', status: 'all' });
    const shown = applyFilters('armes', items, (x) => x.group, textOf);
    const veh = S.custom.filter((c) => c.cat === 'vehicules').map((c) => INDEX.get(c.id));
    return listHeader(items, t.title, t.desc) +
      '<div class="chips" style="margin:8px 0"><button class="chip" data-wtab="armes" aria-pressed="' + (st.tab !== 'vehicules') + '">Armes uniques (' + items.length + ')</button><button class="chip" data-wtab="vehicules" aria-pressed="' + (st.tab === 'vehicules') + '">Véhicules (' + veh.length + ')</button></div>' +
      (st.tab === 'vehicules'
        ? '<div class="notice"><strong>Données à compléter :</strong> aucune liste de véhicules vérifiée n\'est incluse (le 100 % demande 200 véhicules découverts, selon Eurogamer). ' + srcLine('eg-100') + '</div>' + customEditor('vehicules', veh)
        : filterBar('armes', groups, '<button class="chip" data-filter-s="armes" data-val="missable" aria-pressed="' + (st.status === 'missable') + '">Manquables</button>') +
          '<div class="list">' + (shown.length ? shown.map((x) => itemRow(x)).join('') : '<div class="empty">Aucun résultat.</div>') + '</div>' + srcLine('eg-weapons')) + footer();
  }

  function pageHundred() {
    const t = toolById('completion');
    const items = D.hundred.map((x) => INDEX.get(x.id));
    const shown = applyFilters('completion', items, () => '', textOf);
    return listHeader(items, t.title, 'Coche chaque critère quand il est atteint dans ta partie.') + filterBar('completion') +
      '<div class="list">' + (shown.length ? shown.map((x) => itemRow(x)).join('') : '<div class="empty">Aucun résultat.</div>') + '</div>' + srcLine('eg-100') + footer();
  }

  function pageMissables() {
    const t = toolById('manquables');
    const items = D.missables.map((x) => INDEX.get(x.id)).concat(missableWeapons.map((x) => INDEX.get(x.id)));
    const groups = ['Point de non-retour', 'Sauvegarde conseillée', 'Arme'];
    const shown = applyFilters('manquables', items, (x) => x._type === 'Arme' ? 'Arme' : x.group, textOf);
    return listHeader(items, t.title, t.desc) +
      (S.settings.hideSpoilers ? '<p class="small muted">Cette section contient des spoilers. <button class="btn small" data-act="spoilers-off">Afficher</button></p>' : '') +
      filterBar('manquables', groups) + '<div class="list">' + (shown.length ? shown.map((x) => itemRow(x)).join('') : '<div class="empty">Aucun résultat.</div>') + '</div>' +
      srcLine('eg-pnr') + srcLine('eg-weapons') +
      '<div class="notice"><strong>Données à compléter :</strong> missions secondaires manquables et autres objets manquables pas encore recensés ici.</div>' + footer();
  }

  function pageChallenges() {
    const t = toolById('defis');
    const items = toolItems(t);
    return listHeader(items, t.title, t.desc) +
      '<div class="notice"><strong>Données à compléter :</strong> seules les activités de défi citées par la liste des trophées sont incluses. La liste complète des défis n\'est pas encore intégrée ; ajoute les tiens ci-dessous.</div>' +
      '<div class="list">' + items.filter((x) => !x._custom).map((x) => itemRow(x)).join('') + '</div>' + srcLine('eg-trophies') +
      '<h2>Mes défis</h2>' + customEditor('defis', items.filter((x) => x._custom), true) + footer();
  }

  function pageProfile() {
    const t = toolById('profil');
    return '<h1>' + esc(t.title) + '</h1><p class="muted small">Jason et Lucia ont chacun leur profil, selon la violence de leurs crimes. Le profil influence le bonus de Focus et la fin obtenue.</p>' +
      '<div class="list">' + D.profile.map((p) => itemRow(INDEX.get(p.id))).join('') + '</div>' +
      '<div class="card"><h3>Où le voir en jeu</h3><p class="small">Dans le menu « Jason and Lucia », ou en maintenant la croix directionnelle droite : l\'icône sous chaque portrait est plus sombre et plus cornue quand le profil est plus violent (selon la source).</p></div>' + srcLine('eg-profile') + footer();
  }

  function customEditor(cat, items, skipList) {
    return (skipList ? '' : '') + '<form class="card" data-form="custom" data-cat="' + esc(cat) + '"><label class="lbl">Ajouter une fiche</label>' +
      '<input type="text" name="name" placeholder="Nom" required maxlength="120">' +
      '<label class="lbl">Groupe (facultatif)</label><input type="text" name="group" placeholder="Ex. : oiseaux, chapeaux…" maxlength="60">' +
      '<label class="lbl">Détail (facultatif)</label><input type="text" name="detail" placeholder="Où, comment…" maxlength="300">' +
      '<div class="row" style="margin-top:8px"><button class="btn primary" type="submit">Ajouter</button></div></form>' +
      '<div class="list">' + (items.length ? items.map((x) => itemRow(x)).join('') : '<div class="empty">Aucune fiche perso pour l\'instant.</div>') + '</div>';
  }
  function pageCustom(t) {
    const items = S.custom.filter((c) => c.cat === t.cat).map((c) => INDEX.get(c.id));
    const shown = applyFilters(t.id, items, (x) => x.group, textOf);
    const groups = uniq(items.map((x) => x.group));
    return listHeader(items, t.title, t.desc) + '<div class="notice"><strong>Données à compléter.</strong> ' + esc(t.todo) + '</div>' +
      (items.length ? filterBar(t.id, groups) : '') + customEditor(t.cat, shown) + footer();
  }

  function pageMap() { LC_MAP.setCtx(getMapCtx()); return LC_MAP.html(); }

  // ----- Collections -----
  function pageCollections(id) {
    if (id) {
      const c = S.collections.find((x) => x.id === id);
      if (!c) return '<h1>Collection introuvable</h1><a href="#/outil/collections">← Collections</a>';
      const items = c.items.map((i) => INDEX.get(i)).filter(Boolean);
      return '<h1>' + esc(c.name) + '</h1>' + listHeader(items, '', '').replace('<h1></h1>', '') +
        '<div class="row" style="margin:10px 0"><button class="btn small" data-act="rename-collection" data-id="' + c.id + '">Renommer</button><button class="btn small" data-act="add-to-collection" data-id="' + c.id + '">+ Ajouter des éléments</button><button class="btn small danger" data-act="del-collection" data-id="' + c.id + '">Supprimer</button></div>' +
        '<div class="list">' + (items.length ? items.map((x) => '<div>' + itemRow(x) + '<div class="row" style="justify-content:flex-end;margin-top:-4px"><button class="btn small" data-act="remove-from-collection" data-id="' + c.id + '" data-ref="' + esc(x.id) + '">Retirer de la collection</button></div></div>').join('') : '<div class="empty">Collection vide. Ajoute des éléments avec le bouton ci-dessus, ou depuis la fiche d\'un élément.</div>') + '</div>';
    }
    return '<h1>Collections</h1><p class="muted small">Regroupe librement missions, trophées, codes, lieux…</p>' +
      '<form class="card row" data-form="collection"><input type="text" name="name" placeholder="Nom de la collection" required maxlength="80" style="flex:1"><button class="btn primary" type="submit">Créer</button></form>' +
      '<div class="list">' + (S.collections.length ? S.collections.map((c) => { const d = c.items.filter(isDone).length; return '<a class="card" style="display:block;text-decoration:none;color:inherit" href="#/outil/collections/' + c.id + '"><div class="row between"><strong>' + esc(c.name) + '</strong><span class="small muted">' + d + ' / ' + c.items.length + '</span></div>' + progressBar(d, c.items.length) + '</a>'; }).join('') : '<div class="empty">Aucune collection.</div>') + '</div>';
  }

  // ----- Parcours / tournées -----
  function routeStats(r) { const d = r.stops.filter((s) => s.done).length; return { d, n: r.stops.length }; }
  function pageRoutes(id) {
    if (id) {
      const r = S.routes.find((x) => x.id === id);
      if (!r) return '<h1>Tournée introuvable</h1><a href="#/outil/planificateur">← Planificateur</a>';
      const st = routeStats(r);
      return '<h1>' + esc(r.name) + '</h1><div class="row between small muted"><span>' + st.n + ' étape' + (st.n > 1 ? 's' : '') + '</span><span>' + st.d + ' / ' + st.n + ' faites</span></div>' + progressBar(st.d, st.n) +
        '<div class="row" style="margin:10px 0"><button class="btn small" data-act="rename-route" data-id="' + r.id + '">Renommer</button><button class="btn small danger" data-act="del-route" data-id="' + r.id + '">Supprimer</button></div>' +
        '<form class="card" data-form="stop" data-id="' + r.id + '"><label class="lbl">Ajouter une étape libre</label><div class="row"><input type="text" name="label" required maxlength="120" placeholder="Ex. : passer au stand de tir" style="flex:1"><button class="btn primary" type="submit">Ajouter</button></div>' +
        '<div class="row" style="margin-top:8px"><button class="btn small" type="button" data-act="pick-stop" data-id="' + r.id + '">+ Depuis mes favoris / éléments</button><button class="btn small" type="button" data-act="optimize-route" data-id="' + r.id + '" title="Sans coordonnées, le tri se fait par ordre alphabétique">Trier A→Z (sans faites)</button></div></form>' +
        '<div class="steps">' + (r.stops.length ? r.stops.map((s, i) => '<div class="step"><span class="n">' + (i + 1) + '</span><button class="check" data-act="stop-done" data-id="' + r.id + '" data-stop="' + s.id + '" aria-pressed="' + s.done + '">' + (s.done ? '✓' : '') + '</button>' +
          '<div style="flex:1;min-width:0;' + (s.done ? 'text-decoration:line-through' : '') + '">' + (s.ref && INDEX.get(s.ref) ? '<a href="#" data-act="open" data-id="' + esc(s.ref) + '">' + esc(label(s.ref)) + '</a>' : esc(s.label)) + '</div>' +
          '<button class="btn small" data-act="stop-up" data-id="' + r.id + '" data-stop="' + s.id + '" aria-label="Monter"' + (i === 0 ? ' disabled' : '') + '>↑</button><button class="btn small" data-act="stop-down" data-id="' + r.id + '" data-stop="' + s.id + '" aria-label="Descendre"' + (i === r.stops.length - 1 ? ' disabled' : '') + '>↓</button>' +
          '<button class="btn small danger" data-act="stop-del" data-id="' + r.id + '" data-stop="' + s.id + '" aria-label="Supprimer l\'étape">✕</button></div>').join('') : '<div class="empty">Aucune étape.</div>') + '</div>' +
        '<p class="src">Optimiseur d\'itinéraire : sans coordonnées de carte vérifiées, le tri proposé est alphabétique et non géographique.</p>';
    }
    return '<h1>Planificateur d\'exploration</h1><p class="muted small">Prépare tes tournées, ordonne les étapes et coche-les en chemin.</p>' +
      '<form class="card row" data-form="route"><input type="text" name="name" placeholder="Nom de la tournée" required maxlength="80" style="flex:1"><button class="btn primary" type="submit">Créer</button></form>' +
      '<div class="list">' + (S.routes.length ? S.routes.map((r) => { const st = routeStats(r); return '<a class="card" style="display:block;text-decoration:none;color:inherit" href="#/outil/planificateur/' + r.id + '"><div class="row between"><strong>' + esc(r.name) + '</strong><span class="small muted">' + st.d + ' / ' + st.n + '</span></div>' + progressBar(st.d, st.n) + '</a>'; }).join('') : '<div class="empty">Aucune tournée.</div>') + '</div>';
  }

  function pageGoals() {
    return '<h1>Objectifs</h1><p class="muted small">Fixe-toi des objectifs (avec compteur facultatif).</p>' +
      '<form class="card" data-form="goal"><label class="lbl">Objectif</label><input type="text" name="title" required maxlength="120" placeholder="Ex. : finir les missions du chapitre 2">' +
      '<label class="lbl">Cible du compteur (1 = simple case)</label><input type="number" name="target" min="1" value="1">' +
      '<div class="row" style="margin-top:8px"><button class="btn primary" type="submit">Ajouter</button></div></form>' +
      '<div class="list">' + (S.goals.length ? S.goals.map((g) => { const done = g.done || g.value >= g.target; return '<div class="item' + (done ? ' done' : '') + '"><button class="check" data-act="goal-done" data-id="' + g.id + '" aria-pressed="' + done + '">' + (done ? '✓' : '') + '</button>' +
        '<div class="it-body" style="cursor:default"><div class="it-title">' + esc(g.title) + '</div>' + (g.target > 1 ? '<div class="it-sub">' + g.value + ' / ' + g.target + '</div>' + progressBar(Math.min(g.value, g.target), g.target) : '') + '</div>' +
        (g.target > 1 ? '<button class="btn small" data-act="goal-minus" data-id="' + g.id + '">−</button><button class="btn small" data-act="goal-plus" data-id="' + g.id + '">+</button>' : '') +
        '<button class="btn small danger" data-act="goal-del" data-id="' + g.id + '" aria-label="Supprimer">✕</button></div>'; }).join('') : '<div class="empty">Aucun objectif.</div>') + '</div>';
  }

  function suggestions() {
    const out = [];
    const nextMission = D.missions.map((m) => INDEX.get(m.id)).find((m) => !isDone(m.id));
    if (nextMission) out.push({ why: 'Prochaine mission non cochée dans l\'ordre de l\'histoire', x: nextMission });
    Object.keys(S.fav).filter((id) => !isDone(id) && INDEX.get(id)).slice(0, 5).forEach((id) => out.push({ why: 'Favori pas encore fait', x: INDEX.get(id) }));
    S.routes.forEach((r) => { const s = r.stops.find((s) => !s.done && s.ref && INDEX.get(s.ref) && !isDone(s.ref)); if (s) out.push({ why: 'Prochaine étape de la tournée « ' + r.name + ' »', x: INDEX.get(s.ref) }); });
    [['hundred', 'Critère du 100 % restant'], ['trophies', 'Trophée restant'], ['safes', 'Coffre non coché']].forEach(([k, why]) => { const x = D[k].map((i) => INDEX.get(i.id)).find((i) => !isDone(i.id) && !out.some((o) => o.x.id === i.id)); if (x) out.push({ why, x }); });
    return out;
  }
  function pageAssistant() {
    const sug = suggestions();
    return '<h1>Assistant de complétion</h1><p class="muted small">Suggestions calculées uniquement à partir de tes coches, favoris et tournées. Rien n\'est envoyé en ligne.</p>' +
      (sug.length ? sug.map((s) => '<p class="small muted" style="margin:10px 0 4px">' + esc(s.why) + '</p>' + itemRow(s.x)).join('') : '<div class="empty">Tout est coché 🎉</div>') +
      '<h2>Avancement par outil</h2>' + progressByTool() + footer();
  }
  function progressByTool() {
    const rows = TOOLS.filter((t) => toolItems(t) && toolItems(t).length).map((t) => { const it = toolItems(t); const d = it.filter((x) => isDone(x.id)).length; return '<a class="card" style="display:block;text-decoration:none;color:inherit" href="#/outil/' + t.id + '"><div class="row between"><span>' + t.icon + ' ' + esc(t.title) + '</span><span class="small muted">' + d + ' / ' + it.length + '</span></div>' + progressBar(d, it.length) + '</a>'; });
    return '<div class="list">' + rows.join('') + '</div>';
  }

  function pageParcours() {
    const favs = Object.keys(S.fav).map((id) => INDEX.get(id)).filter(Boolean);
    const recent = S.recent.map((id) => INDEX.get(id)).filter(Boolean).slice(0, 6);
    const notes = Object.keys(S.notes).filter((id) => S.notes[id] && INDEX.get(id));
    const sug = suggestions().slice(0, 3);
    return '<h1>Mon parcours</h1>' + progressByTool() +
      '<h2>Suggestions</h2>' + (sug.length ? sug.map((s) => '<p class="small muted" style="margin:8px 0 4px">' + esc(s.why) + '</p>' + itemRow(s.x)).join('') : '<p class="muted">Rien à suggérer.</p>') +
      '<h2>Favoris (' + favs.length + ')</h2><div class="list">' + (favs.length ? favs.map((x) => itemRow(x)).join('') : '<div class="empty">Touche ☆ sur un élément pour l\'ajouter aux favoris.</div>') + '</div>' +
      '<h2>Mes tournées</h2>' + (S.routes.length ? '<div class="list">' + S.routes.map((r) => { const st = routeStats(r); return '<a class="card" style="display:block;text-decoration:none;color:inherit" href="#/outil/planificateur/' + r.id + '"><div class="row between"><strong>' + esc(r.name) + '</strong><span class="small muted">' + st.d + ' / ' + st.n + '</span></div>' + progressBar(st.d, st.n) + '</a>'; }).join('') + '</div>' : '<p class="muted small">Aucune tournée. <a href="#/outil/planificateur">Créer une tournée</a></p>') +
      '<h2>Mes objectifs</h2><p class="small"><a href="#/outil/objectifs">' + S.goals.filter((g) => !(g.done || g.value >= g.target)).length + ' objectif(s) en cours →</a></p>' +
      '<h2>Vus récemment</h2><div class="list">' + (recent.length ? recent.map((x) => itemRow(x)).join('') : '<div class="empty">Aucun élément consulté.</div>') + '</div>' +
      '<h2>Notes (' + notes.length + ')</h2><div class="list">' + (notes.length ? notes.map((id) => '<div class="card"><a href="#" data-act="open" data-id="' + esc(id) + '"><strong>' + esc(label(id)) + '</strong></a><p class="small muted">' + esc(S.notes[id]) + '</p></div>').join('') : '<div class="empty">Aucune note.</div>') + '</div>' +
      '<h2>Sauvegarde</h2><div class="row"><button class="btn" data-act="export">Exporter ma progression</button><button class="btn" data-act="settings">Importer / réglages</button></div>' + footer();
  }

  function pageSearch() {
    const st = ui.recherche || (ui.recherche = { q: '', group: '', status: 'all' });
    const all = Array.from(INDEX.values());
    const types = uniq(all.map((x) => x._type));
    const shown = st.q || st.group || st.status !== 'all' ? applyFilters('recherche', all, (x) => x._type, (x) => x.name + ' ' + textOf(x)) : [];
    return '<h1>Recherche</h1>' + filterBar('recherche', types) +
      (shown.length ? '<p class="small muted">' + shown.length + ' résultat' + (shown.length > 1 ? 's' : '') + '</p><div class="list">' + shown.slice(0, 200).map((x) => '<div><div class="small muted" style="margin:4px 0 2px 4px">' + esc(x._type) + '</div>' + itemRow(x, { q: st.q }) + '</div>').join('') + (shown.length > 200 ? '<p class="small muted">Affichage limité aux 200 premiers résultats : précise ta recherche.</p>' : '') + '</div>'
        : '<div class="empty">' + (st.q || st.group ? 'Aucun résultat.' : 'Tape un mot (mission, trophée, code, personnage…) ou choisis un type.') + '</div>') + footer();
  }

  function pageSources() {
    const counts = [['Personnages', D.characters.length], ['Régions', D.places.length], ['Missions', D.missions.length], ['Trophées', D.trophies.length], ['Codes de triche', D.cheats.length], ['Coffres', D.safes.length], ['Critères 100 %', D.hundred.length], ['Points de non-retour / sauvegardes', D.missables.length], ['Fins', D.endings.length], ['Niveaux de profil criminel', D.profile.length], ['Armes uniques', D.weapons.length], ['Défis cités', D.challenges.length]];
    return '<h1>Sources et données</h1><p class="small">Chaque donnée vient d\'une source publique, citée avec son lien. Les textes descriptifs en français sont des résumés ; les noms de missions, trophées, armes et codes sont repris tels que publiés (en anglais).</p>' +
      '<h2>Données incluses</h2><div class="card"><dl class="kv">' + counts.map(([k, v]) => '<dt>' + esc(k) + '</dt><dd>' + v + '</dd>').join('') + '</dl></div>' +
      '<h2>Données à compléter</h2><ul class="small"><li>Missions du chapitre 5 (absentes de la source au 17 déc. 2026).</li><li>Véhicules (aucune liste vérifiée incluse).</li><li>Liste complète des défis.</li><li>Bestiaire, outils et équipement, accessoires.</li><li>Coordonnées officielles des lieux sur la carte (la carte intégrée est schématique : repères regroupés par région).</li><li>Combinaisons de triches marquées « TBA » par la source.</li><li>Coffres : liste en cours côté source.</li></ul>' +
      '<h2>Sources</h2><div class="list">' + Object.keys(D.sources).map((k) => '<div class="card small"><a href="' + esc(D.sources[k].url) + '" target="_blank" rel="noopener noreferrer">' + esc(D.sources[k].name) + '</a></div>').join('') + '</div>' + footer();
  }

  function footer() {
    return '<div class="footer-note">Carnet Leonida est un projet de fans, non officiel, sans lien avec Rockstar Games ni Take-Two Interactive. Grand Theft Auto, GTA et Grand Theft Auto VI sont des marques de Take-Two Interactive, citées seulement pour nommer le jeu. Aucun contenu graphique du jeu n\'est utilisé. Version ' + APP_VERSION + ' — disponible gratuitement en ligne, fonctionne aussi hors ligne.</div>';
  }

  // ---------- Fiche détail ----------
  const sheet = $('#sheet');
  function detailHtml(x) {
    const rows = [];
    const add = (k, v) => { if (v != null && v !== '' && !(Array.isArray(v) && !v.length)) rows.push('<dt>' + esc(k) + '</dt><dd>' + v + '</dd>'); };
    const hide = S.settings.hideSpoilers && isSpoiler(x);
    const sp = (h) => hide ? '<span class="spoilerbox" data-act="reveal">' + h + '</span>' : h;
    switch (x._type) {
      case 'Mission': add('Chapitre', esc(x.group)); add('Personnage', esc(x.character)); if (x.alt) add('Aussi appelé', esc(x.alt)); add('Objectifs (source)', '<ul>' + x.objectives.map((o) => '<li>' + esc(o) + '</li>').join('') + '</ul>'); break;
      case 'Trophée': add('Rang', esc(x.grade + (x.score ? ' · ' + x.score + ' pts' : ''))); add('Type', esc(x.group)); add('Condition', sp(esc(x.unlock))); break;
      case 'Code de triche': add('Catégorie', esc(x.group)); add('Effet', esc(x.effect)); add('Déblocage', esc(x.unlock === 'TBA' ? 'Non publié par la source (TBA)' : x.unlock));
        add('Combinaison', x.controls === 'TBA' ? 'Non publiée par la source (TBA)' : '<span class="code">' + esc(x.controls.split(', ').map(dirFr).join(' · ')) + '</span><div class="small muted">Original : ' + esc(x.controls) + '</div>'); break;
      case 'Coffre': add('Région', esc(x.group)); add('Code', '<span class="code">' + esc(/random/i.test(x.code) ? 'Aléatoire (' + x.code + ')' : x.code) + '</span>'); add('Où trouver le code', esc(x.hint)); break;
      case 'Critère 100 %': add('Objectif', esc(x.target)); break;
      case 'Manquable': add('Type', esc(x.group)); add('Quand sauvegarder', sp(esc(x.save))); add('Conseils', sp('<ul>' + x.advice.map((o) => '<li>' + esc(o) + '</li>').join('') + '</ul>')); break;
      case 'Fin': add('Type', esc(x.group)); add('Conditions', sp('<ul>' + x.requirements.filter((r) => r !== 'Decisions:').map((o) => '<li>' + esc(o) + '</li>').join('') + '</ul>')); break;
      case 'Défi': add('Détail', esc(x.detail)); break;
      case 'Profil criminel': add('Comment on y arrive', esc(x.achieved)); add('Bonus de Focus', esc(x.bonus)); break;
      case 'Arme': add('Type', esc(x.type)); if (x.stats && Object.keys(x.stats).length) add('Stats (source)', esc(Object.entries(x.stats).map(([k, v]) => ({ DMG: 'Dégâts', ACC: 'Précision', HDL: 'Maniabilité', RNG: 'Portée', MAG: 'Chargeur' }[k] || k) + ' ' + v).join(' · '))); add('Où la trouver', esc(x.location)); if (x.missable) add('Manquable', 'Oui, selon la source'); break;
      default: add('Groupe', esc(x.group)); add('Description', esc(x.summary || x.detail || x.note));
    }
    const inCols = S.collections.filter((c) => c.items.includes(x.id)).map((c) => c.name);
    return '<div class="sheet-head"><h2 id="sheetTitle" style="margin:0">' + esc(x.name) + '</h2><button class="iconbtn" data-act="close-sheet" aria-label="Fermer">✕</button></div>' +
      '<div class="sheet-body"><div class="badges" style="margin-bottom:8px"><span class="badge">' + esc(x._type) + '</span>' + (x._custom ? '<span class="badge">perso</span>' : '') + (isSpoiler(x) ? '<span class="badge spoil">spoil</span>' : '') + '</div>' +
      '<dl class="kv">' + rows.join('') + '</dl>' +
      '<div class="row" style="margin-top:12px"><button class="btn ' + (isDone(x.id) ? '' : 'primary') + '" data-act="done" data-id="' + esc(x.id) + '">' + (isDone(x.id) ? '✓ Fait — décocher' : 'Marquer comme fait') + '</button>' +
      '<button class="btn" data-act="fav" data-id="' + esc(x.id) + '">' + (isFav(x.id) ? '★ Favori' : '☆ Ajouter aux favoris') + '</button></div>' +
      '<label class="lbl" for="noteArea">Ma note</label><textarea id="noteArea" data-note="' + esc(x.id) + '" maxlength="2000" placeholder="Écris ta note ici…">' + esc(S.notes[x.id] || '') + '</textarea>' +
      '<label class="lbl">Collections' + (inCols.length ? ' : ' + esc(inCols.join(', ')) : '') + '</label>' +
      (S.collections.length ? '<div class="chips">' + S.collections.map((c) => '<button class="chip" data-act="toggle-in-collection" data-id="' + c.id + '" data-ref="' + esc(x.id) + '" aria-pressed="' + c.items.includes(x.id) + '">' + esc(c.name) + '</button>').join('') + '</div>' : '<p class="small muted">Aucune collection. <a href="#/outil/collections" data-act="close-sheet">Créer une collection</a></p>') +
      '<label class="lbl">Tournées</label>' + (S.routes.length ? '<div class="chips">' + S.routes.map((r) => '<button class="chip" data-act="add-to-route" data-id="' + r.id + '" data-ref="' + esc(x.id) + '">+ ' + esc(r.name) + '</button>').join('') + '</div>' : '<p class="small muted">Aucune tournée. <a href="#/outil/planificateur" data-act="close-sheet">Créer une tournée</a></p>') +
      (window.LC_MAP && (LC_MAP.setCtx(getMapCtx()), LC_MAP.hasPin(x.id)) ? '<div class="row" style="margin-top:10px"><a class="btn small" href="#/carte/' + encodeURIComponent(x.id) + '" data-act="close-sheet">⌖ Voir sur la carte</a></div>' : '') +
      (x._custom ? '<div class="row" style="margin-top:12px"><button class="btn small danger" data-act="del-custom" data-id="' + esc(x.id) + '">Supprimer cette fiche perso</button></div>' : '') +
      srcLine(x.source) + '</div>';
  }
  function dirFr(d) { return { Up: 'Haut', Down: 'Bas', Left: 'Gauche', Right: 'Droite' }[d] || d; }
  let openId = null;
  function openDetail(id) {
    const x = INDEX.get(id); if (!x) return;
    openId = id; addRecent(id);
    sheet.innerHTML = detailHtml(x);
    if (!sheet.open) sheet.showModal();
  }
  function refreshSheet() { if (openId && sheet.open && INDEX.get(openId)) { const ta = $('#noteArea', sheet); const pos = ta ? ta.selectionStart : null; sheet.innerHTML = detailHtml(INDEX.get(openId)); if (pos != null && $('#noteArea', sheet)) { $('#noteArea', sheet).focus(); } } }

  // ---------- Réglages / export / import ----------
  function openSettings() {
    openId = null;
    sheet.innerHTML = '<div class="sheet-head"><h2 id="sheetTitle" style="margin:0">Réglages et sauvegarde</h2><button class="iconbtn" data-act="close-sheet" aria-label="Fermer">✕</button></div><div class="sheet-body">' +
      '<label class="row"><input type="checkbox" data-act="toggle-spoilers" ' + (S.settings.hideSpoilers ? 'checked' : '') + '> Masquer les spoilers (trophées cachés, fins, manquables)</label>' +
      '<h3 style="margin-top:14px">Progression</h3><p class="small muted">Enregistrée uniquement dans ce navigateur (localStorage). Exporte-la pour la garder ou la passer sur un autre appareil.</p>' +
      '<div class="row"><button class="btn primary" data-act="export">Exporter (.json)</button><label class="btn">Importer…<input type="file" accept="application/json,.json" data-act="import" hidden></label></div>' +
      '<h3 style="margin-top:14px">Installation</h3><p class="small muted">Sur téléphone : menu du navigateur → « Ajouter à l\'écran d\'accueil ». L\'app fonctionne ensuite hors ligne.</p>' +
      '<h3 style="margin-top:14px">Zone dangereuse</h3><button class="btn danger" data-act="reset">Effacer toute ma progression</button>' +
      '<p class="src">Dernière modification : ' + esc(S.updatedAt ? new Date(S.updatedAt).toLocaleString('fr-CH') : '—') + '</p></div>';
    if (!sheet.open) sheet.showModal();
  }
  function exportData() {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); const d = new Date(); const pad = (n) => String(n).padStart(2, '0');
    a.href = URL.createObjectURL(blob); a.download = 'carnet-leonida-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + '.json';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast('Export lancé');
  }
  function importData(file) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const o = JSON.parse(r.result);
        if (!o || o.app !== 'carnet-leonida') throw new Error('Ce fichier n\'est pas une sauvegarde Carnet Leonida.');
        const next = sanitize(o);
        if (!confirm('Importer cette sauvegarde ? Elle remplacera la progression actuelle de ce navigateur.')) return;
        S = next; save(); reindexCustom(); render(); if (sheet.open) sheet.close(); toast('Progression importée');
      } catch (e) { alert('Import impossible : ' + (e.message || 'fichier invalide')); }
    };
    r.readAsText(file);
  }

  // ---------- Routeur ----------
  function parseHash() { const h = location.hash.replace(/^#\/?/, ''); return h.split('/').filter(Boolean).map(decodeURIComponent); }
  let lastRoute = '';
  function updateHeaderProgress() {
    const all = INDEX.size; let d = 0; for (const id of INDEX.keys()) if (S.done[id]) d++;
    const p = pct(d, all); const ring = $('#hdrRing'); if (ring) ring.style.strokeDashoffset = (100.53 * (1 - p / 100)).toFixed(2);
    const t = $('#hdrPct'); if (t) t.textContent = p + '%';
    const hp = $('#hdrProg'); if (hp) hp.setAttribute('aria-label', 'Progression globale : ' + p + ' %');
  }
  let _mapCtx = null;
  function getMapCtx() {
    if (!_mapCtx) _mapCtx = { D, INDEX, get S() { return S; }, set S(v) { S = v; }, isDone, isFav, save, esc, norm, uid, pct, toast, itemRow, subtitle, srcLine, progressBar, footer, reindexCustom, render: () => render(), highlight };
    return _mapCtx;
  }
  function render() {
    reindexCustom();
    const p = parseHash();
    let html = '', title = 'Carnet Leonida', tab = 'explorer', back = false;
    if (p[0] === 'parcours') { html = pageParcours(); title = 'Mon parcours'; tab = 'parcours'; }
    else if (p[0] === 'decouvrir') { html = pageDecouvrir(); title = 'Découvrir'; tab = 'decouvrir'; back = true; }
    else if (p[0] === 'outils') { html = pageOutils(); title = 'Outils'; tab = 'outils'; }
    else if (p[0] === 'recherche') { html = pageSearch(); title = 'Recherche'; tab = 'recherche'; }
    else if (p[0] === 'carte') { html = pageMap(); title = 'Carte'; tab = 'carte'; if (p[1]) back = true; }
    else if (p[0] === 'outil' && toolById(p[1])) {
      const t = toolById(p[1]); title = t.title; tab = 'outils'; back = true;
      if (t.kind === 'list') html = pageList(t);
      else if (t.kind === 'weapons') html = pageWeapons();
      else if (t.kind === 'hundred') html = pageHundred();
      else if (t.kind === 'missables') html = pageMissables();
      else if (t.kind === 'challenges') html = pageChallenges();
      else if (t.kind === 'profile') html = pageProfile();
      else if (t.kind === 'custom') html = pageCustom(t);
      else if (t.kind === 'map') { html = pageMap(); tab = 'carte'; }
      else if (t.kind === 'sources') html = pageSources();
      else if (t.kind === 'collections') html = pageCollections(p[2]);
      else if (t.kind === 'routes') html = pageRoutes(p[2]);
      else if (t.kind === 'goals') html = pageGoals();
      else if (t.kind === 'assistant') html = pageAssistant();
      if (p[2]) back = true;
    } else { html = pageExplorer(); }
    const routeKey = p.join('/');
    const y = window.scrollY;
    const active = document.activeElement;
    const focusSel = active && active.dataset && active.dataset.filterQ ? active.dataset.filterQ : null;
    const caret = focusSel ? active.selectionStart : null;
    const isMap = /map-page/.test(html.slice(0, 40));
    if (!isMap && window.LC_MAP) LC_MAP.unmount();
    view.innerHTML = html;
    if (isMap) LC_MAP.mount(getMapCtx(), (p[0] === 'carte' && p[1]) ? p[1] : (p[0] === 'outil' && p[1] === 'carte' && p[2]) ? p[2] : null);
    view.classList.remove('view-anim'); if (routeKey !== lastRoute) { void view.offsetWidth; view.classList.add('view-anim'); }
    updateHeaderProgress();
    $('#pageTitle').textContent = title;
    $('#btnBack').hidden = !back;
    document.querySelectorAll('.tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.tab === tab));
    if (routeKey !== lastRoute) { window.scrollTo(0, 0); lastRoute = routeKey; } else window.scrollTo(0, y);
    if (focusSel) { const inp = view.querySelector('[data-filter-q="' + focusSel + '"]'); if (inp) { inp.focus(); try { inp.setSelectionRange(caret, caret); } catch (e) {} } }
  }

  // Mise à jour ciblée après coche / favori (évite de reconstruire toute la page)
  function currentFilterStatus() {
    const p = parseHash();
    const key = p[0] === 'outil' ? p[1] : p[0] === 'recherche' ? 'recherche' : null;
    return key && ui[key] ? ui[key].status : 'all';
  }
  function patchToggle(id) {
    const st = currentFilterStatus();
    if (st === 'todo' || st === 'done' || st === 'fav') return false; // la liste filtrée change : rendu complet
    if (parseHash()[0] === 'parcours' || (parseHash()[0] === 'outil' && ['assistant'].includes(parseHash()[1]))) return false;
    const done = isDone(id), fav = isFav(id);
    document.querySelectorAll('.item[data-id="' + CSS.escape(id) + '"]').forEach((row) => {
      row.classList.toggle('done', done);
      const c = row.querySelector('.check[data-act="done"]'); if (c) { c.setAttribute('aria-pressed', String(done)); c.textContent = done ? '✓' : ''; }
      const f = row.querySelector('.fav[data-act="fav"]'); if (f) { f.setAttribute('aria-pressed', String(fav)); f.textContent = fav ? '★' : '☆'; }
    });
    // widget « Continuer » et autres boutons
    document.querySelectorAll('.next-card .check[data-id="' + CSS.escape(id) + '"]').forEach((c) => { c.setAttribute('aria-pressed', String(done)); c.textContent = done ? '✓' : ''; });
    return true;
  }
  function updateLive() {
    updateHeaderProgress();
    // compteur d'en-tête de liste
    const lc = view.querySelector('[data-lh-count]');
    if (lc) {
      const ids = Array.from(view.querySelectorAll('.list .item[data-id]')).map((r) => r.dataset.id);
      const m = lc.textContent.match(/\/ (\d+) faits/);
      if (m && ids.length === +m[1]) { const d = ids.filter(isDone).length; lc.textContent = d + ' / ' + ids.length + ' faits (' + pct(d, ids.length) + ' %)'; const bar = view.querySelector('[data-lh-bar]'); if (bar) { bar.setAttribute('aria-valuenow', pct(d, ids.length)); bar.firstElementChild.style.width = pct(d, ids.length) + '%'; } }
    }
  }

  // ---------- Événements ----------
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act],[data-filter-g],[data-filter-s],[data-wtab]');
    if (!el) {
      const sp = e.target.closest('.spoilerbox'); if (sp) sp.classList.remove('spoilerbox');
      return;
    }
    if (el.dataset.filterG !== undefined) { const k = el.dataset.filterG; (ui[k] = ui[k] || { q: '', group: '', status: 'all' }).group = el.dataset.val; render(); return; }
    if (el.dataset.filterS !== undefined) { const k = el.dataset.filterS; (ui[k] = ui[k] || { q: '', group: '', status: 'all' }).status = el.dataset.val; render(); return; }
    if (el.dataset.wtab) { (ui.armes = ui.armes || { q: '', group: '', status: 'all' }).tab = el.dataset.wtab; render(); return; }
    const act = el.dataset.act, id = el.dataset.id;
    if (el.tagName === 'A' && !(el.getAttribute('href') || '').startsWith('#/')) e.preventDefault();
    switch (act) {
      case 'done': toggleDone(id); toast(isDone(id) ? '✓ Coché' : 'Décoché'); if (!patchToggle(id)) render(); else updateLive(); refreshSheet(); if (window.LC_MAP && LC_MAP.isMounted()) LC_MAP.refresh(); break;
      case 'fav': toggleFav(id); toast(isFav(id) ? '★ Ajouté aux favoris' : 'Retiré des favoris'); if (!patchToggle(id)) render(); else updateLive(); refreshSheet(); if (window.LC_MAP && LC_MAP.isMounted()) LC_MAP.refresh(); break;
      case 'open': openDetail(id); break;
      case 'reveal': el.classList.remove('spoilerbox'); break;
      case 'close-sheet': if (sheet.open) sheet.close(); break;
      case 'spoilers-off': S.settings.hideSpoilers = false; save(); render(); break;
      case 'settings': openSettings(); break;
      case 'export': exportData(); break;
      case 'reset': if (confirm('Effacer toute la progression, les favoris, notes, collections et tournées de ce navigateur ?')) { S = defaultState(); save(); reindexCustom(); render(); if (sheet.open) sheet.close(); toast('Progression effacée'); } break;
      case 'toggle-in-collection': { const c = S.collections.find((c) => c.id === id); if (!c) break; const ref = el.dataset.ref; c.items = c.items.includes(ref) ? c.items.filter((i) => i !== ref) : c.items.concat([ref]); save(); refreshSheet(); render(); break; }
      case 'remove-from-collection': { const c = S.collections.find((c) => c.id === id); if (c) { c.items = c.items.filter((i) => i !== el.dataset.ref); save(); render(); } break; }
      case 'add-to-collection': pickItems('Ajouter à la collection', (ref) => { const c = S.collections.find((c) => c.id === id); if (c && !c.items.includes(ref)) { c.items.push(ref); save(); } }, () => { const c = S.collections.find((c) => c.id === id); return c ? c.items : []; }); break;
      case 'rename-collection': { const c = S.collections.find((c) => c.id === id); const n = c && prompt('Nouveau nom', c.name); if (n && n.trim()) { c.name = n.trim(); save(); render(); } break; }
      case 'del-collection': if (confirm('Supprimer cette collection ? (les éléments eux-mêmes sont conservés)')) { S.collections = S.collections.filter((c) => c.id !== id); save(); location.hash = '#/outil/collections'; } break;
      case 'add-to-route': { const r = S.routes.find((r) => r.id === id); if (r) { r.stops.push({ id: uid('s'), ref: el.dataset.ref, label: label(el.dataset.ref), done: false }); save(); toast('Ajouté à « ' + r.name + ' »'); } break; }
      case 'pick-stop': pickItems('Ajouter une étape', (ref) => { const r = S.routes.find((r) => r.id === id); if (r) { r.stops.push({ id: uid('s'), ref, label: label(ref), done: false }); save(); } }, () => []); break;
      case 'rename-route': { const r = S.routes.find((r) => r.id === id); const n = r && prompt('Nouveau nom', r.name); if (n && n.trim()) { r.name = n.trim(); save(); render(); } break; }
      case 'del-route': if (confirm('Supprimer cette tournée ?')) { S.routes = S.routes.filter((r) => r.id !== id); save(); location.hash = '#/outil/planificateur'; } break;
      case 'stop-done': { const r = S.routes.find((r) => r.id === id); const s = r && r.stops.find((s) => s.id === el.dataset.stop); if (s) { s.done = !s.done; save(); render(); } break; }
      case 'stop-up': case 'stop-down': { const r = S.routes.find((r) => r.id === id); if (!r) break; const i = r.stops.findIndex((s) => s.id === el.dataset.stop); const j = act === 'stop-up' ? i - 1 : i + 1; if (i >= 0 && j >= 0 && j < r.stops.length) { const tmp = r.stops[i]; r.stops[i] = r.stops[j]; r.stops[j] = tmp; save(); render(); } break; }
      case 'stop-del': { const r = S.routes.find((r) => r.id === id); if (r) { r.stops = r.stops.filter((s) => s.id !== el.dataset.stop); save(); render(); } break; }
      case 'optimize-route': { const r = S.routes.find((r) => r.id === id); if (r) { const dn = r.stops.filter((s) => s.done); const todo = r.stops.filter((s) => !s.done).sort((a, b) => (a.ref ? label(a.ref) : a.label).localeCompare(b.ref ? label(b.ref) : b.label, 'fr')); r.stops = dn.concat(todo); save(); render(); toast('Étapes restantes triées A→Z'); } break; }
      case 'goal-done': { const g = S.goals.find((g) => g.id === id); if (g) { const done = g.done || g.value >= g.target; if (done) { g.done = false; if (g.value >= g.target) g.value = 0; } else { g.done = true; if (g.target > 1) g.value = g.target; } save(); render(); } break; }
      case 'goal-plus': { const g = S.goals.find((g) => g.id === id); if (g) { g.value = Math.min(g.target, g.value + 1); if (g.value >= g.target) g.done = true; save(); render(); } break; }
      case 'goal-minus': { const g = S.goals.find((g) => g.id === id); if (g) { g.value = Math.max(0, g.value - 1); g.done = false; save(); render(); } break; }
      case 'goal-del': S.goals = S.goals.filter((g) => g.id !== id); save(); render(); break;
      case 'del-custom': if (confirm('Supprimer cette fiche perso ?')) { S.custom = S.custom.filter((c) => c.id !== id); S.places = S.places.filter((c) => c.id !== id); delete S.done[id]; delete S.fav[id]; save(); reindexCustom(); if (sheet.open) sheet.close(); render(); } break;
    }
  });
  let filterTimer = 0;
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.filterQ !== undefined) { const k = t.dataset.filterQ; (ui[k] = ui[k] || { q: '', group: '', status: 'all' }).q = t.value; clearTimeout(filterTimer); filterTimer = setTimeout(render, 130); }
    if (t.dataset.note) { const v = t.value; if (v.trim()) S.notes[t.dataset.note] = v; else delete S.notes[t.dataset.note]; save(); }
    if (t.dataset.pickq !== undefined) { renderPicker(t.value); }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.act === 'import' && t.files && t.files[0]) { importData(t.files[0]); t.value = ''; }
    if (t.dataset.act === 'toggle-spoilers') { S.settings.hideSpoilers = t.checked; save(); render(); }
    if (t.dataset.note) render();
  });
  document.addEventListener('submit', (e) => {
    const f = e.target; const kind = f.dataset.form; if (!kind) return;
    e.preventDefault();
    const fd = new FormData(f);
    if (kind === 'collection') { S.collections.push({ id: uid('c'), name: String(fd.get('name')).trim(), items: [] }); }
    if (kind === 'route') { S.routes.push({ id: uid('r'), name: String(fd.get('name')).trim(), created: new Date().toISOString(), stops: [] }); }
    if (kind === 'goal') { S.goals.push({ id: uid('g'), title: String(fd.get('title')).trim(), target: Math.max(1, parseInt(fd.get('target'), 10) || 1), value: 0, done: false, note: '' }); }
    if (kind === 'custom') { S.custom.push({ id: uid('u'), cat: f.dataset.cat, name: String(fd.get('name')).trim(), group: String(fd.get('group') || '').trim(), detail: String(fd.get('detail') || '').trim() }); }
    if (kind === 'place') { S.places.push({ id: uid('p'), name: String(fd.get('name')).trim(), region: String(fd.get('region') || ''), note: String(fd.get('note') || '').trim() }); }
    if (kind === 'stop') { const r = S.routes.find((r) => r.id === f.dataset.id); if (r) r.stops.push({ id: uid('s'), ref: null, label: String(fd.get('label')).trim(), done: false }); }
    save(); reindexCustom(); render();
  });
  $('#btnBack').addEventListener('click', () => { const p = parseHash(); if (p[0] === 'carte' && p[1]) { location.hash = '#/carte'; return; } if (p[2]) location.hash = '#/outil/' + p[1]; else if (history.length > 1) history.back(); else location.hash = '#/outils'; });
  $('#btnSettings').addEventListener('click', openSettings);
  sheet.addEventListener('close', () => { openId = null; render(); });
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });

  // Sélecteur d'éléments (collections / tournées)
  let pickerCb = null, pickerSel = null;
  function pickItems(title, cb, selFn) {
    pickerCb = cb; pickerSel = selFn;
    openId = null;
    sheet.innerHTML = '<div class="sheet-head"><h2 id="sheetTitle" style="margin:0">' + esc(title) + '</h2><button class="iconbtn" data-act="close-sheet" aria-label="Fermer">✕</button></div><div class="sheet-body"><input class="searchbox" type="search" placeholder="Rechercher un élément…" data-pickq="1"><div id="pickList" class="list" style="margin-top:8px"></div></div>';
    if (!sheet.open) sheet.showModal();
    renderPicker('');
  }
  function renderPicker(q) {
    const box = $('#pickList', sheet); if (!box) return;
    const nq = norm(q);
    let items = Array.from(INDEX.values());
    if (!nq && Object.keys(S.fav).length) items = items.filter((x) => isFav(x.id)).concat(items.filter((x) => !isFav(x.id)));
    items = items.filter((x) => !nq || norm(x.name + ' ' + textOf(x)).includes(nq)).slice(0, 60);
    const sel = pickerSel ? pickerSel() : [];
    box.innerHTML = items.map((x) => '<button class="item" style="width:100%;text-align:left;cursor:pointer" data-pick="' + esc(x.id) + '"><div class="it-body" style="cursor:pointer"><div class="it-title">' + esc(x.name) + (sel.includes(x.id) ? ' ✓' : '') + '</div><div class="it-sub">' + esc(x._type) + (isFav(x.id) ? ' · ★' : '') + '</div></div></button>').join('') || '<div class="empty">Aucun résultat.</div>';
  }
  sheet.addEventListener('click', (e) => { const b = e.target.closest('[data-pick]'); if (b && pickerCb) { pickerCb(b.dataset.pick); const q = $('[data-pickq]', sheet); renderPicker(q ? q.value : ''); render(); toast('Ajouté'); } });

  window.addEventListener('hashchange', render);
  render();

  // Service worker (hors ligne) — uniquement en http(s)
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e)));
  }
  window.CARNET = { getState: () => S, version: APP_VERSION };
})();
