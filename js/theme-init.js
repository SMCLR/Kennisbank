/* Zet de gekozen stijl vóór het eerste renderen (voorkomt een kleurflits). */
(function () {
  try {
    var t = localStorage.getItem('tkb.theme');
    var legacy = { light: 'classic', dark: 'night', gerding: 'lester', bult: 'koekje', leeuwarden: 'friesland' };
    if (legacy[t]) {
      t = legacy[t];
      localStorage.setItem('tkb.theme', t);
    }
    // Geheime stijlen alleen na inloggen in deze browsersessie (zie codeForm in app.js).
    var authList = [];
    try { authList = JSON.parse(sessionStorage.getItem('tkb.auth.v1') || '[]'); } catch (e) { authList = []; }
    if (!Array.isArray(authList)) authList = [];
    if (!/^(classic|night|ocean|forest|lilac|sunset|terminal|print)$/.test(t || '') && authList.indexOf(t) < 0) t = 'classic';
    if (!/^(classic|night|ocean|forest|lilac|sunset|terminal|print|blueprint|newspaper|cyberpunk|retro95|brutalist|lester|koekje|friesland|wiki|sharepoint|teletext|bauhaus|macclassic|hifi|washi|deco|frosted|rozekoek|apple|kuuruur|volvo)$/.test(t || '')) t = 'classic';
    document.documentElement.setAttribute('data-theme', t);
  } catch (e) { document.documentElement.setAttribute('data-theme', 'classic'); }
})();
