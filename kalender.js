globalThis.kalender = (() => {
  const format = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' });

  function gueltig(tag) {
    return /^\d{4}-\d{2}-\d{2}$/.test(tag) && Number.isFinite(Date.parse(tag))
      && new Date(tag).toISOString().startsWith(tag);
  }

  function verschiebe(tag, tage) {
    const datum = new Date(tag);
    datum.setUTCDate(datum.getUTCDate() + tage);
    return datum.toISOString().slice(0, 10);
  }

  function lese(tag, daten) {
    if (!gueltig(tag) || !daten || typeof daten !== 'object' || Array.isArray(daten)) return null;
    const vers = daten[tag];
    if (![vers?.stelle, vers?.text].every(wert => typeof wert === 'string' && wert.trim())) return null;
    return vers;
  }

  // Buchkürzel für die Direktlinks der Deutschen Bibelgesellschaft.
  const kuerzel = {
    '1. Mose': 'GEN', '2. Mose': 'EXO', '3. Mose': 'LEV', '4. Mose': 'NUM', '5. Mose': 'DEU',
    Josua: 'JOS', Richter: 'JDG', Rut: 'RUT', '1. Samuel': '1SA', '2. Samuel': '2SA',
    '1. Könige': '1KI', '2. Könige': '2KI', '1. Chronik': '1CH', '2. Chronik': '2CH',
    Esra: 'EZR', Nehemia: 'NEH', Ester: 'EST', Hiob: 'JOB', Psalm: 'PSA', Sprüche: 'PRO',
    Prediger: 'ECC', Hohelied: 'SNG', Jesaja: 'ISA', Jeremia: 'JER', Klagelieder: 'LAM',
    Hesekiel: 'EZK', Daniel: 'DAN', Hosea: 'HOS', Joel: 'JOL', Amos: 'AMO', Obadja: 'OBA',
    Jona: 'JON', Micha: 'MIC', Nahum: 'NAM', Habakuk: 'HAB', Zefanja: 'ZEP',
    Haggai: 'HAG', Sacharja: 'ZEC', Maleachi: 'MAL'
  };

  function kapitel(stelle) {
    const teile = stelle.trim().match(/^(.+?)\s+(\d+),\s*(\d+)$/);
    if (!teile || !Object.hasOwn(kuerzel, teile[1])) return null;
    return 'https://www.die-bibel.de/bibel/LU17/' + [kuerzel[teile[1]], teile[2], teile[3]].join('.');
  }

  return { heute: (zeit = new Date()) => format.format(zeit), gueltig, verschiebe, lese, kapitel };
})();
