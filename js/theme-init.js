/* Zet de gekozen stijl vóór het eerste renderen (voorkomt een kleurflits). */
(function () {
  try {
    var t = localStorage.getItem('tkb.theme');
    var legacy = { light: 'classic', dark: 'night', gerding: 'lester', bult: 'koekje', leeuwarden: 'friesland' };
    if (legacy[t]) {
      t = legacy[t];
      localStorage.setItem('tkb.theme', t);
    }
    if (!/^(classic|night|ocean|forest|lilac|sunset|terminal|blueprint|newspaper|cyberpunk|retro95|brutalist|lester|koekje|friesland|wiki|sharepoint)$/.test(t || '')) t = 'classic';
    document.documentElement.setAttribute('data-theme', t);
  } catch (e) { document.documentElement.setAttribute('data-theme', 'classic'); }
})();
