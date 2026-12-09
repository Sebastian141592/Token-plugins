// Snip-panelet (brief 10-cut.md §2.3 og tillegget 11-cut-rull.md §3). Eier: UI 21. Ingen eksport.
// v2: én pauset Web Animations-tidslinje (T ms). Hvert element har ÉN animasjon over hele T med nøkkelrammer
// på faste tidspunkter, så verdiene aldri slåss. panel:fremdrift setter currentTime = mapp(p) · T (p 0,10–0,90),
// begge veier. Replay spiller av seg selv; neste panel:fremdrift tar over. Ingen layout-lesing; bare transform og opacity.
const rot = document.getElementById('snip');
const scene = rot && rot.querySelector('.sn-scene');

if (scene && typeof scene.animate === 'function') {
  const T = 4300;
  const EO = 'cubic-bezier(0.23, 1, 0.32, 1)';      // --ease-out
  const EIO = 'cubic-bezier(0.77, 0, 0.175, 1)';    // --ease-in-out
  const anim = [];
  const q = (s) => scene.querySelector(s);
  const qa = (s) => Array.from(scene.querySelectorAll(s));

  // punkter: [ms, verdier, easing fram til neste punkt]
  const spor = (el, punkter) => {
    if (!el) return;
    const rammer = punkter.map(([t, v, e]) => ({ ...v, offset: t / T, easing: e || 'linear' }));
    const forst = punkter[0];
    const sist = punkter[punkter.length - 1];
    if (forst[0] > 0) rammer.unshift({ ...forst[1], offset: 0 });
    if (sist[0] < T) rammer.push({ ...sist[1], offset: 1 });
    const a = el.animate(rammer, { duration: T, fill: 'both' });
    a.pause();
    anim.push(a);
  };

  // 1. 80–1035 ms: terminallinjene ruller inn, start → midte → slutt
  const linjer = [...qa('.sn-blokk--start .sn-linje'), ...qa('.sn-midt .sn-linje'), ...qa('.sn-blokk--slutt .sn-linje')];
  linjer.forEach((linje, n) => {
    const t = 80 + n * 55;
    spor(linje, [[t, { opacity: 0, transform: 'translateY(6px)' }, EO], [t + 240, { opacity: 1, transform: 'none' }]]);
  });

  // 2. 1100–1770 ms: midten markeres, kuttlinjene tegnes, etikettene kommer
  spor(q('.sn-markering'), [[1100, { opacity: 0 }], [1350, { opacity: 1 }]]);
  spor(q('.sn-kutt-ytre--1 .sn-kutt'), [[1350, { transform: 'scaleY(0)' }, EO], [1650, { transform: 'scaleY(1)' }]]);
  spor(q('.sn-kutt-ytre--2 .sn-kutt'), [[1420, { transform: 'scaleY(0)' }, EO], [1720, { transform: 'scaleY(1)' }]]);
  spor(q('.sn-etikett--start'), [[1450, { opacity: 0 }], [1700, { opacity: 1 }]]);
  spor(q('.sn-etikett--slutt'), [[1520, { opacity: 0 }], [1770, { opacity: 1 }]]);

  // 3. 1600–2750 ms: skuffen kommer, midten klippes og synker ned i den, filikonet og «up to 7 days»,
  //    start og slutt glir sammen, skjøtlinjen
  spor(q('.sn-skuff'), [[1600, { opacity: 0, transform: 'translateY(10px)' }, EO], [1850, { opacity: 1, transform: 'none' }]]);
  spor(q('.sn-midt'), [[1850, { opacity: 1, transform: 'none' }, EIO], [2450, { opacity: .35, transform: 'translate(-3.5cqw, 44.5cqh) scale(.6)' }]]);
  spor(q('.sn-fil'), [[2350, { opacity: 0, transform: 'scale(.7)' }, EO], [2600, { opacity: 1, transform: 'none' }]]);
  spor(q('.sn-skuff-etikett'), [[2400, { opacity: 0 }], [2650, { opacity: 1 }]]);
  spor(q('.sn-gruppe--start'), [[2100, { transform: 'translateX(0%)' }, EIO], [2600, { transform: 'translateX(14%)' }]]);
  spor(q('.sn-gruppe--slutt'), [[2100, { transform: 'translateX(0%)' }, EIO], [2600, { transform: 'translateX(-19%)' }]]);
  spor(q('.sn-skjot'), [
    [2550, { opacity: 0, transform: 'scale(.94)' }, EO],
    [2750, { opacity: 1, transform: 'none' }],
    [4150, { opacity: 1, transform: 'none' }],
    [4220, { opacity: 1, transform: 'scale(1.06)' }],
    [4300, { opacity: 1, transform: 'none' }],
  ]);

  // 4. 2750–3400 ms: feillinjen løftes fra skuffen og siteres
  const fraSkuffen = 'translate(-3.3cqw, 22cqh) scale(.6)';
  spor(q('.sn-sitat'), [[2750, { opacity: 0, transform: fraSkuffen }], [2870, { opacity: 1, transform: fraSkuffen }, EO], [3450, { opacity: 1, transform: 'none' }]]);
  spor(q('.sn-sitat-etikett'), [[3150, { opacity: 0 }], [3400, { opacity: 1 }]]);

  // 5. 3400–4300 ms: hent-pilen tegnes, og en bit hentes fra skuffen opp til skjøten
  spor(q('.sn-hent__pil'), [[3400, { opacity: 0, transform: 'scaleY(0)' }, EO], [3650, { opacity: 1, transform: 'none' }]]);
  spor(q('.sn-hent__chip'), [[3450, { opacity: 0, transform: 'translateY(4px)' }, EO], [3650, { opacity: 1, transform: 'none' }]]);
  spor(q('.sn-bit'), [
    [3650, { opacity: 0, transform: 'translate(0, 28cqh)' }],
    [3720, { opacity: 1, transform: 'translate(0, 28cqh)' }, EIO],
    [4150, { opacity: 1, transform: 'none' }],
    [4300, { opacity: 0, transform: 'none' }],
  ]);

  // ---- Styring ----
  const mapp = (p) => Math.min(1, Math.max(0, (p - 0.1) / 0.8));
  const sett = (t) => { for (const a of anim) { a.pause(); a.currentTime = t; } };
  const fraP = (p) => sett(mapp(p) * T);
  const spill = () => { for (const a of anim) { a.currentTime = 0; a.play(); } };
  const redusert = () => 'redusert' in document.documentElement.dataset;
  let vakt = 0;
  let fikkFremdrift = false;

  sett(0);

  rot.addEventListener('panel:fremdrift', (e) => {
    const d = e.detail || {};
    fikkFremdrift = true;
    fraP(d.redusert ? 1 : Number(d.p) || 0);
  });

  rot.addEventListener('panel:inn', (e) => {
    const d = e.detail || {};
    clearTimeout(vakt);
    vakt = 0;
    if (d.redusert) { fraP(1); return; }
    fikkFremdrift = false;
    // Hopp med hash (eller skallet fra v1): uten panel:fremdrift innen 300 ms brukes --p; mangler den, spill av seg selv.
    vakt = setTimeout(() => {
      vakt = 0;
      if (fikkFremdrift) return;
      const p = parseFloat(rot.style.getPropertyValue('--p'));
      if (Number.isFinite(p)) fraP(p); else spill();
    }, 300);
  });

  rot.addEventListener('panel:ut', () => {
    clearTimeout(vakt);
    vakt = 0;
    for (const a of anim) if (a.playState === 'running') a.pause();
  });

  const igjen = rot.querySelector('.cut-igjen');
  if (igjen) igjen.addEventListener('click', () => { clearTimeout(vakt); vakt = 0; if (redusert()) fraP(1); else spill(); });
}
