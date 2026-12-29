'use strict';

const $ = selector => document.querySelector(selector);
const { heute, lese, kapitel, verschiebe, gueltig } = kalender;
const tags = Object.keys(losungen).filter(gueltig).sort();
const ersterTag = tags[0];
const datumIndex = new Map(tags.map((d,i) => [d,i]));
let gespeichert;
try { gespeichert = localStorage.getItem('losungen.sprache'); } catch { /* privat */ }
const wahl = new URL(location.href).searchParams.get('lang') ?? gespeichert;
const code = Object.hasOwn(sprachen, wahl) ? wahl : 'de';
const sprache = sprachen[code];
const ui = sprache.ui;
const menu = sprache.menu || code;
const locale = Intl.DateTimeFormat.supportedLocalesOf(menu).length ? menu : 'en';
const datumFormat = optionen => new Intl.DateTimeFormat(locale, {
  calendar:'gregory', timeZone:'UTC', ...optionen
});
const lang = datumFormat({dateStyle:'full'});
const kurz = datumFormat({month:'long',year:'numeric'});
const nummer = new Intl.NumberFormat(locale);
globalThis.texte = {};
document.documentElement.lang = menu;
document.documentElement.dir = ['ar','fa','he','ur'].includes(menu) ? 'rtl' : 'ltr';

function beschriftung(selector, text) {
  $(selector).setAttribute('aria-label', text);
}

function uebersetzen() {
  $('.marke').lastChild.textContent = ui[0];
  $('.marke').href = './index.html?lang=' + code;
  beschriftung('nav', ui[0]);
  $('#archiv').textContent = $('#a-titel').textContent = ui[2];
  $('#info').textContent = ui[3];
  $('.original').firstChild.textContent = ui[19];
  $('#kopieren').lastChild.textContent = $('#k-titel').textContent = ui[5];
  $('#teilen').lastChild.textContent = ui[6];
  $('#kopieren').title = ui[5];
  $('#teilen').title = ui[6];
  beschriftung('textarea',ui[5]);
  $('#s-titel').textContent = ui[8];
  $('#sprache span').textContent = code.toUpperCase();
  beschriftung('#sprache', ui[8] + ' · ' + sprache.name);
  $('#sprache').title = ui[8];
  $('#suche').placeholder = ui[9];
  beschriftung('#suche',ui[9]);
  document.querySelectorAll('dialog form button').forEach(button => button.setAttribute('aria-label',ui[10]));
  ['#modus','#zurueck','#weiter','#frueher','#spaeter'].forEach((id,i) => beschriftung(id,ui[11+i]));
  const woche = datumFormat({weekday:'short'});
  document.querySelectorAll('.woche span').forEach((span,i) => {
    span.textContent = woche.format(new Date(Date.UTC(2026,0,5+i)));
  });
  if (code !== 'de') {
    $('#h-titel').textContent = ui[3];
    $('#hintergrund p').textContent = ui[18];
    document.querySelectorAll('#hintergrund h3, #hintergrund p ~ p').forEach(el => el.remove());
    document.querySelectorAll('#hintergrund .linksammlung a').forEach((a,i) => a.firstChild.textContent = ui[19+i]);
  }
  $('#n-titel').textContent = sprache.ausgabe;
  $('#rechte').textContent = sprache.copyright || (sprache.lizenzUrl || sprache.nachweis ? '' : sprache.lizenz || sprache.name);
  for (const [id,url] of [['#lizenz',sprache.nachweis || sprache.lizenzUrl],['#quelle-link',sprache.url],['#daten-link',sprache.quelle]]) {
    $(id).hidden = !url;
    if (!url) continue;
    $(id).href = url;
    $(id).textContent = (id === '#lizenz' ? sprache.lizenz : new URL(url).hostname) + ' ↗';
  }
}

function normalisiere(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
}

const namen = new Intl.DisplayNames(locale, {type:'language'});
const englisch = new Intl.DisplayNames('en', {type:'language'});
function direktlink(id) {
  return sprachen[id].bible || sprachen[id].ebible || id === 'et';
}
const optionen = Object.entries(sprachen).map(([id,s]) => {
  const button = document.createElement('button');
  button.dataset.lang = id;
  button.setAttribute('aria-pressed',String(id === code));
  const titel = document.createElement('bdi');
  titel.lang = id;
  titel.textContent = s.name;
  const detail = document.createElement('small');
  const label = (menu === 'de' ? s.de : namen.of(id)) || id;
  const hinweis = s.extern ? '↗ ' + (menu === 'de' ? (direktlink(id) ? 'Verslink' : 'Sammlung') :
    new URL(s.url).hostname.replace('www.','')) : '';
  const fallback = s.menu ? (menu === 'de' ? 'Menü auf ' : '') + namen.of(s.menu) : '';
  const beschreibung = normalisiere(label) === normalisiere(s.name) ? id.toUpperCase() : label;
  detail.textContent = [beschreibung, hinweis, fallback].filter(Boolean).join(' · ');
  button.append(titel,detail);
  button.onclick = () => {
    try { localStorage.setItem('losungen.sprache',id); } catch { /* URL genügt */ }
    $('#sprachwahl').close();
    const url = new URL(location.href);
    url.searchParams.set('lang',id);
    url.hash = '';
    location.assign(url);
  };
  return {button,label,extern:!!s.extern,suche:normalisiere([id,s.name,label,englisch.of(id),s.de,s.ausgabe].join(' '))};
}).sort((a,b) => a.extern-b.extern || a.label.localeCompare(b.label,locale));

function filtern() {
  const eingabe = normalisiere($('#suche').value.trim());
  const treffer = optionen.filter(opt => opt.suche.includes(eingabe));
  if (!eingabe) treffer.sort((a,b) => Number(b.button.dataset.lang === code) - Number(a.button.dataset.lang === code));
  $('#sprachenliste').replaceChildren(...treffer.map(opt => opt.button));
  $('#sprachenliste').scrollTop = 0;
  const lokal = treffer.filter(opt => !opt.extern).length;
  $('#ergebnis').textContent = menu === 'de' ? lokal + ' direkt lesbar  ·  ' + (treffer.length-lokal) + ' extern ↗'
    : ui[8] + ' · ' + nummer.format(lokal) + '  /  ↗ ' + nummer.format(treffer.length-lokal);
}

$('#sprache').onclick = () => {
  $('#suche').value = '';
  filtern();
  $('#sprachwahl').showModal();
  if (location.hash === '#sprachen') {
    try { history.replaceState(null, '', location.href.split('#')[0]); } catch { /* lokaler Dateiaufruf */ }
  }
};
$('#suche').oninput = filtern;
$('#suche').onkeydown = event => {
  if (event.key === 'Enter' && $('#sprachenliste').childElementCount === 1) $('#sprachenliste button').click();
};
$('#ausgabe').onclick = () => $('#nachweis').showModal();

const estnischeBuecher = '1Ms 2Ms 3Ms 4Ms 5Ms Jos Km Rt 1Sm 2Sm 1Kn 2Kn 1Aj 2Aj Esr Ne Est Ii Ps Õp Kg Ül Js Jr Nl Hs Tn Ho Jl Am Ob Jn Mi Na Ha Sf Hg Sk Ml'.split(' ');
const usfm = 'GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL'.split(' ');
const englischeBuecher = Object.fromEntries(
  'Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|1 Samuel|2 Samuel|1 Kings|2 Kings|1 Chronicles|2 Chronicles|Ezra|Nehemiah|Esther|Job|Psalms|Proverbs|Ecclesiastes|Song of Songs|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi'.split('|')
    .map((name,i) => [usfm[i],name])
);

function tagesvers(datum) {
  const original = lese(datum,losungen);
  if (!original) return null;
  if (code === 'de') return {...original, link:kapitel(original.stelle), label:'Luther 2017'};
  const i = datumIndex.get(datum);
  if (sprache.extern) {
    const referenz = versLinks[i];
    const [buch,kap,vers] = referenz.split('.');
    let link = sprache.url;
    if (sprache.bible) link = 'https://www.bible.com/bible/' + sprache.bible + '/' + referenz + '.' + (sprache.kuerzel || sprache.ausgabe);
    if (sprache.ebible) {
      const nummer = kap.padStart(buch === 'PSA' ? 3 : 2,'0');
      link = 'https://ebible.org/' + sprache.ebible + '/' + buch + nummer + '.htm';
    }
    if (code === 'et') {
      link += '?q=' + encodeURIComponent(estnischeBuecher[usfm.indexOf(buch)] + ' ' + kap + (vers ? ':' + vers : ''));
    }
    const titel = englischeBuecher[buch] + ' ' + kap + (vers ? ':' + vers : '');
    return {text:titel,stelle:sprache.name,link,label:(direktlink(code) ? ui[4] + ' · ' : '') + new URL(link).hostname.replace('www.','')+' ↗'};
  }
  const eintrag = texte[code]?.[i];
  if (!eintrag) {
    const deutsch = new URL(location.href);
    deutsch.searchParams.set('lang','de');
    deutsch.searchParams.set('tag',datum);
    return {text:ui[16],stelle:original.stelle,fehlt:true,link:deutsch.href,label:'Deutsch · Luther 1912'};
  }
  const [stelle,text,buch] = eintrag;
  const link = sprache.ebible ? 'https://ebible.org/'+sprache.ebible+'/'+buch+'.htm' : null;
  return {stelle,text,link,label:ui[4]+' ↗'};
}

let aktuell = heute();

let tag;
let monat;
let timer;

const wendenTexte = {
  de:['Blatt wenden','Zur Losung'], en:['Turn page','Daily text'],
  ar:['قراءة وترنيمة','آية اليوم'], my:['ကျမ်းချက်နှင့်ဓမ္မသီချင်း','နေ့စဉ်ကျမ်းချက်'],
  zh:['经文与诗歌','今日经文'], da:['Tekst og salme','Dagens ord'],
  fa:['متن و سرود','آیۀ امروز'], fi:['Teksti ja virsi','Päivän sana'],
  fr:['Lecture et cantique','Verset du jour'], it:['Lettura e inno','Versetto del giorno'],
  ja:['聖句と賛美歌','今日のみことば'], lv:['Lasījums un dziesma','Dienas pants'],
  nl:['Lezing en lied','Dagtekst'], pl:['Czytanie i pieśń','Werset dnia'],
  pt:['Leitura e hino','Versículo do dia'], ru:['Чтение и гимн','Стих дня'],
  sv:['Läsning och psalm','Dagens ord'], es:['Lectura e himno','Versículo del día'],
  cs:['Čtení a píseň','Verš dne'], hu:['Ige és ének','Napi ige'],
  uk:['Читання та гімн','Вірш дня'], th:['บทอ่านและเพลงสรรเสริญ','ข้อพระคัมภีร์ประจำวัน'],
  mg:['Vakiteny sy hira','Andininy anio'], no:['Lesning og salme','Dagens ord'],
  sr:['Читање и песма','Стих дана'], eo:['Legaĵo kaj himno','Hodiaŭa verso'],
  el:['Ανάγνωσμα και ύμνος','Εδάφιο ημέρας'], he:['קריאה ושיר','פסוק היום']
};
globalThis.lehrtexte = {};
const mitLehrtext = new Set(Object.keys(wendenTexte).filter(id => id !== 'de' && id !== 'he'));
let hinten = false;

function rueckseite(vers) {
  const eintrag = tagesplan.tage[tag];
  const verfuegbar = !!(vers && eintrag);
  hinten = verfuegbar && new URL(location.href).searchParams.get('seite') === '2';
  $('#wenden').hidden = $('.linksrum').hidden = !verfuegbar;
  $('#vorderseite').hidden = hinten;
  $('#rueckseite').hidden = $('#lied').hidden = !hinten;
  $('main').classList.toggle('umgedreht', hinten);
  const label = (wendenTexte[code] || wendenTexte.en)[Number(hinten)];
  $('.wendehinweis span').textContent = label;
  beschriftung('.linksrum',code === 'de' ? label + ' · linker Rand' : label);
  if (!hinten) return;

  $('#kapitel').hidden = true;
  const {literatur,lesung,musik} = eintrag;
  const m = lesung ? andacht.motive[lesung] : stimmen.motive[literatur] || tagesplan.texte[literatur];
  $('#rueckseite').classList.toggle('literatur',!!literatur);
  let {text,quelle,url} = m;
  let spracheText = 'de';
  let titel = m.quelle;
  if (lesung) {
    const uebersetzt = lehrtexte[code]?.[m.ref];
    const [stelle,wortlaut] = uebersetzt || [m.stelle,m.text];
    text = wortlaut;
    titel = stelle;
    if (uebersetzt) spracheText = code;
    quelle = stelle + ' · ' + (uebersetzt ? sprache.ausgabe : 'Luther 1912');
    const [buch,kap] = m.ref.split('.');
    const ausgabe = uebersetzt ? sprache.ebible : 'deu1912';
    if (ausgabe) url = 'https://ebible.org/' + ausgabe + '/' + buch + kap.padStart(2,'0') + '.htm';
  }
  const englisch = m.sprache === 'en' && !!m.original;
  $('#uebertragung').hidden = !englisch;
  $('#uebertragung').textContent = englisch ? text : '';
  if (englisch) {
    text = m.original;
    spracheText = 'en';
  }
  $('#lehrtext').lang = spracheText;
  $('#lehrstelle').lang = englisch ? 'de' : spracheText;
  $('#lehrtext').textContent = text;
  $('#lehrtext').classList.toggle('lang',text.length > 155 || (literatur && (text.length > 100 || text.includes('\n'))));
  $('#lehrstelle bdi').textContent = quelle;
  $('#lehrstelle svg').toggleAttribute('hidden', !url);
  if (url) $('#lehrstelle').href = url;
  else $('#lehrstelle').removeAttribute('href');
  $('#originaltext').hidden = englisch || !m.original;
  $('#originaltext').open = false;
  $('#originaltext p').textContent = m.original || '';
  $('#originaltext p').lang = m.sprache || 'de';
  $('#frage').textContent = m.frage;
  const lied = $('#lied');
  const name = musik.titel + ' · ' + musik.artist;
  const kurz = musik.titel.replace(/ - (?:\d{4} |Remaster|Instrumental|Live |Aus '|Der offizielle).*$/i,'')
    .replace(/ \((?:feat\.|with |Arr\.).*$/i,'');
  $('#lied span').textContent = kurz + ' · ' + (name.length > 56 ? musik.artist.split(';')[0] : musik.artist);
  lied.title = name + ' · Spotify';
  beschriftung('#lied',lied.title);
  lied.href = 'https://open.spotify.com/track/' + musik.id;
  $('#kopieren').hidden = $('#teilen').hidden = false;
  document.title = titel + ' · ' + document.title;
}

// Die längsten Texte der gewählten Ausgabe bestimmen einen gemeinsamen Zuschlag.
// Die Messung erfolgt nur beim Laden und bei Größenänderungen, nie beim Blättern.
function blattGroesse() {
  const block = $('.block');
  if (code !== 'de' && !sprache.extern && globalThis.texte?.[code]) {
    const probe = document.createElement('div');
    probe.className = 'messung';
    probe.setAttribute('aria-hidden','true');
    const zeilen = texte[code].filter(Boolean).map(e => e[1])
      .sort((a,b) => b.length - a.length).slice(0,20);
    const deutsch = Object.values(losungen).map(e => e.text)
      .sort((a,b) => b.length - a.length).slice(0,20);
    for (const [sprache,texte] of [[code,zeilen],['de',deutsch]]) {
      for (const text of texte) {
        const h = document.createElement('h1');
        h.lang = sprache;
        h.textContent = text;
        probe.append(h);
      }
    }
    block.append(probe);
    const hoehen = Array.from(probe.children, h => h.offsetHeight);
    const differenz = Math.max(...hoehen.slice(0,zeilen.length)) - Math.max(...hoehen.slice(zeilen.length));
    probe.remove();
    const zusatz = differenz > 0 && innerWidth < 360 ? 32 : 0;
    block.style.setProperty('--mehr', Math.max(0,differenz + zusatz) + 'px');
  }
  schriftAnpassen();
}

// Kurze Lesehilfen. Nur einzelne Stellen haben eine eigene Erläuterung.
const stellenhinweise = {
  'Jeremia 22,28': 'Chonja ist ein anderer Name für Jojachin, den jungen König von Juda. Als er sich 597 v. Chr. den Babyloniern ergab, verschleppten sie ihn und seine Familie nach Babylon. Jeremia vergleicht den gestürzten König mit einem Gefäß, das niemand mehr haben will. Mit „seinem Samen“ sind seine Nachkommen gemeint. Vers 30 kündigt an, dass keiner von ihnen in Juda als König regieren wird.',
  '4. Mose 15,22': 'Was geschieht, wenn eine ganze Gemeinde ein Gebot übertritt, ohne es zu merken? Die Verse 22 bis 26 beschreiben, wie ein Opfer und die Fürsprache des Priesters die Versöhnung ermöglichen. Ab Vers 27 geht es um die Verfehlung eines Einzelnen.',
  '1. Könige 5,6': 'Hier wird aufgezählt, wie aufwendig Salomos Königshof und sein Heer versorgt wurden. Auf die Pferde für die Streitwagen und die berittenen Soldaten folgen die Beamten, die sogar Gerste und Stroh für die Tiere herbeischaffen mussten.',
  '1. Mose 15,12': 'Abram wartet auf ein Zeichen für Gottes Versprechen, ihm und seinen Nachkommen Land zu geben. Im Schlaf erfährt er zuerst von einer langen Zeit der Fremdherrschaft. Erst danach wird von der Rückkehr seiner Nachkommen erzählt.',
  '1. Mose 18,3': 'Abraham sieht drei Männer vor seinem Zelt. Er läuft ihnen entgegen, bittet sie zu bleiben und lässt für sie ein Essen bereiten. Im weiteren Gespräch kündigen die Besucher an, dass Sara einen Sohn bekommen wird.',
  '1. Mose 46,16': 'Jakob zieht mit seiner Familie nach Ägypten, wo sein Sohn Josef lebt. Die lange Liste nennt die Familien, die mitziehen. Hier ist Gad, einer von Jakobs Söhnen, mit seinen sieben Söhnen an der Reihe.',
  '5. Mose 8,8': 'Mose stellt dem Hunger in der Wüste die Fülle des versprochenen Landes gegenüber. An die Aufzählung schließt sich eine Warnung an. Wenn es den Menschen gut geht, könnten sie vergessen, wem sie das verdanken.',
  '1. Samuel 3,19': 'Der Junge Samuel hört nachts eine Stimme und hält sie zunächst für die des Priesters Eli. Mit Elis Hilfe erkennt er, wer ihn ruft. Der Vers beschreibt, wie Samuel später in ganz Israel als Prophet anerkannt wird.',
  'Sprüche 17,5': 'Der Spruch verbindet den Spott über arme Menschen mit der Schadenfreude über fremdes Unglück. Wer einen Menschen wegen seiner Armut verachtet, trifft damit auch dessen Schöpfer.',
  'Sprüche 28,23': 'Der Spruch fragt, wem man auf Dauer eher vertraut. Mit „straft“ ist hier gemeint, dass jemand einen anderen offen auf einen Fehler hinweist. Der Gegensatz ist die Schmeichelei.',
  'Psalm 119,105': 'Die betende Person hat geschworen, sich an Gottes Gebote zu halten, und bittet mitten in einer Notlage um Leben. Das Bild der Lampe macht anschaulich, wie ein Wort den nächsten Schritt zeigen kann.',
  'Psalm 148,8': 'In diesem Lied wird die ganze Schöpfung zum Lob aufgerufen. Nach Sonne, Mond und Sternen kommen Meerestiere, Wetter und Landschaften an die Reihe. Erst danach folgen die Menschen.',
  'Hiob 8,18': 'Hier spricht Bildad, einer von Hiobs Freunden. Er vergleicht den Menschen, der Gott vergisst, mit einer üppig wachsenden Pflanze. Wird sie ausgerissen, scheint sogar ihr früherer Standort sie vergessen zu haben.',
  'Hiob 21,11': 'Hiob widerspricht seinen Freunden. Wenn Unrecht immer bestraft wird, warum leben manche Gewalttäter so unbeschwert? Als Beispiel schildert er, wie ihre Kinder spielen und tanzen.',
  'Hiob 28,28': 'Das Kapitel schildert, wie Menschen tief unter der Erde kostbare Metalle finden. Aber wo lässt sich Weisheit finden? Der letzte Vers antwortet mit der Ehrfurcht vor Gott und der Abkehr vom Bösen.'
};
const buchhinweise = {
  '1. Mose':'Von den Anfängen der Welt führt die Erzählung zu Abraham, Isaak, Jakob und Josef. Immer wieder geht es um Nachkommen, Land und Konflikte in einer Familie.',
  '2. Mose':'Das Buch erzählt von der Befreiung aus Ägypten, dem Bund am Sinai und dem Bau eines Heiligtums, das Israel auf dem Weg begleiten soll.',
  '3. Mose':'Hier geht es um das Zusammenleben in der Nähe des Heiligtums. Die Vorschriften regeln unter anderem Opfer, Feste und den Umgang mit den Mitmenschen.',
  '4. Mose':'Israel ist von der Wüste Sinai bis an die Grenze des versprochenen Landes unterwegs. Erzählungen wechseln mit Stammeslisten und Vorschriften für die Gemeinschaft.',
  '5. Mose':'Kurz bevor Israel den Jordan überquert, blickt Mose auf die Wüstenzeit zurück. Er erinnert das Volk daran, wie es im neuen Land zusammenleben soll.',
  Josua:'Nach Moses Tod führt Josua Israel über den Jordan. Die Erzählungen und Grenzbeschreibungen erklären, wie das Land unter den Stämmen verteilt wird.',
  Richter:'Die Geschichten spielen vor der Zeit der Könige. In Krisen treten einzelne Frauen und Männer auf, die Israel aus der Bedrängnis führen.',
  '1. Samuel':'Israel bekommt seinen ersten König. Die Erzählung folgt dem Propheten Samuel, König Saul und dessen späterem Nachfolger David.',
  '2. Samuel':'David wird König über Israel. Neben seinen Erfolgen schildert das Buch auch Machtmissbrauch und die Kämpfe um die Nachfolge in seiner Familie.',
  '1. Könige':'Nach Davids Tod regiert Salomo. Später zerfällt das Reich in Israel im Norden und Juda im Süden. Propheten stellen das Handeln der Könige infrage.',
  '2. Könige':'Das Buch verfolgt den Weg der beiden Königreiche bis zur Eroberung Samarias durch Assyrien und Jerusalems durch Babylonien.',
  '1. Chronik':'Die Chronik ordnet Menschen und Familien in die Geschichte Israels ein. Nach den Stammbäumen rücken David und die Vorbereitungen für den Tempel in den Mittelpunkt.',
  '2. Chronik':'Die Chronik erzählt von Salomos Tempelbau und den Königen Judas. Sie fragt besonders danach, wie die Könige mit dem Gottesdienst in Jerusalem umgehen.',
  Esra:'Nach dem Exil kehren Gruppen aus Babylonien zurück. Es geht darum, wer zur Gemeinschaft gehört und wie der Tempel in Jerusalem wieder aufgebaut wird.',
  Nehemia:'Nach dem Exil wird die Stadtmauer Jerusalems wieder aufgebaut. Listen halten fest, wer zurückkehrt, mitarbeitet und Verantwortung übernimmt.',
  Ester:'Am persischen Königshof droht den Juden im ganzen Reich die Vernichtung. Ester muss entscheiden, wann sie es wagen kann, beim König für ihr Volk einzutreten.',
  Hiob:'Hiob verliert seine Kinder, seinen Besitz und seine Gesundheit. Im Streit mit seinen Freunden geht es darum, ob Leiden auf persönliche Schuld schließen lässt.',
  Psalm:'Die Psalmen sind Lieder und Gebete. Oft wechselt im selben Lied die Stimme zwischen Klage, Bitte, Vertrauen und Dank.',
  Sprüche:'Die Sprüche sammeln Erfahrungen aus dem Alltag. Häufig ergänzt die zweite Vershälfte die erste oder stellt ihr eine andere Haltung gegenüber.',
  Prediger:'Der Sprecher prüft, was von Arbeit, Reichtum und Weisheit bleibt, wenn alles Leben vergänglich ist.',
  Hohelied:'In diesen Liebesliedern suchen, beschreiben und vermissen zwei Liebende einander. Die Stimmen wechseln oft ohne Ankündigung.',
  Jesaja:'Die Texte kreisen um Jerusalem, die Bedrohung durch andere Reiche und die Hoffnung auf einen Neuanfang nach der Verbannung.',
  Jeremia:'Jeremia warnt Juda vor der Katastrophe, die mit der Eroberung Jerusalems durch Babylon eintritt. Im Buch stehen Anklagen, persönliche Klagen und Hoffnungsworte nebeneinander.',
  Klagelieder:'Die Gedichte beklagen die Zerstörung Jerusalems. Mal spricht die Stadt selbst wie eine trauernde Frau, mal sprechen die Überlebenden.',
  Hesekiel:'Hesekiel lebt unter den Verschleppten in Babylonien. Mit Visionen und Zeichenhandlungen deutet er den Verlust Jerusalems und die Hoffnung auf eine Rückkehr.',
  Daniel:'Erzählungen vom Leben an fremden Königshöfen und Visionen vom Aufstieg und Fall großer Reiche fragen, wie Menschen unter fremder Herrschaft treu bleiben können.',
  Hosea:'Hosea beschreibt das Verhältnis zwischen Gott und Israel mit Bildern aus einer verletzten Liebesbeziehung und aus dem Leben einer Familie.',
  Joel:'Eine verheerende Heuschreckenplage steht am Anfang. Der Prophet ruft zur gemeinsamen Klage und Umkehr auf und spricht von der Erneuerung des Landes.',
  Amos:'Amos klagt an, dass Wohlhabende auf Kosten armer Menschen leben und zugleich prächtige Gottesdienste feiern.',
  Obadja:'Der Prophet wirft dem Nachbarvolk Edom vor, die Not Jerusalems bei der Eroberung ausgenutzt zu haben.',
  Jona:'Jona soll der Stadt Ninive Unheil ankündigen. Als die Menschen umkehren und verschont werden, ärgert er sich über Gottes Erbarmen.',
  Micha:'Micha prangert an, wie Mächtige Land und Häuser an sich bringen. Daneben stehen Bilder einer Zukunft, in der Menschen in Frieden leben können.',
  Nahum:'Das Buch beschreibt den Untergang Ninives, der Hauptstadt des assyrischen Reiches, aus der Sicht der von Assyrien Bedrohten.',
  Habakuk:'Der Prophet fragt Gott, warum er Gewalt geschehen lässt und warum ausgerechnet ein gewalttätiges Reich das Unrecht bestrafen soll.',
  Zefanja:'Der Prophet warnt Jerusalem und die umliegenden Völker vor einem Tag des Gerichts. Am Ende steht die Hoffnung auf eine erneuerte Gemeinschaft.',
  Haggai:'Nach der Rückkehr aus dem Exil drängt der Prophet darauf, den Tempel in Jerusalem wieder aufzubauen.',
  Sacharja:'Nach dem Exil geht es um die Zukunft Jerusalems. Visionen und prophetische Worte begleiten den Wiederaufbau des Tempels.',
  Maleachi:'In Streitgesprächen über den Tempeldienst und das Zusammenleben fragt der Prophet, was Treue zu Gott im Alltag bedeutet.'
};

function zeigeUmfeld(v) {
  const [kapitel,nr] = v.stelle.split(',');
  const buch = kapitel.slice(0,kapitel.lastIndexOf(' '));
  const einzeln = stellenhinweise[v.stelle];
  $('#umfeld-art').textContent = einzeln ? 'Zur Stelle' : 'Zum Buch';
  $('#umfeld-titel').textContent = v.stelle;
  $('#einordnung').textContent = einzeln || buchhinweise[buch];
  $('#jojachin').hidden = v.stelle !== 'Jeremia 22,28';
  const feld = $('#nachbarn');
  feld.replaceChildren();
  for (const [nummer,text] of Object.entries({...v.umfeld,[nr]:v.text})) {
    const p = document.createElement('p');
    p.dataset.nr = nummer;
    if (nummer === nr) p.className = 'gezogen';
    mitWortnoten(p,text);
    feld.append(p);
  }
  $('#umfeld').showModal();
  $('#umfeld').scrollTop = 0;
}

window.addEventListener('keydown', e => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  if (e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ||
      $('dialog[open]') || e.target.isContentEditable ||
      e.target.closest('input,textarea,select,[role="slider"],[role="tablist"]')) return;
  e.preventDefault();
  const links = e.key === 'ArrowLeft';
  $(links !== (document.documentElement.dir === 'rtl') ? '#zurueck' : '#weiter').click();
});

function mitWortnoten(ziel, text) {
  const noten = [];
  for (const teil of kalender.wortteile(text)) {
    if (!teil.sinn) {
      ziel.append(teil.text);
      continue;
    }
    const wort = document.createElement('button');
    wort.className = 'wort';
    wort.textContent = teil.text;
    wort.setAttribute('aria-haspopup','dialog');
    wort.setAttribute('aria-label', teil.text + ' – Worterklärung');
    wort.onclick = () => {
      $('#begriff').textContent = teil.text;
      $('#sinn').textContent = teil.sinn;
      $('#erklaerung').showModal();
    };
    ziel.append(wort);
    noten.push(teil);
  }
  return noten;
}

function zusatz(ziel, teile, start) {
  ziel.replaceChildren();
  ziel.hidden = !teile.length;
  for (const [i,text] of teile.entries()) {
    const span = document.createElement('span');
    span.dataset.nr = start + i;
    mitWortnoten(span,text);
    if (i) ziel.append(' ');
    ziel.append(span);
  }
}

function lesetext(vers, ersatz = '') {
  const titel = $('#vers');
  const {vor = [], nach = []} = vers?.kontext || {};
  const nr = vers?.kontext ? Number(vers.stelle.split(',').pop()) : 0;
  $('#umfeld').close();
  $('#kontext').hidden = !vers?.umfeld;
  $('#kontext').onclick = vers?.umfeld ? () => zeigeUmfeld(vers) : null;
  $('#lesung').close();
  $('#erklaerung').close();
  $('#ganz').hidden = true;
  $('#ganz').onclick = null;
  $('#fussnote').hidden = true;
  $('#satz').classList.toggle('mit-kontext', !!nr);
  zusatz($('#davor'),vor,nr-vor.length);
  zusatz($('#danach'),nach,nr+1);
  titel.removeAttribute('data-nr');
  titel.removeAttribute('aria-description');
  titel.textContent = vers ? '' : ersatz;
  if (!vers) return;
  const noten = mitWortnoten(titel,vers.text);
  if (nr) {
    titel.dataset.nr = nr;
    titel.setAttribute('aria-description','Gezogener Vers ' + nr);
    const kapitel = vers.stelle.split(',')[0];
    $('#ganz').textContent = 'Ganzen Satz lesen · Verse ' + (nr-vor.length) + '–' + (nr+nach.length);
    $('#ganz').onclick = () => {
      $('#satz-titel').textContent = kapitel + ',' + (nr-vor.length) + '–' + (nr+nach.length);
      const feld = $('#lesetext');
      feld.replaceChildren();
      [...vor,vers.text,...nach].forEach((text,i) => {
        const absatz = document.createElement('p');
        absatz.dataset.nr = nr - vor.length + i;
        if (i === vor.length) absatz.className = 'gezogen';
        mitWortnoten(absatz,text);
        feld.append(absatz);
      });
      $('#lesung').showModal();
      $('#lesung').scrollTop = 0;
    };
  } else if (noten.length === 1) {
    $('#fussnote').textContent = noten[0].text + ' – ' + noten[0].sinn;
    $('#fussnote').hidden = false;
  }
}

function schriftAnpassen() {
  const feld = hinten ? $('#rueckseite') : $('.versraum');
  const text = hinten ? $('#lehrtext') : $('#vers');
  const satz = $('#satz');
  const kontext = !hinten && satz.classList.contains('mit-kontext');
  const fussnote = !hinten && !$('#fussnote').hidden;
  if (!hinten) {
    satz.classList.remove('kurz');
    $('#ganz').hidden = true;
  }
  feld.scrollTop = 0;
  function einpassen(min) {
    text.style.removeProperty('font-size');
    if (feld.scrollHeight <= feld.clientHeight) return true;
    let max = Math.floor(parseFloat(getComputedStyle(text).fontSize));
    while (min < max) {
      const mitte = Math.ceil((min+max)/2);
      text.style.fontSize = mitte+'px';
      if (feld.scrollHeight > feld.clientHeight) max = mitte-1;
      else min = mitte;
    }
    text.style.fontSize = min+'px';
    return feld.scrollHeight <= feld.clientHeight;
  }
  if (kontext || fussnote) {
    if (einpassen(innerWidth <= 530 ? 20 : 24)) return;
    satz.classList.add('kurz');
    $('#ganz').hidden = !kontext;
  }
  einpassen(innerWidth <= 530 ? 16 : 19);
}

let wendeAnimation;
function umdrehen(vonLinks = hinten) {
  const url = new URL(location.href);
  if (hinten) url.searchParams.delete('seite');
  else url.searchParams.set('seite', '2');
  try { history.pushState(null, '', url); }
  catch { location.assign(url); return; }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return zeigeTag();
  const root = document.documentElement;
  root.style.setProperty('--versatz', $('.zettel').offsetHeight * .18 + 'px');
  root.dataset.wende = vonLinks ? 'zurueck' : 'vor';
  if (document.startViewTransition) {
    const film = document.startViewTransition(zeigeTag);
    wendeAnimation = film;
    // Bei raschem Weiterblättern überspringt der Browser die laufende Animation.
    film.ready.catch(error => { if (error.name !== 'AbortError') console.warn(error); });
    film.finished.finally(() => {
      if (film === wendeAnimation) {
        delete root.dataset.wende;
        wendeAnimation = null;
      }
    });
  } else {
    zeigeTag();
    const falz = $('#falz');
    falz.classList.add('ersatz');
    falz.addEventListener('animationend', () => {
      delete root.dataset.wende;
      falz.classList.remove('ersatz');
    }, {once:true});
  }
}
$('#wenden').onclick = () => umdrehen(false);
$('.linksrum').onclick = () => umdrehen(true);
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && hinten && !$('dialog[open]')) umdrehen();
});

function zeigeTag() {
  const wunsch = new URL(location.href).searchParams.get('tag');
  aktuell = heute();
  tag = gueltig(wunsch) && wunsch <= aktuell ? wunsch : aktuell;
  if (gueltig(wunsch) && wunsch > aktuell) {
    try { history.replaceState(null, '', adresse(null)); } catch { /* Lokale Vorschau */ }
  }
  $('#weiter').disabled = tag >= aktuell;
  $('#zurueck').disabled = tag <= ersterTag;
  $('#heute').textContent = $('#zum-heute').textContent = ui[1];
  const vers = tagesvers(tag);
  const datum = lang.format(new Date(tag));
  $('time').dateTime = tag;
  $('time').textContent = datum;
  $('#datum').setAttribute('aria-label', datum + ', ' + ui[17]);
  $('#heute').setAttribute('aria-current', tag === aktuell ? 'page' : 'false');
  $('#archiv').setAttribute('aria-current', tag === aktuell ? 'false' : 'page');
  lesetext(code === 'de' ? vers : null, vers?.text ?? ui[16]);
  $('#vers').classList.toggle('lang', $('#vers').textContent.length > 120);
  $('#quelle').hidden = $('.aktionen').hidden = $('.zitat').hidden = !vers;
  $('#meldung').textContent = '';
  $('#stelle').textContent = vers?.stelle ?? '';
  $('#ausgabe').textContent = sprache.ausgabe;
  $('#kopieren').hidden = $('#teilen').hidden = !!vers?.fehlt;
  $('.zitat').hidden = !vers || sprache.extern || !!vers.fehlt;
  $('#vers').lang = !vers || vers.fehlt ? menu : sprache.extern ? 'en' : code;
  $('#vers').dir = sprache.extern ? 'ltr' : 'auto';
  $('#stelle').dir = 'auto';
  document.title = (vers ? vers.stelle + ' · ' : '') + datum + ' – ' + ui[0];
  const link = vers?.link;
  $('#kapitel').hidden = !link;
  if (link) {
    $('#kapitel').href = link;
    $('#kapitel').lastChild.textContent = vers.label;
  }
  rueckseite(vers);
  schriftAnpassen();
}

function adresse(datum) {
  const url = new URL(location.href);
  if (datum) url.searchParams.set('tag', datum);
  else url.searchParams.delete('tag');
  return url;
}

function wechseln(datum) {
  aktuell = heute();
  if (!datum || datum > aktuell) datum = aktuell;
  $('#auswahl').close();
  const url = adresse(datum === aktuell ? null : datum);
  url.searchParams.delete('seite');
  url.searchParams.delete('text');
  if (location.href !== url.href) {
    try { history.pushState(null, '', url); }
    catch { location.assign(url); return; }
  }
  zeigeTag();
}

function pruefeDatum() {
  if (heute() === aktuell) return;
  aktuell = heute();
  zeigeTag();
  if ($('#auswahl').open) zeigeMonat(monat);
}

$('#zurueck').onclick = () => wechseln(verschiebe(tag, -1));
$('#weiter').onclick = () => wechseln(verschiebe(tag, 1));
$('#heute').onclick = $('#zum-heute').onclick = () => wechseln();
window.addEventListener('popstate', zeigeTag);
window.addEventListener('pageshow', pruefeDatum);
document.addEventListener('visibilitychange', pruefeDatum);
setInterval(pruefeDatum, 15000);

function zeigeMonat(erster) {
  const letzterMonat = aktuell.slice(0,8) + '01';
  monat = erster > letzterMonat ? letzterMonat : erster;
  $('#spaeter').disabled = monat >= letzterMonat;
  $('#frueher').disabled = monat <= ersterTag;
  $('#monat').textContent = kurz.format(new Date(monat));
  $('#tage').replaceChildren();
  for (let d = monat; d.slice(0, 7) === monat.slice(0, 7); d = verschiebe(d, 1)) {
    const knopf = document.createElement('button');
    const vers = d <= aktuell ? tagesvers(d) : null;
    knopf.textContent = nummer.format(Number(d.slice(-2)));
    knopf.dataset.tag = d;
    knopf.disabled = !vers;
    knopf.setAttribute('aria-label', lang.format(new Date(d)) + (vers ? ', ' + vers.stelle : ''));
    if (d === monat) knopf.style.gridColumnStart = (new Date(d).getUTCDay() + 6) % 7 + 1;
    if (d === tag) knopf.className = 'gewaehlt';
    if (d === aktuell) knopf.setAttribute('aria-current', 'date');
    knopf.onclick = () => wechseln(d);
    if (vers?.daten) {
      knopf.classList.add('treffer');
      knopf.setAttribute('aria-label',knopf.getAttribute('aria-label')+', auch in Herrnhut');
    }
    $('#tage').append(knopf);
  }
}

$('#archiv').onclick = $('#datum').onclick = () => {
  zeigeMonat(tag.slice(0, 8) + '01');
  $('#auswahl').showModal();
};
$('#frueher').onclick = () => zeigeMonat(verschiebe(monat, -1).slice(0, 8) + '01');
$('#spaeter').onclick = () => zeigeMonat(verschiebe(monat, 31).slice(0, 8) + '01');
$('#info').onclick = () => $('#hintergrund').showModal();
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  };
}

function modus(nacht) {
  document.documentElement.dataset.modus = nacht ? 'nacht' : 'tag';
  $('#modus').setAttribute('aria-pressed', String(nacht));
}
try { modus(localStorage.getItem('modus') === 'nacht'); } catch { modus(false); }
$('#modus').onclick = () => {
  modus(document.documentElement.dataset.modus !== 'nacht');
  try { localStorage.setItem('modus', document.documentElement.dataset.modus); } catch { /* Nur für diese Ansicht */ }
};

function versText() {
  if (hinten) {
    const quelle = [$('#lehrstelle').textContent];
    if (!$('#uebertragung').hidden) quelle.unshift($('#uebertragung').textContent);
    if (!$('#originaltext').hidden || !$('#uebertragung').hidden) quelle.push('Eigene Übersetzung');
    if ($('#rueckseite').classList.contains('literatur') && $('#lehrstelle').href) quelle.push($('#lehrstelle').href);
    return [$('#lehrtext').textContent, ...quelle, '', $('#frage').textContent,
      '', $('#lied').textContent, $('#lied').href].join('\n');
  }
  const quelle = [$('#stelle').textContent, $('#ausgabe').textContent].filter(Boolean).join(' · ');
  const nachweis = sprache.extern ? $('#kapitel').href :
    [sprache.copyright,sprache.lizenzUrl,sprache.lizenzUrl && sprache.url].filter(Boolean).join(' · ');
  return [$('#vers').textContent,quelle,nachweis].filter(Boolean).join('\n');
}

async function kopieren(text, meldung) {
  try {
    await navigator.clipboard.writeText(text);
    $('#meldung').textContent = meldung;
    clearTimeout(timer);
    timer = setTimeout(() => { $('#meldung').textContent = ''; }, 2500);
  } catch {
    $('textarea').value = text;
    $('#kopierhilfe').showModal();
    $('textarea').select();
  }
}

$('#kopieren').onclick = () => kopieren(versText(), ui[7]);
$('#teilen').onclick = async () => {
  const data = { title: ui[0], text: versText() };
  if (location.protocol !== 'file:') {
    const url = adresse(tag);
    url.searchParams.set('lang',code);
    data.url = url.href;
  }
  if (navigator.share) {
    try { await navigator.share(data); return; }
    catch (error) { if (error.name === 'AbortError') return; }
  }
  kopieren(data.url ? data.text + '\n' + data.url : data.text, ui[7]);
};

uebersetzen();
if (mitLehrtext.has(code)) {
  const quelle = document.createElement('script');
  quelle.src = './lehrtexte/' + code + '.js';
  quelle.onload = () => { if (hinten) zeigeTag(); };
  document.head.append(quelle);
}
if (sprache.extern || code === 'de') {
  zeigeTag();
} else {
  $('#vers').textContent = '…';
  const datei = document.createElement('script');
  datei.src = './texte/' + code + '.js';
  datei.onload = datei.onerror = () => { zeigeTag(); blattGroesse(); };
  document.head.append(datei);
}

window.addEventListener('resize', blattGroesse);
document.fonts.ready.then(blattGroesse);

function oeffneSprachwahl() {
  if (location.hash === '#sprachen' && !$('#sprachwahl').open) $('#sprache').click();
}
window.addEventListener('hashchange', oeffneSprachwahl);
oeffneSprachwahl();
