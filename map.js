/* Carnet Leonida — carte schématique interactive de Leonida (dessin original, positions non officielles). */
(function () {
  'use strict';
  const W = 1000, H = 1500;
  const REGIONS = [
    { key: 'kalaga', id: 'lieu:mount-kalaga', name: 'Mount Kalaga', color: '#5fd38a', label: [296, 236], center: [300, 140],
      d: 'M70,150 C90,90 200,60 320,70 C400,76 470,72 540,80 L530,250 C470,270 400,262 350,240 C280,226 190,232 120,210 C80,200 60,180 70,150 Z' },
    { key: 'ambrosia', id: 'lieu:ambrosia', name: 'Ambrosia', color: '#ffb25c', label: [664, 196], center: [664, 330],
      d: 'M540,80 C640,98 720,130 770,190 C792,230 804,290 806,350 L770,440 C720,470 640,480 560,470 L520,440 C530,380 536,310 530,250 Z' },
    { key: 'gellhorn', id: 'lieu:port-gellhorn', name: 'Port Gellhorn', color: '#b79cff', label: [424, 318], center: [424, 405],
      d: 'M350,240 C400,262 470,270 530,250 C536,310 530,380 520,440 C470,480 400,500 350,520 C334,540 326,560 322,580 C312,480 318,380 336,300 C340,276 344,256 350,240 Z' },
    { key: 'grass', id: 'lieu:grassrivers', name: 'Grassrivers', color: '#3fd6b0', label: [505, 560], center: [505, 760],
      d: 'M350,520 C400,500 470,480 520,440 L560,470 C600,476 640,476 680,470 L690,700 C700,800 690,900 660,1000 C640,1030 610,1060 580,1072 C540,1078 500,1060 470,1010 C430,940 400,860 370,780 C344,720 330,640 322,580 C326,560 334,540 350,520 Z' },
    { key: 'vice', id: 'lieu:vice-city', name: 'Vice City', color: '#ff6f91', label: [744, 880], center: [744, 620],
      d: 'M806,350 C812,430 812,520 806,600 C800,690 792,770 776,830 C760,890 730,950 690,1000 L660,1000 C690,900 700,800 690,700 L680,470 C720,466 750,456 770,440 Z' },
    { key: 'keys', id: 'lieu:leonida-keys', name: 'Leonida Keys', color: '#4fc3ff', label: [150, 1078], center: [420, 1200], d: '' },
  ];
  const MAINLAND = 'M70,150 C90,90 200,60 320,70 C400,76 470,72 540,80 C640,98 720,130 770,190 C792,230 804,290 806,350 C812,430 812,520 806,600 C800,690 792,770 776,830 C760,890 730,950 690,1000 C640,1030 610,1060 580,1072 C540,1078 500,1060 470,1010 C430,940 400,860 370,780 C344,720 330,640 322,580 C312,480 318,380 336,300 C340,276 344,256 350,240 C280,226 190,232 120,210 C80,200 60,180 70,150 Z';
  // Îlots des Keys : [cx, cy, rx, ry, rotation]
  const ISLANDS = [[612, 1108, 26, 12, -35], [570, 1140, 30, 12, -30], [524, 1166, 34, 12, -22], [474, 1186, 36, 12, -16], [420, 1200, 34, 12, -10],
    [366, 1212, 30, 11, -8], [312, 1226, 28, 11, -12], [258, 1244, 26, 10, -18], [206, 1268, 24, 10, -26], [160, 1300, 22, 10, -34], [124, 1338, 18, 9, -40],
    [640, 1060, 12, 7, -40], [150, 1220, 10, 6, 0], [300, 1300, 12, 6, -10], [520, 1250, 11, 6, 0]];
  const byKey = Object.fromEntries(REGIONS.map((r) => [r.key, r]));
  const byPlaceId = Object.fromEntries(REGIONS.map((r) => [r.id, r]));

  const LAYERS = [
    { key: 'regions', label: 'Régions', color: '#e9f0f7' },
    { key: 'coffres', label: 'Coffres', color: '#ffd166' },
    { key: 'missions', label: 'Missions', color: '#ff6f91' },
    { key: 'pnr', label: 'Points de non-retour', color: '#ff4d4d' },
    { key: 'defis', label: 'Défis', color: '#c77dff' },
    { key: 'armes', label: 'Armes uniques', color: '#4fc3ff' },
    { key: 'perso', label: 'Marqueurs perso', color: '#2ee6d6' },
  ];
  const MARK_COLORS = { teal: '#2ee6d6', coral: '#ff6f91', amber: '#ffb25c', violet: '#c77dff', lime: '#9be564', white: '#e9f0f7' };
  const MARK_CATS = ['Repère', 'Planque', 'Butin', 'Danger', 'Photo', 'Autre'];

  // Mots-clés de lieux -> région (rattachement schématique, pas une donnée officielle)
  const KW = [
    ['kalaga', /pelican valley|mariana|kalaga|mount hailes/i],
    ['keys', /\bkeys?\b|key lento|bobcat|permit|riquezas|watson bay|hyde island|hardin/i],
    ['grass', /grassrivers|big pine|swamp|wetland|mangrove|manatee|wetman/i],
    ['gellhorn', /gellhorn|kelly county/i],
    ['ambrosia', /ambrosia|leonard county|lummox|bonanza|moreau|hamlet/i],
    
    ['vice', /vice city|ocean beach|washington beach|little cuba|stockyard|downtown|rockridge|la perle|southside|balsero|waxman|sharktooth|rialto|bayside|salton|capri|vice/i],
  ];
  function regionFromText(t) {
    for (const [k, re] of KW) if (re.test(t || '')) return k;
    return null;
  }
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  let ctx = null; // helpers fournis par app.js
  const ui = { layers: { regions: true, coffres: true, missions: true, pnr: true, defis: false, armes: false, perso: true }, route: null, adding: false, q: '', sel: null, cam: null, pending: null };
  let pins = null; // cache des positions
  let stage = null, world = null, pinLayer = null;
  let view = { tx: 0, ty: 0, k: 1, fit: 1 };
  let raf = 0, inertia = 0;

  function buildPins() {
    if (pins) return pins;
    const D = ctx.D;
    const out = [];
    const buckets = {}; REGIONS.forEach((r) => buckets[r.key] = []);
    const push = (x, layer, region, inferred) => { const p = { id: x.id, layer, region, inferred, name: x.name }; buckets[region].push(p); out.push(p); };
    const rr = (id) => REGIONS[hash(id) % REGIONS.length].key;
    D.safes.forEach((s) => { const g = s.group === 'Vice City' ? 'vice' : s.group === 'Kelly County' ? 'gellhorn' : s.group === 'Leonard County' ? 'ambrosia' : null;
      const r = regionFromText(s.name + ' ' + s.hint) || g || (s.group === 'Mariana County' ? 'kalaga' : rr(s.id)); push(s, 'coffres', r, true); });
    // Missions : regroupées par chapitre le long de l'arc narratif (schématique)
    const chapRegion = { 'Prologue': 'keys', 'Chapitre 1': 'keys', 'Chapitre 2': 'keys', 'Chapitre 3': 'vice', 'Chapitre 4': 'vice' };
    D.missions.forEach((m) => { let r = chapRegion[m.group] || rr(m.id); if (/Move to Vice City|Welcome to Vice City/.test(m.name)) r = 'vice'; if (/Company Property|Brian/.test(m.name)) r = 'keys'; push(m, 'missions', r, true); });
    D.missables.forEach((m) => { const ch = (m.name.match(/Chapitre (\d)/) || [])[1]; push(m, 'pnr', ch && +ch <= 2 ? 'keys' : 'vice', true); });
    D.challenges.forEach((c, i) => push(c, 'defis', REGIONS[(i * 5 + 1) % REGIONS.length].key, true));
    D.weapons.forEach((w) => { const loc = w.location || ''; const r = regionFromText(loc); if (r) push(w, 'armes', r, true); else { const p = { id: w.id, layer: 'armes', region: rr(w.id), inferred: true, name: w.name, noloc: true }; buckets[p.region].push(p); out.push(p); } });
    // Répartition en spirale (angle d'or) autour du centre de chaque région
    REGIONS.forEach((r) => {
      const list = buckets[r.key];
      const [cx, cy] = r.center;
      const n = list.length;
      list.forEach((p, i) => {
        const a = i * 2.399963 + (hash(r.key) % 628) / 100;
        const spread = r.key === 'keys' ? 1.9 : 1;
        const rad = (r.key === 'keys' ? 26 : 22) + Math.sqrt(i / Math.max(1, n)) * (r.key === 'vice' ? 250 : r.key === 'keys' ? 300 : 150) * spread * 0.62;
        let x = cx + Math.cos(a) * rad * (r.key === 'keys' ? 1.25 : 1);
        let y = cy + Math.sin(a) * rad * (r.key === 'keys' ? 0.42 : 0.9) + (r.key === 'keys' ? (cx - x) * 0.28 : 0);
        if (r.key !== 'keys') { const c = clampToRegion(r, x, y, cx, cy); x = c[0]; y = c[1]; }
        else { x = Math.max(80, Math.min(700, x)); y = Math.max(1090, Math.min(1380, y)); }
        p.x = Math.round(x * 10) / 10; p.y = Math.round(y * 10) / 10;
      });
    });
    pins = out;
    return pins;
  }
  // Test point-dans-polygone via canvas hors écran (Path2D)
  let hitCtx = null; const paths = {};
  function inside(r, x, y) {
    if (!r.d) return true;
    if (!hitCtx) { const c = document.createElement('canvas'); c.width = 1; c.height = 1; hitCtx = c.getContext('2d'); }
    if (!paths[r.key]) { try { paths[r.key] = new Path2D(r.d); } catch (e) { return true; } }
    return hitCtx.isPointInPath(paths[r.key], x, y);
  }
  function clampToRegion(r, x, y, cx, cy) {
    for (let t = 0; t <= 1.0001; t += 0.05) {
      const px = x + (cx - x) * t, py = y + (cy - y) * t;
      // marge : on vérifie aussi 4 points autour
      if (inside(r, px, py) && inside(r, px + 9, py) && inside(r, px - 9, py) && inside(r, px, py + 9) && inside(r, px, py - 9)) return [px, py];
    }
    return [cx, cy];
  }
  function regionAt(x, y) {
    for (const r of REGIONS) if (r.d && inside(r, x, y)) return r;
    if (y > 1040 && y < 1420 && x > 60 && x < 720) return byKey.keys;
    return null;
  }
  function customPins() {
    return ctx.S.places.map((p, i) => {
      let x = p.x, y = p.y, placed = typeof x === 'number' && typeof y === 'number';
      const reg = REGIONS.find((r) => r.name === p.region);
      if (!placed) { const r = reg || byKey.vice; const a = i * 2.399963; x = r.label[0] + Math.cos(a) * (18 + i * 3); y = r.label[1] + 40 + Math.sin(a) * 14; }
      return { id: p.id, layer: 'perso', x, y, name: p.name, placed, region: reg ? reg.key : null, color: MARK_COLORS[p.color] || MARK_COLORS.teal, custom: p };
    });
  }
  function pinById(id) { return buildPins().find((p) => p.id === id) || customPins().find((p) => p.id === id) || null; }
  function regionPin(id) { const r = byPlaceId[id]; return r ? { id, x: r.label[0], y: r.label[1], region: r.key, layer: 'regions' } : null; }

  // ---------- SVG de fond ----------
  function svgBase() {
    const regionsOn = ui.layers.regions;
    let s = '<svg class="map-svg" viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" aria-label="Carte schématique non officielle de Leonida">';
    s += '<defs>' +
      '<radialGradient id="sea" cx="50%" cy="35%" r="75%"><stop offset="0" stop-color="#0c2236"/><stop offset=".6" stop-color="#071522"/><stop offset="1" stop-color="#040a12"/></radialGradient>' +
      '<pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#2ee6d6" stroke-opacity=".07" stroke-width="1"/></pattern>' +
      '<pattern id="grid2" width="250" height="250" patternUnits="userSpaceOnUse"><path d="M250 0H0V250" fill="none" stroke="#2ee6d6" stroke-opacity=".16" stroke-width="1.4"/></pattern>' +
      '<pattern id="waves" width="60" height="30" patternUnits="userSpaceOnUse"><path d="M0 15q15 -8 30 0t30 0" fill="none" stroke="#4fc3ff" stroke-opacity=".07" stroke-width="1.2"/></pattern>' +
      '<pattern id="marsh" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><path d="M0 7h6M8 12h5" stroke="#3fd6b0" stroke-opacity=".28" stroke-width="1.4"/></pattern>' +
      '<pattern id="city" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="#ff6f91" stroke-opacity=".22" stroke-width="1"/></pattern>' +
      '<pattern id="fields" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 0v22M11 0v22" stroke="#ffb25c" stroke-opacity=".16" stroke-width="1"/></pattern>' +
      '<pattern id="docks" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v18" stroke="#b79cff" stroke-opacity=".22" stroke-width="1.2"/></pattern>' +
      '<filter id="glow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="9" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>' +
      '<linearGradient id="land" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".06"/><stop offset="1" stop-color="#000000" stop-opacity=".18"/></linearGradient>' +
      '</defs>';
    s += '<rect width="' + W + '" height="' + H + '" fill="url(#sea)"/><rect width="' + W + '" height="' + H + '" fill="url(#waves)"/><rect width="' + W + '" height="' + H + '" fill="url(#grid)"/><rect width="' + W + '" height="' + H + '" fill="url(#grid2)"/>';
    // graduations de la grille
    for (let x = 0; x <= W; x += 250) s += '<text x="' + (x + 6) + '" y="22" fill="#2ee6d6" fill-opacity=".45" font-size="15" font-family="ui-monospace,Menlo,monospace">' + String(x / 10).padStart(3, '0') + 'E</text>';
    for (let y = 250; y <= H; y += 250) s += '<text x="6" y="' + (y - 6) + '" fill="#2ee6d6" fill-opacity=".45" font-size="15" font-family="ui-monospace,Menlo,monospace">' + String(y / 10).padStart(3, '0') + 'N</text>';
    // halo côtier
    s += '<g filter="url(#glow)" opacity=".55"><path d="' + MAINLAND + '" fill="none" stroke="#2ee6d6" stroke-width="10" stroke-opacity=".55"/>';
    ISLANDS.forEach(([cx, cy, rx, ry, rot]) => s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + (rx + 3) + '" ry="' + (ry + 3) + '" transform="rotate(' + rot + ' ' + cx + ' ' + cy + ')" fill="none" stroke="#4fc3ff" stroke-width="5" stroke-opacity=".5"/>');
    s += '</g>';
    // lignes bathymétriques
    [16, 34, 56].forEach((w, i) => {
      s += '<path d="' + MAINLAND + '" fill="none" stroke="#4fc3ff" stroke-opacity="' + (0.16 - i * 0.04) + '" stroke-width="' + w * 2 + '" stroke-linejoin="round"/>';
    });
    // terre
    s += '<path d="' + MAINLAND + '" fill="#0f2230"/>';
    const tex = { grass: 'url(#marsh)', vice: 'url(#city)', ambrosia: 'url(#fields)', gellhorn: 'url(#docks)' };
    const base = { kalaga: '#163327', ambrosia: '#2e2616', gellhorn: '#221f36', grass: '#10302c', vice: '#301a28' };
    s += '<g id="regionsLayer"' + (regionsOn ? '' : ' opacity=".35"') + '>';
    REGIONS.filter((r) => r.d).forEach((r) => {
      s += '<g class="rg" data-region="' + r.key + '" role="button" tabindex="0" aria-label="Région ' + ctx.esc(r.name) + '"><path class="rg-fill" d="' + r.d + '" fill="' + base[r.key] + '" stroke="' + r.color + '" stroke-opacity=".55" stroke-width="1.6"/>' +
        (tex[r.key] ? '<path d="' + r.d + '" fill="' + tex[r.key] + '" pointer-events="none"/>' : '') + '<path d="' + r.d + '" fill="url(#land)" pointer-events="none"/></g>';
    });
    s += '</g>';
    // relief du Mount Kalaga : courbes de niveau + sommets
    let topo = '<g pointer-events="none" fill="none" stroke="#9be564" stroke-opacity=".28" stroke-width="1.3">';
    [[300, 150, 150, 62], [300, 150, 115, 47], [300, 150, 80, 32], [300, 150, 46, 18], [420, 130, 70, 34], [420, 130, 40, 19], [190, 140, 50, 24]].forEach(([cx, cy, rx, ry]) => topo += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '"/>');
    topo += '</g><g pointer-events="none" fill="#9be564" fill-opacity=".7"><path d="M292,160l10,-18 10,18z"/><path d="M414,138l8,-14 8,14z"/></g>';
    topo += '<ellipse cx="330" cy="205" rx="34" ry="12" fill="#1d5a78" fill-opacity=".55" stroke="#4fc3ff" stroke-opacity=".4" pointer-events="none"/>';
    s += topo;
    // rivières / chenaux de Grassrivers
    s += '<g pointer-events="none" fill="none" stroke="#4fc3ff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"><path d="M470,500 C450,580 520,640 480,720 S420,860 470,960"/><path d="M560,520 C600,600 540,680 590,760 S640,900 600,1000"/><path d="M400,600 C440,640 420,700 460,740"/></g>';
    // raffinerie d'Ambrosia (pictogramme schématique)
    s += '<g pointer-events="none" fill="#ffb25c" fill-opacity=".55"><rect x="640" y="300" width="16" height="34" rx="2"/><rect x="662" y="290" width="16" height="44" rx="2"/><rect x="684" y="306" width="16" height="28" rx="2"/><rect x="634" y="334" width="72" height="5"/></g>';
    // côte ouest : jetées de Port Gellhorn
    s += '<g pointer-events="none" stroke="#b79cff" stroke-opacity=".5" stroke-width="3"><path d="M318,400h-22M314,450h-26M322,500h-20"/></g>';
    // plages et îles de Vice City (côte est)
    s += '<g pointer-events="none"><path d="M826,420 C834,520 832,640 820,760" fill="none" stroke="#ffd9a8" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/>' +
      '<ellipse cx="866" cy="560" rx="12" ry="46" fill="#2a1f2c" stroke="#ff6f91" stroke-opacity=".6"/><ellipse cx="876" cy="690" rx="10" ry="34" fill="#2a1f2c" stroke="#ff6f91" stroke-opacity=".6"/><ellipse cx="858" cy="800" rx="9" ry="22" fill="#2a1f2c" stroke="#ff6f91" stroke-opacity=".6"/>' +
      '<path d="M818,560 L856,560 M812,690 L868,690" stroke="#ffd9a8" stroke-opacity=".5" stroke-width="2"/></g>';
    // Keys + ponts
    s += '<g class="rg" data-region="keys" role="button" tabindex="0" aria-label="Région Leonida Keys"' + (regionsOn ? '' : ' opacity=".35"') + '>';
    s += '<path d="M600,1060 C560,1110 470,1170 380,1200 S220,1250 120,1345" fill="none" stroke="transparent" stroke-width="90"/>';
    s += '<path d="M592,1064 C540,1120 440,1182 350,1206 S210,1252 118,1342" fill="none" stroke="#ffd9a8" stroke-opacity=".75" stroke-width="3" stroke-dasharray="1 0"/>';
    ISLANDS.forEach(([cx, cy, rx, ry, rot]) => s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + rot + ' ' + cx + ' ' + cy + ')" fill="#143042" stroke="#4fc3ff" stroke-opacity=".7" stroke-width="1.6"/>');
    s += '</g>';
    // réseau routier schématique
    s += '<g pointer-events="none" fill="none" stroke-linecap="round"><g stroke="#0a0f16" stroke-opacity=".55" stroke-width="8">' +
      '<path d="M760,300 C790,420 800,600 770,760 S700,940 640,1010"/><path d="M350,300 C330,420 340,560 380,700 S500,960 580,1050"/><path d="M300,200 C420,230 560,200 720,220"/><path d="M340,420 C460,400 600,420 790,440"/><path d="M380,760 C500,740 640,760 780,720"/></g>' +
      '<g stroke="#ffd9a8" stroke-opacity=".55" stroke-width="2.2" stroke-dasharray="10 7">' +
      '<path d="M760,300 C790,420 800,600 770,760 S700,940 640,1010"/><path d="M350,300 C330,420 340,560 380,700 S500,960 580,1050"/><path d="M300,200 C420,230 560,200 720,220"/><path d="M340,420 C460,400 600,420 790,440"/><path d="M380,760 C500,740 640,760 780,720"/></g></g>';
    // libellés de régions
    s += '<g pointer-events="none" text-anchor="middle">';
    REGIONS.forEach((r) => {
      const [x, y] = r.label;
      s += '<text x="' + x + '" y="' + y + '" fill="' + r.color + '" font-size="27" font-weight="800" letter-spacing="3" style="text-transform:uppercase" opacity=".95" paint-order="stroke" stroke="#040a12" stroke-width="5" stroke-linejoin="round">' + ctx.esc(r.name.toUpperCase()) + '</text>';
    });
    s += '</g>';
    // rose des vents
    s += '<g class="map-compass" transform="translate(905,1180)" opacity=".85"><circle r="62" fill="#06101a" fill-opacity=".6" stroke="#2ee6d6" stroke-opacity=".35"/>' +
      '<circle r="48" fill="none" stroke="#2ee6d6" stroke-opacity=".2" stroke-dasharray="2 5"/>' +
      '<path d="M0,-56 L11,0 L0,56 L-11,0 Z" fill="#2ee6d6" fill-opacity=".25"/><path d="M0,-56 L11,0 L-11,0 Z" fill="#ff6f91"/>' +
      '<path d="M-56,0 L0,-11 L56,0 L0,11 Z" fill="#2ee6d6" fill-opacity=".25"/>' +
      '<text y="-68" text-anchor="middle" fill="#e9f0f7" font-size="20" font-weight="800">N</text></g>';
    // cartouche
    s += '<g pointer-events="none" transform="translate(40,1430)"><rect x="-14" y="-30" width="560" height="56" rx="10" fill="#06101a" fill-opacity=".7" stroke="#2ee6d6" stroke-opacity=".25"/>' +
      '<text fill="#e9f0f7" font-size="20" font-weight="700">CARTE SCHÉMATIQUE NON OFFICIELLE</text><text y="18" fill="#93a4b8" font-size="15">Régions officielles Rockstar · tracé et positions illustratifs</text></g>';
    // calques dynamiques
    s += '<g id="routeLayer" class="route-layer" pointer-events="none"></g>';
    s += '</svg>';
    return s;
  }

  // ---------- Page ----------
  function layerCount(key) {
    if (key === 'regions') return REGIONS.length;
    if (key === 'perso') return ctx.S.places.length;
    return buildPins().filter((p) => p.layer === key).length;
  }
  function html() {
    const esc = ctx.esc;
    const routes = ctx.S.routes;
    let h = '<div class="map-page"><div class="map-head">' +
      '<div class="map-title-row"><h1>Carte de Leonida</h1>' +
      (routes.length ? '<label class="small muted" style="display:flex;align-items:center;gap:6px">Tournée <select class="searchbox" data-map-route style="width:auto;padding:6px 8px;max-width:150px"><option value="">Aucune</option>' + routes.map((r) => '<option value="' + esc(r.id) + '"' + (ui.route === r.id ? ' selected' : '') + '>' + esc(r.name) + '</option>').join('') + '</select></label>' : '') + '</div>' +
      '<div class="map-label"><b>Carte schématique non officielle</b> (régions officielles Rockstar). Positions des repères illustratives, regroupées par région, en attendant des coordonnées officielles.</div>' +
      '<div class="map-search searchwrap"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg><input class="searchbox" type="search" placeholder="Chercher un lieu, coffre, mission…" data-map-q value="' + esc(ui.q) + '" aria-label="Rechercher sur la carte" autocomplete="off"><div class="map-results" id="mapResults" hidden></div></div>' +
      '<div class="chips layer-chips" role="group" aria-label="Calques de la carte">' + LAYERS.map((l) => '<button class="chip" data-layer="' + l.key + '" aria-pressed="' + !!ui.layers[l.key] + '" style="--lc:' + l.color + '"><span class="dot"></span>' + esc(l.label) + ' <span class="n" data-layer-n="' + l.key + '">' + layerCount(l.key) + '</span></button>').join('') + '</div>' +
      '</div>';
    h += '<div class="map-stage" id="mapStage" aria-label="Carte interactive : glisser pour déplacer, pincer ou molette pour zoomer">' +
      '<div class="map-world" id="mapWorld">' + svgBase() + '<div class="pins" id="pinLayer"></div></div>' +
      '<div class="map-ctrl">' +
      '<button data-map="in" aria-label="Zoomer">+</button><button data-map="out" aria-label="Dézoomer">−</button>' +
      '<button data-map="reset" aria-label="Réinitialiser la vue" title="Vue d\'ensemble"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>' +
      '<button data-map="add" aria-label="Ajouter un marqueur" title="Ajouter un marqueur" aria-pressed="' + ui.adding + '" class="' + (ui.adding ? 'on' : '') + '"><svg viewBox="0 0 24 24"><path d="M12 21s-6-5.2-6-10a6 6 0 0 1 12 0c0 4.8-6 10-6 10z"/><path d="M12 8v6M9 11h6"/></svg></button>' +
      '<button data-map="labels" aria-label="Afficher les noms" title="Noms des repères"><svg viewBox="0 0 24 24"><path d="M4 7V5h16v2M12 5v14M9 19h6"/></svg></button>' +
      '</div>' +
      '<div class="map-zoom" id="mapZoom">×1.0</div><div class="map-coord" id="mapCoord"></div>' +
      (ui.adding ? '<div class="map-hint">Touche la carte pour poser ton marqueur</div>' : '') +
      '<aside class="map-info" id="mapInfo" hidden aria-live="polite"></aside>' +
      '</div>';
    h += '<div class="map-below"><div class="legend">' + LAYERS.filter((l) => l.key !== 'regions').map((l) => '<span><i style="--lc:' + l.color + '"></i>' + esc(l.label) + '</span>').join('') + '</div>' +
      '<details class="fold"><summary>Régions officielles et progression</summary><div class="fold-body"><div class="list">' + ctx.D.places.map((p) => ctx.itemRow(ctx.INDEX.get(p.id))).join('') + '</div>' + ctx.srcLine('rockstar-leonida') + '</div></details>' +
      '<details class="fold" open><summary>Mes repères (' + ctx.S.places.length + ')</summary><div class="fold-body">' +
      '<form class="card" data-form="place"><label class="lbl">Nom du repère</label><input type="text" name="name" required maxlength="120" placeholder="Ex. : planque repérée près du port">' +
      '<label class="lbl">Région</label><select name="region" class="searchbox">' + ctx.D.places.map((p) => '<option>' + esc(p.name) + '</option>').join('') + '<option>Autre</option></select>' +
      '<label class="lbl">Note</label><input type="text" name="note" maxlength="300" placeholder="Repère visuel, accès…">' +
      '<div class="row" style="margin-top:8px"><button class="btn primary" type="submit">Ajouter le repère</button><button class="btn" type="button" data-map="add">Poser sur la carte</button></div></form>' +
      '<div class="list">' + (ctx.S.places.length ? customPins().map((p) => '<div>' + ctx.itemRow(ctx.INDEX.get(p.id)) + '<div class="row" style="justify-content:flex-end;margin-top:-4px"><button class="btn small" data-map="goto" data-id="' + esc(p.id) + '">Voir sur la carte</button></div></div>').join('') : '<div class="empty">Aucun repère perso.</div>') + '</div></div></details>' +
      ctx.footer() + '</div></div>';
    return h;
  }

  // ---------- Caméra ----------
  function applyCam() {
    raf = 0;
    if (!world) return;
    world.style.transform = 'translate3d(' + view.tx.toFixed(2) + 'px,' + view.ty.toFixed(2) + 'px,0) scale(' + view.k.toFixed(4) + ')';
    const z = view.k / view.fit;
    const zl = document.getElementById('mapZoom'); if (zl) zl.textContent = '×' + z.toFixed(1);
    if (pinLayer) {
      pinLayer.style.setProperty('--ps', String(Math.max(0.85, Math.min(1.5, 1 / Math.sqrt(Math.max(0.3, z))) * 1.05)));
      pinLayer.querySelectorAll('.pin').forEach((el) => { el.style.transform = 'scale(' + pinLayer.style.getPropertyValue('--ps') + ')'; });
      pinLayer.classList.toggle('show-labels', z >= 2.2 || pinLayer.dataset.labels === '1');
    }
    ui.cam = { tx: view.tx, ty: view.ty, k: view.k };
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(applyCam); }
  function worldSize() { return { w: world.offsetWidth, h: world.offsetHeight }; }
  function clampCam() {
    const sw = stage.clientWidth, sh = stage.clientHeight, { w, h } = worldSize();
    const ww = w * view.k, wh = h * view.k;
    const mx = sw * 0.35, my = sh * 0.35;
    if (ww <= sw) view.tx = (sw - ww) / 2; else view.tx = Math.min(mx, Math.max(sw - ww - mx, view.tx));
    if (wh <= sh) view.ty = (sh - wh) / 2; else view.ty = Math.min(my, Math.max(sh - wh - my, view.ty));
  }
  function fitView() {
    const sw = stage.clientWidth, sh = stage.clientHeight;
    const wpx = Math.min(sw, sh * (W / H) * 1.0);
    world.style.width = wpx + 'px'; world.style.height = (wpx * H / W) + 'px';
    view.fit = Math.min(sw / wpx, sh / (wpx * H / W)) * 0.98;
    view.k = view.fit; view.tx = (sw - wpx * view.k) / 2; view.ty = (sh - wpx * H / W * view.k) / 2;
    clampCam(); applyCam();
  }
  function zoomAt(factor, sx, sy, animate) {
    const nk = Math.max(view.fit * 0.9, Math.min(view.fit * 9, view.k * factor));
    const f = nk / view.k;
    const ntx = sx - (sx - view.tx) * f, nty = sy - (sy - view.ty) * f;
    if (animate) animateTo(ntx, nty, nk); else { view.k = nk; view.tx = ntx; view.ty = nty; clampCam(); schedule(); }
  }
  let animId = 0;
  function animateTo(tx, ty, k, done) {
    cancelAnimationFrame(animId); cancelAnimationFrame(inertia);
    const s = { tx: view.tx, ty: view.ty, k: view.k }; const t0 = performance.now(); const dur = 480;
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const step = (now) => {
      const t = Math.min(1, (now - t0) / dur), e = ease(t);
      view.tx = s.tx + (tx - s.tx) * e; view.ty = s.ty + (ty - s.ty) * e; view.k = s.k + (k - s.k) * e;
      clampCam(); applyCam();
      if (t < 1) animId = requestAnimationFrame(step); else if (done) done();
    };
    animId = requestAnimationFrame(step);
  }
  function centerOn(mx, my, zoomMul, animate) {
    const { w, h } = worldSize();
    const k = Math.max(view.fit, Math.min(view.fit * 9, view.fit * (zoomMul || 2.6)));
    const px = mx / W * w * k, py = my / H * h * k;
    let tx = stage.clientWidth / 2 - px, ty = stage.clientHeight / 2 - py;
    if (window.innerWidth < 900 && document.getElementById('mapInfo') && !document.getElementById('mapInfo').hidden) ty -= stage.clientHeight * 0.16;
    if (animate === false) { view.k = k; view.tx = tx; view.ty = ty; clampCam(); applyCam(); } else animateTo(tx, ty, k);
  }
  function screenToMap(cx, cy) {
    const r = stage.getBoundingClientRect(); const { w, h } = worldSize();
    const wx = (cx - r.left - view.tx) / view.k, wy = (cy - r.top - view.ty) / view.k;
    return { x: wx / w * W, y: wy / h * H };
  }

  // ---------- Repères ----------
  const layerColor = Object.fromEntries(LAYERS.map((l) => [l.key, l.color]));
  function renderPins() {
    if (!pinLayer) return;
    const esc = ctx.esc;
    let h = '';
    buildPins().forEach((p) => {
      if (!ui.layers[p.layer]) return;
      const done = ctx.isDone(p.id);
      h += '<button class="pin ' + (p.layer === 'missions' ? 'mission ' : p.layer === 'pnr' ? 'pnr ' : '') + (done ? 'done ' : '') + (ui.sel === p.id ? 'sel' : '') + '" data-pin="' + esc(p.id) + '" style="left:' + (p.x / W * 100) + '%;top:' + (p.y / H * 100) + '%;--pc:' + layerColor[p.layer] + '" aria-label="' + esc(p.name) + '" title="' + esc(p.name) + '"><i></i><span class="pl">' + esc(p.name) + '</span></button>';
    });
    if (ui.layers.perso) customPins().forEach((p) => {
      h += '<button class="pin custom ' + (ctx.isDone(p.id) ? 'done ' : '') + (ui.sel === p.id ? 'sel' : '') + '" data-pin="' + esc(p.id) + '" style="left:' + (p.x / W * 100) + '%;top:' + (p.y / H * 100) + '%;--pc:' + p.color + '" aria-label="Marqueur perso : ' + esc(p.name) + '"><i></i><span class="pl">' + esc(p.name) + '</span></button>';
    });
    pinLayer.innerHTML = h;
    applyCam();
    renderRoute();
  }
  function stopPos(st) {
    if (st.ref) { const p = pinById(st.ref) || regionPin(st.ref); if (p) return p; }
    return null;
  }
  function renderRoute() {
    const g = world && world.querySelector('#routeLayer'); if (!g) return;
    const r = ui.route && ctx.S.routes.find((x) => x.id === ui.route);
    if (!r) { g.innerHTML = ''; return; }
    const pts = r.stops.map((s, i) => ({ s, i, p: stopPos(s) })).filter((x) => x.p);
    let h = '';
    if (pts.length > 1) {
      let d = 'M' + pts[0].p.x + ',' + pts[0].p.y;
      for (let i = 1; i < pts.length; i++) { const a = pts[i - 1].p, b = pts[i].p; const cx = (a.x + b.x) / 2 + (b.y - a.y) * 0.12, cy = (a.y + b.y) / 2 - (b.x - a.x) * 0.12; d += ' Q' + cx.toFixed(1) + ',' + cy.toFixed(1) + ' ' + b.x + ',' + b.y; }
      h += '<path d="' + d + '"/>';
    }
    pts.forEach((x) => { h += '<g class="route-stop"><circle cx="' + x.p.x + '" cy="' + x.p.y + '" r="13"/><text x="' + x.p.x + '" y="' + x.p.y + '" font-size="13">' + (x.i + 1) + '</text></g>'; });
    g.innerHTML = h;
    g.dataset.stops = pts.length;
  }

  // ---------- Panneau d'info ----------
  function closeInfo() { const i = document.getElementById('mapInfo'); if (i) { i.hidden = true; i.innerHTML = ''; } ui.sel = null; if (world) world.querySelectorAll('.rg.sel').forEach((g) => g.classList.remove('sel')); if (pinLayer) pinLayer.querySelectorAll('.pin.sel').forEach((g) => g.classList.remove('sel')); }
  function showInfo(h) { const i = document.getElementById('mapInfo'); if (!i) return; i.innerHTML = '<div class="mi-grip"></div>' + h; i.hidden = false; i.scrollTop = 0; }
  const head = (kicker, title, color) => '<div class="mi-head"><div style="min-width:0"><div class="mi-kicker" style="--lc:' + color + '">' + kicker + '</div><h2>' + title + '</h2></div><button class="iconbtn" data-map="close-info" aria-label="Fermer">✕</button></div>';
  function miniRow(x) {
    const esc = ctx.esc; const done = ctx.isDone(x.id);
    const onMap = !!(pinById(x.id) || regionPin(x.id));
    return '<div class="mi-row' + (done ? ' done' : '') + '" data-id="' + esc(x.id) + '"><button class="check" data-act="done" data-id="' + esc(x.id) + '" aria-pressed="' + done + '" aria-label="Marquer comme fait">' + (done ? '✓' : '') + '</button>' +
      '<div class="t" data-act="open" data-id="' + esc(x.id) + '">' + esc(x.name) + '</div>' + (onMap ? '<button class="go" data-map="goto" data-id="' + esc(x.id) + '" aria-label="Centrer sur la carte" title="Centrer">⌖</button>' : '') + '</div>';
  }
  function regionItems(key) {
    const ids = buildPins().filter((p) => p.region === key).map((p) => p.id).concat(customPins().filter((p) => p.region === key).map((p) => p.id));
    return ids.map((id) => ctx.INDEX.get(id)).filter(Boolean);
  }
  function openRegion(key) {
    const r = byKey[key]; if (!r) return;
    const esc = ctx.esc; const place = ctx.INDEX.get(r.id);
    ui.sel = r.id;
    world.querySelectorAll('.rg').forEach((g) => g.classList.toggle('sel', g.dataset.region === key));
    const items = regionItems(key);
    const d = items.filter((x) => ctx.isDone(x.id)).length;
    const groups = LAYERS.filter((l) => l.key !== 'regions').map((l) => ({ l, items: items.filter((x) => { const p = pinById(x.id); return p && p.layer === l.key; }) })).filter((g) => g.items.length);
    let h = head('Région officielle', esc(r.name), r.color) + '<div class="mi-body">' +
      (place && place.summary ? '<p class="small">' + esc(place.summary) + '</p>' : '') +
      '<div class="row between small muted"><span>' + d + ' / ' + items.length + ' repères cochés</span><span>' + ctx.pct(d, items.length) + ' %</span></div>' + ctx.progressBar(d, items.length) +
      '<div class="mi-actions"><button class="btn small ' + (ctx.isDone(r.id) ? '' : 'primary') + '" data-act="done" data-id="' + esc(r.id) + '">' + (ctx.isDone(r.id) ? '✓ Région explorée' : 'Marquer explorée') + '</button>' +
      '<button class="btn small" data-act="fav" data-id="' + esc(r.id) + '">' + (ctx.isFav(r.id) ? '★ Favori' : '☆ Favori') + '</button>' +
      '<button class="btn small" data-act="open" data-id="' + esc(r.id) + '">Fiche complète</button>' +
      '<button class="btn small" data-map="goto" data-id="' + esc(r.id) + '">Centrer</button></div>';
    groups.forEach((g) => {
      const gd = g.items.filter((x) => ctx.isDone(x.id)).length;
      h += '<details class="fold"' + (g.l.key === 'coffres' || groups.length === 1 ? ' open' : '') + '><summary><span><i class="dot" style="--lc:' + g.l.color + ';display:inline-block;width:9px;height:9px;border-radius:50%;background:' + g.l.color + ';margin-right:6px"></i>' + esc(g.l.label) + '</span><span class="small muted">' + gd + ' / ' + g.items.length + '</span></summary><div class="fold-body"><div class="mi-list">' + g.items.slice(0, 60).map(miniRow).join('') + '</div>' +
        (g.items.length > 60 ? '<p class="small muted">+' + (g.items.length - 60) + ' autres dans la liste complète.</p>' : '') + '</div></details>';
    });
    h += '<p class="src">Rattachement des repères à la région : schématique (déduit du lieu cité par la source, ou regroupé par chapitre / comté). Aucune coordonnée officielle n\'est utilisée.</p></div>';
    showInfo(h);
  }
  function openPin(id) {
    const esc = ctx.esc;
    const cp = customPins().find((p) => p.id === id);
    if (cp) return openCustom(cp);
    const p = pinById(id); const x = ctx.INDEX.get(id);
    if (!p || !x) { const rp = regionPin(id); if (rp) { openRegion(rp.region); centerOn(rp.x, rp.y, 1.8); } return; }
    ui.sel = id;
    pinLayer.querySelectorAll('.pin').forEach((el) => el.classList.toggle('sel', el.dataset.pin === id));
    const L = LAYERS.find((l) => l.key === p.layer);
    const reg = byKey[p.region];
    const done = ctx.isDone(id), fav = ctx.isFav(id);
    const hide = ctx.S.settings.hideSpoilers && x.spoiler;
    let h = head(esc(x._type), '<span' + (hide ? ' class="spoilerbox"' : '') + '>' + esc(x.name) + '</span>', L.color) + '<div class="mi-body">' +
      '<p class="small muted' + (hide ? ' spoilerbox' : '') + '">' + esc(ctx.subtitle(x)) + '</p>' +
      '<dl class="kv"><dt>Région</dt><dd>' + (reg ? esc(reg.name) : '—') + ' <span class="small muted">(regroupement schématique)</span></dd>' +
      '<dt>Position</dt><dd class="small">Illustrative — pas de coordonnées officielles</dd>' +
      (x._type === 'Coffre' ? '<dt>Code</dt><dd><span class="code">' + esc(/random/i.test(x.code) ? 'Aléatoire' : x.code) + '</span></dd>' : '') + '</dl>' +
      '<div class="mi-actions"><button class="btn small ' + (done ? '' : 'primary') + '" data-act="done" data-id="' + esc(id) + '">' + (done ? '✓ Fait — décocher' : 'Cocher') + '</button>' +
      '<button class="btn small" data-act="fav" data-id="' + esc(id) + '">' + (fav ? '★ Favori' : '☆ Favori') + '</button>' +
      '<button class="btn small" data-act="open" data-id="' + esc(id) + '">Fiche complète</button>' +
      (reg ? '<button class="btn small" data-map="region" data-region="' + reg.key + '">Région</button>' : '') + '</div></div>';
    showInfo(h);
  }
  function openCustom(cp, isNew) {
    const esc = ctx.esc; const p = cp.custom;
    ui.sel = p.id;
    if (pinLayer) pinLayer.querySelectorAll('.pin').forEach((el) => el.classList.toggle('sel', el.dataset.pin === p.id));
    const reg = regionAt(cp.x, cp.y);
    let h = head('Marqueur perso' + (p.cat ? ' · ' + esc(p.cat) : ''), esc(p.name), cp.color) + '<div class="mi-body">' +
      '<form data-form="marker-edit" data-id="' + esc(p.id) + '"><label class="lbl">Titre</label><input type="text" name="name" maxlength="120" value="' + esc(p.name) + '" required>' +
      '<label class="lbl">Catégorie</label><select class="searchbox" name="cat">' + MARK_CATS.map((c) => '<option' + ((p.cat || 'Repère') === c ? ' selected' : '') + '>' + c + '</option>').join('') + '</select>' +
      '<label class="lbl">Couleur</label><div class="swatches">' + Object.entries(MARK_COLORS).map(([k, c]) => '<button type="button" class="swatch" data-map="color" data-color="' + k + '" style="--sc:' + c + '" aria-pressed="' + ((p.color || 'teal') === k) + '" aria-label="Couleur ' + k + '"></button>').join('') + '</div><input type="hidden" name="color" value="' + esc(p.color || 'teal') + '">' +
      '<label class="lbl">Région</label><select class="searchbox" name="region">' + ctx.D.places.map((q) => '<option' + (p.region === q.name ? ' selected' : '') + '>' + esc(q.name) + '</option>').join('') + '<option' + (p.region === 'Autre' ? ' selected' : '') + '>Autre</option></select>' +
      '<label class="lbl">Note</label><textarea name="note" maxlength="600" placeholder="Détail, accès…">' + esc(p.note || '') + '</textarea>' +
      '<dl class="kv small" style="margin-top:8px"><dt>Coordonnées carte</dt><dd>' + (cp.placed ? 'x ' + cp.x.toFixed(1) + ' · y ' + cp.y.toFixed(1) + ' (sur 1000 × 1500)' : 'non placé — position indicative dans sa région') + (reg ? ' · ' + esc(reg.name) : '') + '</dd></dl>' +
      '<div class="mi-actions"><button class="btn small primary" type="submit">Enregistrer</button>' +
      '<button class="btn small" type="button" data-act="done" data-id="' + esc(p.id) + '">' + (ctx.isDone(p.id) ? '✓ Fait — décocher' : 'Cocher') + '</button>' +
      '<button class="btn small" type="button" data-act="fav" data-id="' + esc(p.id) + '">' + (ctx.isFav(p.id) ? '★ Favori' : '☆ Favori') + '</button>' +
      '<button class="btn small danger" type="button" data-map="del-marker" data-id="' + esc(p.id) + '">Supprimer</button></div></form></div>';
    showInfo(h);
    if (isNew) { const inp = document.querySelector('#mapInfo input[name=name]'); if (inp) { inp.focus(); inp.select(); } }
  }
  function openNewMarker(x, y) {
    const reg = regionAt(x, y);
    const p = { id: ctx.uid('p'), name: 'Nouveau marqueur', region: reg ? reg.name : 'Autre', note: '', x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, color: 'teal', cat: 'Repère' };
    ctx.S.places.push(p); ctx.save(); ctx.reindexCustom();
    ui.adding = false; stage.classList.remove('adding');
    const hint = stage.querySelector('.map-hint'); if (hint) hint.remove();
    const ab = stage.querySelector('[data-map="add"]'); if (ab) { ab.classList.remove('on'); ab.setAttribute('aria-pressed', 'false'); }
    renderPins(); updateLayerCounts();
    openCustom(customPins().find((c) => c.id === p.id), true);
    ctx.toast('Marqueur posé — donne-lui un titre');
  }
  function updateLayerCounts() { LAYERS.forEach((l) => { const el = document.querySelector('[data-layer-n="' + l.key + '"]'); if (el) el.textContent = layerCount(l.key); }); }

  function goto(id, zoom) {
    const p = pinById(id) || regionPin(id);
    if (!p) { ctx.toast('Pas de position sur la carte pour cet élément'); return false; }
    if (p.layer && ui.layers[p.layer] === false) { ui.layers[p.layer] = true; const chip = document.querySelector('[data-layer="' + p.layer + '"]'); if (chip) chip.setAttribute('aria-pressed', 'true'); renderPins(); }
    if (p.layer === 'regions') { centerOn(p.x, p.y, zoom || 1.9); openRegion(p.region); }
    else { openPin(id); centerOn(p.x, p.y, zoom || 3); }
    return true;
  }

  // ---------- Recherche carte ----------
  let qTimer = 0;
  function renderResults(q) {
    const box = document.getElementById('mapResults'); if (!box) return;
    const nq = ctx.norm(q.trim());
    if (!nq) { box.hidden = true; box.innerHTML = ''; return; }
    const esc = ctx.esc;
    const all = REGIONS.map((r) => ({ id: r.id, name: r.name, type: 'Région', color: r.color }))
      .concat(buildPins().map((p) => ({ id: p.id, name: p.name, type: (ctx.INDEX.get(p.id) || {})._type || '', color: layerColor[p.layer] })))
      .concat(customPins().map((p) => ({ id: p.id, name: p.name, type: 'Marqueur perso', color: p.color })));
    const res = all.filter((x) => ctx.norm(x.name).includes(nq)).slice(0, 12);
    box.innerHTML = res.length ? res.map((x) => '<button data-map="goto" data-id="' + esc(x.id) + '"><span class="pin-dot" style="--lc:' + x.color + '"></span><span style="min-width:0"><span>' + ctx.highlight(x.name, q) + '</span><small>' + esc(x.type) + '</small></span></button>').join('') : '<div class="empty small">Aucun repère sur la carte.</div>';
    box.hidden = false;
  }

  // ---------- Gestes ----------
  const pointers = new Map();
  let gesture = null;
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function bindGestures() {
    let lastTap = 0, lastTapPos = null;
    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.map-ctrl,.map-info,.map-hint')) return;
      stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      cancelAnimationFrame(inertia); cancelAnimationFrame(animId);
      if (pointers.size === 1) gesture = { type: 'drag', sx: e.clientX, sy: e.clientY, tx: view.tx, ty: view.ty, moved: false, target: e.target, t0: performance.now(), vx: 0, vy: 0, lx: e.clientX, ly: e.clientY, lt: performance.now() };
      else if (pointers.size === 2) { const [a, b] = [...pointers.values()]; gesture = { type: 'pinch', d0: dist(a, b), k0: view.k, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, tx: view.tx, ty: view.ty, moved: true }; }
      stage.classList.add('dragging');
    });
    stage.addEventListener('pointermove', (e) => {
      const m = screenToMap(e.clientX, e.clientY); const c = document.getElementById('mapCoord'); if (c && stage.contains(e.target)) c.textContent = 'X ' + (m.x / 10).toFixed(1).padStart(5, '0') + '  Y ' + (m.y / 10).toFixed(1).padStart(5, '0');
      if (!pointers.has(e.pointerId) || !gesture) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (gesture.type === 'drag' && pointers.size === 1) {
        const dx = e.clientX - gesture.sx, dy = e.clientY - gesture.sy;
        if (Math.hypot(dx, dy) > 6) gesture.moved = true;
        if (gesture.moved) {
          view.tx = gesture.tx + dx; view.ty = gesture.ty + dy; clampCam();
          const now = performance.now(), dt = Math.max(1, now - gesture.lt);
          gesture.vx = 0.8 * gesture.vx + 0.2 * (e.clientX - gesture.lx) / dt * 16; gesture.vy = 0.8 * gesture.vy + 0.2 * (e.clientY - gesture.ly) / dt * 16;
          gesture.lx = e.clientX; gesture.ly = e.clientY; gesture.lt = now;
          schedule();
        }
      } else if (gesture.type === 'pinch' && pointers.size >= 2) {
        const [a, b] = [...pointers.values()];
        const d = dist(a, b); const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        const r = stage.getBoundingClientRect();
        const nk = Math.max(view.fit * 0.9, Math.min(view.fit * 9, gesture.k0 * (d / Math.max(1, gesture.d0))));
        const f = nk / gesture.k0;
        // point sous le centre initial du pincement reste sous le centre courant
        view.k = nk;
        view.tx = (cx - r.left) - ((gesture.cx - r.left) - gesture.tx) * f;
        view.ty = (cy - r.top) - ((gesture.cy - r.top) - gesture.ty) * f;
        clampCam(); schedule();
      }
    });
    const end = (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      if (!gesture) return;
      if (pointers.size === 1) { const [a] = [...pointers.values()]; gesture = { type: 'drag', sx: a.x, sy: a.y, tx: view.tx, ty: view.ty, moved: true, target: null, vx: 0, vy: 0, lx: a.x, ly: a.y, lt: performance.now() }; return; }
      if (pointers.size > 0) return;
      stage.classList.remove('dragging');
      const g = gesture; gesture = null;
      if (g.type === 'drag' && !g.moved && e.type !== 'pointercancel') {
        const now = performance.now();
        const dbl = now - lastTap < 320 && lastTapPos && Math.hypot(e.clientX - lastTapPos.x, e.clientY - lastTapPos.y) < 30;
        lastTap = now; lastTapPos = { x: e.clientX, y: e.clientY };
        if (dbl && !ui.adding) { const r = stage.getBoundingClientRect(); zoomAt(1.8, e.clientX - r.left, e.clientY - r.top, true); return; }
        handleTap(e, g.target);
        return;
      }
      if (g.type === 'drag' && g.moved && (Math.abs(g.vx) > 0.5 || Math.abs(g.vy) > 0.5)) {
        let vx = g.vx, vy = g.vy;
        const step = () => { vx *= 0.93; vy *= 0.93; view.tx += vx; view.ty += vy; clampCam(); applyCam(); if (Math.abs(vx) > 0.2 || Math.abs(vy) > 0.2) inertia = requestAnimationFrame(step); };
        inertia = requestAnimationFrame(step);
      }
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      const r = stage.getBoundingClientRect();
      const f = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0018));
      zoomAt(f, e.clientX - r.left, e.clientY - r.top, false);
    }, { passive: false });
    stage.addEventListener('dblclick', (e) => e.preventDefault());
    // survol des régions (souris)
    stage.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const g = e.target.closest('.rg'); world.querySelectorAll('.rg.hot').forEach((x) => { if (x !== g) x.classList.remove('hot'); }); if (g) g.classList.add('hot'); });
    stage.addEventListener('keydown', (e) => { const g = e.target.closest('.rg'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openRegion(g.dataset.region); } });
  }
  function handleTap(e, target) {
    const pin = target && target.closest && target.closest('.pin');
    if (ui.adding) { const m = screenToMap(e.clientX, e.clientY); if (m.x < 0 || m.y < 0 || m.x > W || m.y > H) return; openNewMarker(m.x, m.y); return; }
    if (pin) { openPin(pin.dataset.pin); return; }
    const rg = target && target.closest && target.closest('.rg');
    if (rg) { openRegion(rg.dataset.region); return; }
    const m = screenToMap(e.clientX, e.clientY);
    const r = regionAt(m.x, m.y);
    if (r && m.y > 1040 && r.key === 'keys') { openRegion('keys'); return; }
    closeInfo();
  }

  // ---------- Montage ----------
  function mount(c, focusId) {
    ctx = c;
    stage = document.getElementById('mapStage'); if (!stage) return;
    world = document.getElementById('mapWorld'); pinLayer = document.getElementById('pinLayer');
    document.getElementById('view').classList.add('map-mode');
    buildPins();
    fitView();
    if (ui.cam && !focusId) { view.tx = ui.cam.tx; view.ty = ui.cam.ty; view.k = ui.cam.k; clampCam(); applyCam(); }
    renderPins();
    bindGestures();
    if (ui.sel && ctx.INDEX.get(ui.sel) && !focusId) { const id = ui.sel; if (byPlaceId[id]) openRegion(byPlaceId[id].key); else openPin(id); }
    if (focusId) setTimeout(() => goto(focusId), 60);
  }
  function unmount() { const v = document.getElementById('view'); if (v) v.classList.remove('map-mode'); stage = null; world = null; pinLayer = null; }
  function isMounted() { return !!stage && document.body.contains(stage); }

  // Événements propres à la carte (délégation)
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-map],[data-layer]');
    if (!b) { if (!e.target.closest('.map-search')) { const rb = document.getElementById('mapResults'); if (rb) rb.hidden = true; } return; }
    if (!ctx) return;
    if (b.dataset.layer) {
      const k = b.dataset.layer; ui.layers[k] = !ui.layers[k]; b.setAttribute('aria-pressed', String(ui.layers[k]));
      if (k === 'regions' && world) { const g = world.querySelector('#regionsLayer'); if (g) g.style.opacity = ui.layers.regions ? '' : '.35'; const kg = world.querySelector('.rg[data-region="keys"]'); if (kg) kg.style.opacity = ui.layers.regions ? '' : '.35'; }
      else renderPins();
      return;
    }
    const a = b.dataset.map;
    if (a === 'add' && !isMounted()) { ui.adding = true; ui.pending = null; location.hash = '#/carte'; return; }
    if (a === 'goto' && !isMounted()) { location.hash = '#/carte/' + encodeURIComponent(b.dataset.id); return; }
    if (!isMounted()) return;
    const r = stage.getBoundingClientRect();
    if (a === 'in') zoomAt(1.45, r.width / 2, r.height / 2, true);
    else if (a === 'out') zoomAt(1 / 1.45, r.width / 2, r.height / 2, true);
    else if (a === 'reset') { closeInfo(); animateTo((r.width - world.offsetWidth * view.fit) / 2, (r.height - world.offsetHeight * view.fit) / 2, view.fit); }
    else if (a === 'add') { ui.adding = !ui.adding; b.classList.toggle('on', ui.adding); b.setAttribute('aria-pressed', String(ui.adding)); stage.classList.toggle('adding', ui.adding);
      const old = stage.querySelector('.map-hint'); if (old) old.remove();
      if (ui.adding) { closeInfo(); stage.insertAdjacentHTML('beforeend', '<div class="map-hint">Touche la carte pour poser ton marqueur</div>'); } }
    else if (a === 'labels') { const on = pinLayer.dataset.labels === '1'; pinLayer.dataset.labels = on ? '0' : '1'; b.classList.toggle('on', !on); applyCam(); }
    else if (a === 'close-info') closeInfo();
    else if (a === 'region') openRegion(b.dataset.region);
    else if (a === 'goto') { const rb = document.getElementById('mapResults'); if (rb) rb.hidden = true; goto(b.dataset.id); }
    else if (a === 'color') { const f = b.closest('form'); f.querySelector('input[name=color]').value = b.dataset.color; f.querySelectorAll('.swatch').forEach((s) => s.setAttribute('aria-pressed', String(s === b))); }
    else if (a === 'del-marker') { if (confirm('Supprimer ce marqueur ?')) { const id = b.dataset.id; ctx.S.places = ctx.S.places.filter((p) => p.id !== id); delete ctx.S.done[id]; delete ctx.S.fav[id]; ctx.save(); ctx.reindexCustom(); closeInfo(); ctx.render(); ctx.toast('Marqueur supprimé'); } }
  });
  document.addEventListener('input', (e) => {
    if (e.target.dataset && e.target.dataset.mapQ !== undefined) { ui.q = e.target.value; clearTimeout(qTimer); qTimer = setTimeout(() => renderResults(ui.q), 120); }
  });
  document.addEventListener('change', (e) => {
    if (e.target.dataset && e.target.dataset.mapRoute !== undefined && ctx) { ui.route = e.target.value || null; renderRoute(); if (ui.route) { const g = world.querySelector('#routeLayer'); ctx.toast(g && +g.dataset.stops ? 'Tournée affichée : ' + g.dataset.stops + ' étape(s) localisée(s)' : 'Aucune étape de cette tournée n\'est liée à un repère de la carte'); } }
  });
  document.addEventListener('submit', (e) => {
    const f = e.target; if (f.dataset.form !== 'marker-edit' || !ctx) return;
    e.preventDefault();
    const p = ctx.S.places.find((x) => x.id === f.dataset.id); if (!p) return;
    const fd = new FormData(f);
    p.name = String(fd.get('name') || '').trim() || 'Marqueur'; p.cat = String(fd.get('cat') || 'Repère'); p.color = String(fd.get('color') || 'teal');
    p.region = String(fd.get('region') || ''); p.note = String(fd.get('note') || '').trim();
    ctx.save(); ctx.reindexCustom(); renderPins(); ctx.toast('Marqueur enregistré');
    openCustom(customPins().find((c) => c.id === p.id));
  });
  window.addEventListener('resize', () => { if (isMounted()) { const z = view.k / view.fit; const cx = (stage.clientWidth / 2 - view.tx) / view.k, cy = (stage.clientHeight / 2 - view.ty) / view.k; fitView(); view.k = view.fit * z; view.tx = stage.clientWidth / 2 - cx * view.k; view.ty = stage.clientHeight / 2 - cy * view.k; clampCam(); applyCam(); } });

  // Rafraîchir le panneau après coche/favori
  function refresh() {
    if (!isMounted()) return;
    renderPins();
    const i = document.getElementById('mapInfo');
    if (i && !i.hidden && ui.sel) { if (i.querySelector('form[data-form="marker-edit"]')) return; if (byPlaceId[ui.sel]) openRegion(byPlaceId[ui.sel].key); else openPin(ui.sel); }
  }

  window.LC_MAP = { html, mount, unmount, isMounted, refresh, goto, hasPin: (id) => !!(pinById(id) || regionPin(id)), setCtx: (c) => { ctx = c; }, ui };
})();
