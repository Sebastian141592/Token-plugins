// toolshed.js – panel 4 «Toolshed» (ui/briefer/10-cut.md §2.4 og §4, v2: 11-cut-rull.md §3; modul C, UI 22).
// Ingen eksport. Lytter på panel:inn / panel:fremdrift / panel:ut fra skallet på <section id="toolshed">.
// Én tidslinje (T = 3 400 ms) med Web Animations: bare transform og opacity, ingen setInterval.
// v2: tidslinjen står på pause og scrubbes av panel:fremdrift (figuren spilles i p 0,10–0,90, begge veier).
// Replay spiller den av seg selv én gang; neste panel:fremdrift tar over igjen.

const rot = document.getElementById('toolshed');
const stage = rot && rot.querySelector('.ts-stage');

if (stage) {
  const T = 3400;                       // hele sekvensen, ms
  const P0 = 0.10, P1 = 0.90;           // figuren spilles mellom disse verdiene av p
  const DOR = { x: 77, y: 54.5 };       // dørens midtpunkt i cqw (samme tall som .ts-skur/.ts-dor i toolshed.css)
  const TILBAKE = '3';                  // flisen som hentes tilbake med ToolSearch
  const FORSKYV = 110;                  // ms mellom hver sjelden flis på vei til skuret
  const STEG = 0.08;                    // strekken krymper så mye per flis som går inn i skuret

  const stil = getComputedStyle(document.documentElement);
  const tok = (navn, reserve) => stil.getPropertyValue(navn).trim() || reserve;
  const UT = tok('--ease-out', 'cubic-bezier(0.23, 1, 0.32, 1)');
  const INNUT = tok('--ease-in-out', 'cubic-bezier(0.77, 0, 0.175, 1)');
  // Buen: inn i skuret leder X og Y henger etter; ut av skuret er det omvendt.
  const BUE_Y_INN = 'cubic-bezier(0.9, 0, 0.45, 1)';
  const BUE_X_UT = 'cubic-bezier(0.5, 0, 0.25, 1)';

  const fliser = [...stage.querySelectorAll('.ts-flis')];
  const sjeldne = fliser.filter((f) => f.classList.contains('ts-flis--sjelden'));
  const spokelse = (i) => stage.querySelector(`.ts-spokelse[data-i="${i}"]`);
  const merke = stage.querySelector('.ts-merke');
  const fyll = stage.querySelector('.ts-maaler__fyll');
  const pille = stage.querySelector('.ts-pille');
  const ring = stage.querySelector('.ts-flis__ring');
  const dor = stage.querySelector('.ts-dor');
  const igjen = rot.querySelector('.cut-igjen');

  let kjorer = [];
  let modus = 'start';                  // 'start' | 'tid' (tidslinjen finnes) | 'slutt' (redusert, uten animasjoner)
  let sistRedusert = false;
  let fikkFremdrift = false;
  let innTimer = 0;

  // Ett spor per element og egenskap: [[ms, verdi, easing for segmentet etter], …] over hele T.
  function spor(el, egenskap, punkter) {
    if (!el) return;
    const rammer = punkter.map(([ms, verdi, easing]) => ({ offset: ms / T, [egenskap]: verdi, easing: easing || 'linear' }));
    if (rammer[0].offset > 0) rammer.unshift({ offset: 0, [egenskap]: rammer[0][egenskap] });
    const siste = rammer[rammer.length - 1];
    if (siste.offset < 1) rammer.push({ offset: 1, [egenskap]: siste[egenskap] });
    kjorer.push(el.animate(rammer, { duration: T, fill: 'both' }));
  }

  const tall = (el, navn) => parseFloat(el.style.getPropertyValue(navn)) || 0;

  function stopp() {
    for (const a of kjorer) a.cancel();
    kjorer = [];
  }

  function nullstill() {               // panel:ut → starttilstanden, innen én frame
    clearTimeout(innTimer);
    stopp();
    stage.classList.add('ts-start');
    modus = 'start';
  }

  function visSlutt(tone) {            // redusert: sluttbildet uten bevegelse (150 ms opasitet første gang)
    if (modus === 'slutt' && !tone) return;
    stopp();
    stage.classList.remove('ts-start');
    modus = 'slutt';
    kjorer.push(stage.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'linear' }));
  }

  // Lager alle sporene (36 + detaljer). De starter å spille; bygg() pauser dem med en gang ved scrubbing.
  function bygg() {
    stopp();
    stage.classList.remove('ts-start');
    modus = 'tid';
    const px = (n) => `translateX(${n}cqw)`;

    // 1) 0–600 ms: flisene kommer inn (scale .9→1 + opacity), 40 ms forskyvning.
    //    De fem sjeldne dempes til .55, og «seldom used» tones inn.
    // 2) fra 600 ms: de sjeldne glir én og én i en bue inn i skuret (FORSKYV ms mellom hver),
    //    «name only» står igjen idet flisen forlater plassen, og strekken krymper ett steg per flis.
    let bredde = 1;
    const fyllSpor = [[0, 'scaleX(1)']];
    fliser.forEach((flis, i) => {
      const indre = flis.querySelector('.ts-flis__indre');
      const e0 = i * 40;
      const e1 = e0 + 340;
      const j = sjeldne.indexOf(flis);
      if (j < 0) {
        spor(indre, 'opacity', [[e0, 0, UT], [e1, 1]]);
        spor(indre, 'transform', [[e0, 'translateY(0) scale(.9)', UT], [e1, 'translateY(0) scale(1)']]);
        return;
      }
      const x = tall(flis, '--x') + 4.5;
      const y = tall(flis, '--y') + 4.5;
      const dx = +(DOR.x - x).toFixed(2);
      const dy = +(DOR.y - y).toFixed(2);
      const d0 = Math.max(e1, 400);
      const d1 = d0 + 160;
      const m0 = 600 + j * FORSKYV;
      const m1 = m0 + 700;
      const kommerTilbake = flis.dataset.i === TILBAKE;

      const xSpor = [[0, px(0)], [m0, px(0), INNUT], [m1, px(dx)]];
      const tSpor = [[e0, 'translateY(0) scale(.9)', UT], [e1, 'translateY(0) scale(1)'],
        [m0, 'translateY(0) scale(1)', BUE_Y_INN], [m1, `translateY(${dy}cqw) scale(.4)`]];
      const oSpor = [[e0, 0, UT], [e1, 1], [d0, 1, UT], [d1, 0.55], [m0 + 460, 0.55], [m1, 0]];

      if (kommerTilbake) {
        // 4) 2600–3100 ms: tilbake på plass i motsatt bue, --ease-out 500 ms.
        xSpor.push([2600, px(dx), BUE_X_UT], [3100, px(0)]);
        tSpor.push([2600, `translateY(${dy}cqw) scale(.4)`, UT], [3100, 'translateY(0) scale(1)']);
        oSpor.push([2600, 0, UT], [2800, 1]);
      }
      spor(flis, 'transform', xSpor);
      spor(indre, 'transform', tSpor);
      spor(indre, 'opacity', oSpor);

      // spøkelsesbrikken står igjen idet flisen forlater plassen
      const s = spokelse(flis.dataset.i);
      const o = [[m0 + 180, 0, UT], [m0 + 480, 1]];
      if (kommerTilbake) o.push([3000, 1, UT], [3250, 0]);
      spor(s, 'opacity', o);
      spor(s, 'transform', [[m0 + 180, 'scale(.92)', UT], [m0 + 480, 'scale(1)']]);

      // strekken krymper ett steg når flisen er i skuret
      fyllSpor.push([m1, `scaleX(${bredde.toFixed(2)})`, UT]);
      bredde -= STEG;
      fyllSpor.push([m1 + 100, `scaleX(${bredde.toFixed(2)})`]);   // 100 ms < FORSKYV, så rekkefølgen holder
    });
    spor(merke, 'opacity', [[400, 0, UT], [600, 1], [1500, 1, UT], [1700, 0]]);

    // døren åpner seg (hengsel til venstre) mens flisene går inn, og igjen når én kommer ut
    const sisteInn = 600 + (sjeldne.length - 1) * FORSKYV + 700;
    spor(dor, 'transform', [[560, 'scaleX(1)', UT], [760, 'scaleX(0.22)'], [sisteInn, 'scaleX(0.22)', INNUT], [sisteInn + 260, 'scaleX(1)'],
      [2480, 'scaleX(1)', UT], [2620, 'scaleX(0.22)'], [3100, 'scaleX(0.22)', INNUT], [3320, 'scaleX(1)']]);

    // 4) strekken vokser litt igjen når én flis lastes (uten tall)
    fyllSpor.push([2600, `scaleX(${bredde.toFixed(2)})`, UT], [3100, `scaleX(${(bredde + STEG).toFixed(2)})`]);
    spor(fyll, 'transform', fyllSpor);

    // 4) 2300–3400 ms: «ToolSearch» dukker opp; flisen kommer tilbake og låses med en ring.
    spor(pille, 'opacity', [[2300, 0, UT], [2550, 1]]);
    spor(pille, 'transform', [[2300, 'translateX(-1.5cqw)', UT], [2550, 'translateX(0)']]);
    spor(ring, 'opacity', [[3000, 0, UT], [3400, 1]]);
    spor(ring, 'transform', [[3000, 'scale(1.25)', UT], [3400, 'scale(1)']]);
  }

  const mapp = (p) => Math.min(1, Math.max(0, (p - P0) / (P1 - P0)));

  function settP(p) {                  // scrubbing: tidslinjen står på pause ved mapp(p) × T
    if (modus !== 'tid' || !kjorer.length) bygg();
    const t = mapp(p) * T;
    for (const a of kjorer) { a.pause(); a.currentTime = t; }
  }

  function spillFraStart() {           // Replay og v1-skall: spill tidslinjen av seg selv én gang
    if (modus !== 'tid' || !kjorer.length) bygg();
    for (const a of kjorer) { a.currentTime = 0; a.play(); }
  }

  rot.addEventListener('panel:inn', (e) => {
    sistRedusert = !!(e.detail && e.detail.redusert);
    clearTimeout(innTimer);
    if (sistRedusert) { visSlutt(); return; }
    fikkFremdrift = false;
    // Hopp med hash (eller et skall uten panel:fremdrift): bruk --p fra seksjonen etter 300 ms,
    // og spill av seg selv hvis --p mangler (skallet fra v1).
    innTimer = setTimeout(() => {
      if (fikkFremdrift) return;
      const p = parseFloat(rot.style.getPropertyValue('--p'));
      if (Number.isFinite(p)) settP(p); else spillFraStart();
    }, 300);
  });

  rot.addEventListener('panel:fremdrift', (e) => {
    const d = e.detail || {};
    fikkFremdrift = true;
    sistRedusert = !!d.redusert;
    if (sistRedusert) { visSlutt(); return; }
    settP(Number(d.p) || 0);
  });

  rot.addEventListener('panel:ut', nullstill);

  if (igjen) {
    igjen.addEventListener('click', () => {
      if (sistRedusert || 'redusert' in document.documentElement.dataset) visSlutt(true);
      else spillFraStart();
    });
  }
}
