/* Zet de gekozen stijl vóór het eerste renderen (voorkomt een kleurflits). */
(function () {
  try {
    var t = localStorage.getItem('tkb.theme');
    var legacy = { light: 'classic', dark: 'night', gerding: 'lester', bult: 'koekje', leeuwarden: 'friesland' };
    if (legacy[t]) {
      t = legacy[t];
      localStorage.setItem('tkb.theme', t);
    }
    // Geheime stijlen alleen na inloggen in deze browsersessie (zie openGate in app.js).
    var authed = false;
    try { authed = sessionStorage.getItem('tkb.auth.v1') === '1'; } catch (e) { authed = false; }
    if (!authed && !/^(classic|night|ocean|forest|lilac|sunset|terminal)$/.test(t || '')) t = 'classic';
    if (!/^(classic|night|ocean|forest|lilac|sunset|terminal|blueprint|newspaper|cyberpunk|retro95|brutalist|lester|koekje|friesland|wiki|sharepoint|teletext|bauhaus|macclassic|hifi|washi|deco)$/.test(t || '')) t = 'classic';
    document.documentElement.setAttribute('data-theme', t);
  } catch (e) { document.documentElement.setAttribute('data-theme', 'classic'); }
})();
