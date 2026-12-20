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
  de:['Blatt wenden','Zur Tageslosung'], en:['Reading & hymn','Daily text'],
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
  const id = andacht.tage[tag];
  const params = new URL(location.href).searchParams;
  hinten = !!(vers && id && params.get('seite') === '2');
  $('#wenden').hidden = !vers || !id;
  $('#vorderseite').hidden = hinten;
  $('#rueckseite').hidden = !hinten;
  $('main').classList.toggle('umgedreht', hinten);
  const label = (wendenTexte[code] || wendenTexte.en)[Number(hinten)];
  $('#wenden span').textContent = label + (!hinten && !mitLehrtext.has(code) && code !== 'de' ? ' · DE' : '');
  if (!hinten) return;

  const literatur = (params.get('text') || (code === 'de' ? 'literatur' : 'andacht')) === 'literatur';
  $('#literatur').setAttribute('aria-pressed', String(literatur));
  $('#bibel').setAttribute('aria-pressed', String(!literatur));
  $('#literatur').textContent = code === 'de' ? 'Zum Nachdenken' : 'Literatur · DE';
  $('#rueckseite').classList.toggle('literatur',literatur);
  const inhalt = literatur ? stimmen : andacht;
  const m = inhalt.motive[id];
  const lied = inhalt.lieder[m.lied];
  let {text,quelle,url} = m;
  let spracheText = 'de';
  let titel = m.titel;
  if (!literatur) {
    const lesung = lehrtexte[code]?.[m.ref];
    const [stelle,wortlaut] = lesung || [m.stelle,m.text];
    text = wortlaut;
    titel = stelle;
    if (lesung) spracheText = code;
    quelle = stelle + ' · ' + (lesung ? sprache.ausgabe : 'Luther 1912');
    const [buch,kap] = m.ref.split('.');
    const ausgabe = lesung ? sprache.ebible : 'deu1912';
    if (ausgabe) url = 'https://ebible.org/' + ausgabe + '/' + buch + kap.padStart(2,'0') + '.htm';
  }
  $('#motiv').textContent = m.titel;
  $('#lehrtext').lang = $('#lehrstelle').lang = spracheText;
  $('#lehrtext').textContent = text;
  $('#lehrtext').classList.toggle('lang',text.length > 155 || (literatur && (text.length > 100 || text.includes('\n'))));
  $('#lehrstelle bdi').textContent = quelle;
  $('#lehrstelle svg').toggleAttribute('hidden', !url);
  if (url) $('#lehrstelle').href = url;
  else $('#lehrstelle').removeAttribute('href');
  $('#originaltext').hidden = !m.original;
  $('#originaltext').open = false;
  $('#originaltext summary').textContent = 'Eigene Übersetzung · Originaltext';
  $('#originaltext p').textContent = m.original || '';
  $('#originaltext p').lang = m.sprache || 'de';
  $('#gebetstitel').textContent = literatur ? 'Eine Frage' : code === 'de' ? 'Gebet' : 'Gebet · Deutsch';
  $('#gebet').textContent = literatur ? m.frage : m.gebet;
  $('#lied span').textContent = lied.titel;
  $('#lied').href = lied.wiki ? 'https://de.wikisource.org/wiki/' + lied.pfad
    : 'https://www.lieder-archiv.de/' + lied.pfad + '-notenblatt_' + m.lied + '.html';
  $('#kopieren').hidden = $('#teilen').hidden = false;
  document.title = titel + ' · ' + document.title;
}

function textWaehlen(art) {
  const url = new URL(location.href);
  url.searchParams.set('text',art);
  try { history.replaceState(null, '', url); }
  catch { location.assign(url); return; }
  zeigeTag();
}
$('#literatur').onclick = () => textWaehlen('literatur');
$('#bibel').onclick = () => textWaehlen('andacht');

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

function schriftAnpassen() {
  const feld = hinten ? $('#rueckseite') : $('.versraum');
  const text = hinten ? $('#lehrtext') : $('#vers');
  text.style.removeProperty('font-size');
  feld.scrollTop = 0;
  if (feld.scrollHeight <= feld.clientHeight) return;
  let min = innerWidth <= 530 ? 16 : 19;
  let max = Math.floor(parseFloat(getComputedStyle(text).fontSize));
  while (min < max) {
    const mitte = Math.ceil((min+max)/2);
    text.style.fontSize = mitte+'px';
    if (feld.scrollHeight > feld.clientHeight) max = mitte-1;
    else min = mitte;
  }
  text.style.fontSize = min+'px';
}

let wendeAnimation;
function umdrehen() {
  const url = new URL(location.href);
  if (hinten) url.searchParams.delete('seite');
  else url.searchParams.set('seite', '2');
  try { history.pushState(null, '', url); }
  catch { location.assign(url); return; }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return zeigeTag();
  const root = document.documentElement;
  root.style.setProperty('--versatz', $('.zettel').offsetHeight * .18 + 'px');
  root.dataset.wende = hinten ? 'zurueck' : 'vor';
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
$('#wenden').onclick = umdrehen;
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
  $('#vers').textContent = vers?.text ?? ui[16];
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
    if (!$('#originaltext').hidden) quelle.push('Eigene Übersetzung');
    if ($('#rueckseite').classList.contains('literatur') && $('#lehrstelle').href) quelle.push($('#lehrstelle').href);
    return [$('#lehrtext').textContent, ...quelle, '', $('#gebet').textContent,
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
