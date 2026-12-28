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

  // Worterklärungen für die deutsche Lesung. Mehrdeutiges nur im passenden Ausdruck.
  const glossar = new Map();
  function erklaere(formen, sinn) {
    for (const form of formen.split('|')) glossar.set(form.toLowerCase(), sinn);
  }
  erklaere('Reisige|Reisigen', 'berittene Krieger');
  erklaere('Tartschen', 'Schilde zum Schutz im Kampf');
  erklaere('Trabanten', 'Leibwächter des Königs');
  erklaere('Erzschenken', 'hoher Beamter des assyrischen Königs');
  erklaere('Landpfleger', 'Statthalter, der im Auftrag des Herrschers ein Gebiet verwaltet');
  erklaere('Kämmerer', 'Beamte am Königshof');
  erklaere('Kebsweiber', 'Nebenfrauen mit geringerem rechtlichem Rang');
  erklaere('Dirne', 'hier eine junge Frau');
  erklaere('Dirnen', 'hier junge Frauen im Dienst einer anderen Frau');
  erklaere('Kindsnöten', 'Geburtswehen');
  erklaere('Fronarbeiter', 'Menschen, die zu Arbeit für den Herrscher verpflichtet wurden');
  erklaere('zinsbar', 'zu regelmäßigen Abgaben verpflichtet');
  erklaere('Morgengabe', 'Geschenk des Bräutigams an die Braut');
  erklaere('Mannsbilder', 'hier einfach Männer');
  erklaere('Händel', 'Streitigkeiten oder Rechtsfälle');
  erklaere('Pestilenz', 'schwere ansteckende Seuche');
  erklaere('Farren|Farre', 'Stier');
  erklaere('Rosse|Rossen', 'Pferde');
  erklaere('feiste', 'gut genährte');
  erklaere('Gewürm', 'kleine Tiere, die auf dem Boden kriechen');
  erklaere('Weidwerk', 'Jagd oder ihre Beute');
  erklaere('Tenne|Tennen', 'fester Platz, auf dem Getreide gedroschen wird');
  erklaere('geworfelt', 'in die Luft geworfen, damit der Wind die Spreu vom Korn trennt');
  erklaere('Wurfschaufel', 'Schaufel zum Trennen von Korn und Spreu');
  erklaere('geschoßt', 'hier von der Gerste gesagt, die schon Ähren trug');
  erklaere('Kelter', 'Presse, mit der man Saft aus Trauben gewinnt');
  erklaere('gekeltert', 'wie Trauben in der Weinpresse zertreten');
  erklaere('Leibrock', 'langes, direkt am Körper getragenes Kleidungsstück');
  erklaere('Handfaß', 'Becken, an dem sich die Priester wuschen');
  erklaere('Schneuzen', 'Werkzeuge zum Kürzen der Lampendochte');
  erklaere('Gezelten', 'Zelten');
  erklaere('Malstein', 'aufgestellter Stein als religiöses Zeichen');
  erklaere('Drommete|Drommeten', 'frühere Bezeichnung für eine Trompete');
  erklaere('Drommetentag', 'Festtag, an dem Hörner oder Trompeten erklingen');
  erklaere('Psalter|Psaltern', 'hier ein Saiteninstrument');
  erklaere('Psalterspiel', 'Musik auf einem Saiteninstrument');
  erklaere('Zimbeln', 'zwei Metallbecken, die man gegeneinanderschlägt');
  erklaere('Sela', 'Hinweis in den Psalmen, vielleicht auf eine musikalische Pause');
  erklaere('Zebaoth', 'Heerscharen. „HERR Zebaoth“ bedeutet „Herr der Heerscharen“');
  erklaere('Heiden', 'hier die anderen Völker außerhalb Israels');
  erklaere('Passah', 'Fest zur Erinnerung an den Auszug aus Ägypten');
  erklaere('Laubhüttenfest', 'Erntefest, bei dem das Wohnen in Hütten an die Wüstenzeit erinnert');
  erklaere('Levit|Leviten', 'Angehörige des Stammes Levi, die am Heiligtum Dienst taten');
  erklaere('Lade', 'Truhe, häufig die heilige Bundeslade');
  erklaere('Gnadenstuhl', 'Deckplatte der Bundeslade');
  erklaere('Cherubim', 'geflügelte Wesen, die heilige Orte bewachen');
  erklaere('Schaubrote', 'Brote, die im Heiligtum auf einem Tisch vor Gott lagen');
  erklaere('Brandopfer', 'Opfer, bei dem das Tier auf dem Altar verbrannt wurde');
  erklaere('Speisopfer|Speisopfern', 'Opfergabe aus Getreide, Mehl oder Gebäck');
  erklaere('Trankopfer', 'Flüssigkeit, meist Wein, die als Opfer ausgegossen wurde');
  erklaere('Sündopfer|Sündopfern', 'Opfer zur Reinigung und Sühne nach einer Verfehlung');
  erklaere('Schuldopfer|Schuldopfern', 'Opfer, das mit der Wiedergutmachung einer Schuld verbunden war');
  erklaere('Hebe|Hebopfer', 'Anteil einer Gabe, der für Gott oder die Priester bestimmt war');
  erklaere('Webeopfer', 'Gabe, die mit einer feierlichen Bewegung Gott dargebracht wurde');
  erklaere('Semmelmehl', 'hier besonders fein gemahlenes Mehl');
  erklaere('ungesäuerte|ungesäuerten', 'ohne Sauerteig gebackene');
  erklaere('Elle|Ellen', 'Längenmaß vom Ellenbogen bis zur Fingerspitze, etwa ein halber Meter');
  erklaere('Gera', 'kleine Gewichtseinheit, ein Zwanzigstel eines Schekels');
  erklaere('Lot des Heiligtums', 'Gewicht nach dem Maß des Heiligtums, ein Schekel');
  erklaere('morgenwärts|aufgangwärts|gegen Morgen', 'nach Osten, zum Sonnenaufgang hin');
  erklaere('abendwärts', 'nach Westen, zum Sonnenuntergang hin');
  erklaere('Mittagsland', 'das Land im Süden');
  erklaere('Mittagstor', 'Tor auf der Südseite');
  erklaere('gegen Mittag|von Mittag|vom Mittag', 'hier ist der Süden gemeint');
  erklaere('gegen Mitternacht|gen Mitternacht|von Mitternacht', 'hier ist der Norden gemeint');
  erklaere('daselbst', 'dort, an genau diesem Ort');
  erklaere('darnach', 'danach oder dem entsprechend');
  erklaere('hinfürder', 'von jetzt an');
  erklaere('deswillen', 'deshalb');
  erklaere('allzumal', 'alle miteinander');
  erklaere('allewege', 'immer, zu jeder Zeit');
  erklaere('wiewohl', 'obwohl');
  erklaere('heischt', 'verlangt, fordert');
  erklaere('gebricht', 'fehlt, mangelt');
  erklaere('nimmer gebrechen', 'niemals fehlen');
  erklaere('reut', 'tut leid');
  erklaere('reute', 'tat leid');
  erklaere('innewerden', 'erkennen oder sich bewusst werden');
  erklaere('ehernen', 'aus Metall, meist Bronze');
  erklaere('ausgereckten', 'ausgestreckten');
  const muster = new RegExp('(?<!\\p{L})(' + [...glossar.keys()].join('|') + ')(?!\\p{L})', 'giu');
  function wortteile(text) {
    return text.split(muster).map((teil, i) => ({
      text: teil, sinn: i % 2 ? glossar.get(teil.toLowerCase()) : undefined
    }));
  }

  return { wortteile, heute: (zeit = new Date()) => format.format(zeit), gueltig, verschiebe, lese, kapitel };
})();
