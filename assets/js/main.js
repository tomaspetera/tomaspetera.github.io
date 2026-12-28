/* ═══════════════════════════════════════════════════
   Tomáš Petera — portfolio
   Sdílený skript pro index.html i prace.html.
   Každá sekce je volitelná — chybí-li, blok se přeskočí.
   Vanilla JS, 0 závislostí.
   ═══════════════════════════════════════════════════ */
(() => {
'use strict';

const $  = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp  = (a, b, t) => a + (b - a) * t;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasHover = matchMedia('(hover: hover)').matches;

document.documentElement.classList.add('js');

let vw = innerWidth, vh = innerHeight;
let heroP = 0;
let mouseNX = 0, mouseNY = 0, mNX = 0, mNY = 0;

/* ═══════════ 1. OBRÁZKY ═══════════ */
/* Desky prstence, které při načtení nejsou vidět, se stahují až po načtení stránky
   (nebo hned při prvním posunu, protože ten prstenec roztáčí). Na pomalém mobilu
   tak nezabírají linku stylům, písmům a první desce. */
{
  const odlozene = $$('.ring__face img[data-src]');
  if (odlozene.length) {
    let hotovo = false;
    const nacti = () => {
      if (hotovo) return;
      hotovo = true;
      odlozene.forEach(im => { im.src = im.dataset.src; im.removeAttribute('data-src'); });
    };
    if (document.readyState === 'complete') nacti();
    else addEventListener('load', () => setTimeout(nacti, 150), { once: true });
    addEventListener('scroll', nacti, { passive: true, once: true });
  }
}

/* Start images near the viewport immediately, without waiting for window.load.
   Keep native lazy loading as a no-JS fallback; never download the whole gallery
   in a background queue or hide the embedded preview while the image loads. */
if ('IntersectionObserver' in window) {
  const nearImages = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      target.loading = 'eager';
      nearImages.unobserve(target);
    });
  }, { rootMargin: '1000px 0px' });
  $$('.item img[loading="lazy"]').forEach(im => nearImages.observe(im));

  // Slides share a sticky stage. Load all six when the section approaches,
  // even when later slides are hidden by the animation.
  const section = $('#showcase');
  if (section) {
    const nearShowcase = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      $$('.shot__media img', section).forEach(im => { im.loading = 'eager'; });
      nearShowcase.disconnect();
    }, { rootMargin: '1400px 0px' });
    nearShowcase.observe(section);
  }
}

/* ═══════════ 2. MYŠ: jemné natočení prstence na úvodu ═══════════ */
if (hasHover && !REDUCED && $('#ring')) {
  addEventListener('mousemove', e => {
    mouseNX = (e.clientX / vw) * 2 - 1;
    mouseNY = (e.clientY / vh) * 2 - 1;
  }, { passive: true });
}

/* ═══════════ 3. NAVIGACE ═══════════ */
const nav = $('#nav'), burger = $('#burger'), menu = $('#menu');
if (burger && menu) {
  const setMenu = on => {
    menu.classList.toggle('on', on);
    burger.classList.toggle('on', on);
    document.body.classList.toggle('is-locked', on);
    burger.setAttribute('aria-expanded', on ? 'true' : 'false');     // čtečka obrazovky ohlásí, jestli je menu otevřené
    ['main', 'footer', '#toTop'].forEach(s => { const n = $(s); if (n) n.inert = on; });   // klávesnice ani čtečka nevyjdou z otevřeného menu
  };
  burger.setAttribute('aria-controls', 'menu');
  burger.setAttribute('aria-expanded', 'false');
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('on')));
  $$('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('on')) { setMenu(false); burger.focus(); }
  });
}

/* Odkazy, které se otevírají v novém okně, to oznámí i čtečce obrazovky. */
$$('a[target="_blank"]').forEach(a => {
  if (a.querySelector('.vh')) return;
  const s = document.createElement('span');
  s.className = 'vh';
  s.textContent = (document.documentElement.lang === "en" ? " (opens in a new window)" : " (otevře se v novém okně)");
  a.appendChild(s);
});

/* ═══════════ 4. PÁS LOG ═══════════ */
$$('.marquee__track').forEach(track => track.append(...[...track.children].map(c => {
  const k = c.cloneNode(true);
  k.setAttribute('aria-hidden', 'true');          // kopie je jen kvůli nekonečné smyčce, čtečka ji číst nemá
  return k;
})));

/* ═══════════ 5. CENY — odhalit najetím / klepnutím ═══════════ */
$$('[data-price]').forEach(plan => {
  const price = $('.plan__price', plan);
  const hint = $('.plan__price-hint', plan);
  if (!price) return;
  if (!hasHover && hint) hint.childNodes[hint.childNodes.length - 1].textContent = 'Klepni pro cenu';

  // ovládání z klávesnice: cena je „tlačítko", na které se dá dojít tabulátorem
  price.tabIndex = 0;
  price.setAttribute('role', 'button');
  price.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); price.click(); }
  });

  let timer = 0;
  price.addEventListener('click', () => {
    plan.classList.add('is-shown');
    clearTimeout(timer);
    timer = setTimeout(() => plan.classList.remove('is-shown'), 4000);
  });
});

/* ═══════════ 6. FILTR + LIGHTBOX (jen prace.html) ═══════════ */
const items = $$('.item');
$$('.filter').forEach(b => b.setAttribute('aria-pressed', b.classList.contains('is-on') ? 'true' : 'false'));
$$('.filter').forEach(btn => btn.addEventListener('click', () => {
  $$('.filter').forEach(b => { b.classList.remove('is-on'); b.setAttribute('aria-pressed', 'false'); });
  btn.classList.add('is-on');
  btn.setAttribute('aria-pressed', 'true');
  const f = btn.dataset.filter;
  items.forEach(it => it.classList.toggle('is-hidden', f !== 'all' && !it.dataset.cat.split(' ').includes(f)));
}));
// odkaz „Ukázky →“ ze služeb: prace.html?filtr=packaging předvolí filtr
const presetFilter = new URLSearchParams(location.search).get('filtr');
const presetBtn = $$('.filter').find(b => b.dataset.filter === presetFilter);
if (presetBtn) presetBtn.click();

const lb = $('#lb');
if (lb && items.length) {
  const LB_SIZES = '(max-width: 760px) 94vw, min(94vw, 117.33vh, 1200px)';
  const lbSrcset = src => src.replace(/\.webp$/, '-800.webp') + ' 800w, ' + src.replace(/\.webp$/, '-1200.webp') + ' 1200w, ' + src + ' 1600w';
  let lbImg = $('#lbImg');
  const lbTitle = $('#lbTitle'), lbMeta = $('#lbMeta'),
        lbDesc = $('#lbDesc'), lbCount = $('#lbCount'),
        lbLink = $('#lbLink'), lbLinkTxt = $('#lbLinkTxt');
  let lbIndex = 0, imageRequest = 0;
  const visibleItems = () => items.filter(i => !i.classList.contains('is-hidden'));

  const paint = el => {
    const request = ++imageRequest;
    const small = el.querySelector('img');
    // A fresh node keeps an old decoded frame or request out of the next slide.
    const next = new Image();
    next.id = 'lbImg';
    next.alt = el.dataset.title;
    next.width = 1600;
    next.height = 900;
    next.decoding = 'async';
    next.fetchPriority = 'high';
    next.style.backgroundImage = small ? small.style.backgroundImage : '';
    next.onerror = () => {
      if (request !== imageRequest) return;
      next.onerror = null;
      next.removeAttribute('srcset');
      next.removeAttribute('sizes');
      next.src = el.dataset.img;
    };
    next.sizes = LB_SIZES;
    next.srcset = lbSrcset(el.dataset.img);
    next.src = el.dataset.img.replace(/\.webp$/, '-800.webp');
    lbImg.onerror = null;
    lbImg.replaceWith(next);
    lbImg = next;
    lbTitle.textContent = el.dataset.title;
    lbMeta.textContent = el.dataset.meta;
    const descEl = el.querySelector('.item__desc p');
    lbDesc.textContent = descEl ? descEl.textContent : el.dataset.desc;
    // odkaz na živý web nebo Instagram jen u projektů, které ho mají (data-url v prace.html)
    if (lbLink) {
      const url = el.dataset.url;
      lbLink.hidden = !url;
      if (url) {
        lbLink.href = url;
        lbLink.dataset.ext = el.dataset.urlType || 'web';
        lbLinkTxt.textContent = el.dataset.urlLabel || (document.documentElement.lang === "en" ? "Visit website" : "Živý web");
      } else {
        lbLink.removeAttribute('href');
      }
    }
    const secondary = $('#lbSecondary');
    if (secondary) {
      secondary.hidden = !el.dataset.urlSecondary;
      if (el.dataset.urlSecondary) {
        secondary.href = el.dataset.urlSecondary;
        secondary.textContent = el.dataset.urlSecondaryLabel + ' ↗';
      } else {
        secondary.removeAttribute('href');
        secondary.textContent = '';
      }
    }
    const list = visibleItems(), i = list.indexOf(el);
    if (lbCount) lbCount.textContent = `${i + 1} / ${list.length}`;

  };
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-labelledby', 'lbTitle');
  let lbOpener = null;                       // odkud se detail otevřel — tam se po zavření vrátí fokus
  const open = el => {
    lbOpener = el;
    lbIndex = visibleItems().indexOf(el);
    paint(el);
    lb.classList.add('on');
    lb.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    setTimeout(() => { const z = $('#lbClose'); if (z && lb.classList.contains('on')) z.focus(); }, 60);
  };
  const step = dir => {
    const list = visibleItems();
    if (!list.length) return;
    lbIndex = (lbIndex + dir + list.length) % list.length;
    paint(list[lbIndex]);
  };
  const close = () => {
    imageRequest++;
    lb.classList.remove('on');
    lb.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    if (lbOpener && document.contains(lbOpener)) lbOpener.focus({ preventScroll: true });
    lbOpener = null;
  };
  // tabulátor zůstává uvnitř otevřeného detailu
  lb.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || !lb.classList.contains('on')) return;
    const f = $$('button, a[href]', lb).filter(x => !x.hidden && x.offsetParent !== null);
    if (!f.length) return;
    const prvni = f[0], posledni = f[f.length - 1];
    if (e.shiftKey && document.activeElement === prvni) { e.preventDefault(); posledni.focus(); }
    else if (!e.shiftKey && document.activeElement === posledni) { e.preventDefault(); prvni.focus(); }
    else if (!lb.contains(document.activeElement)) { e.preventDefault(); prvni.focus(); }
  });

  items.forEach(el => {
    if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', (document.documentElement.lang === "en" ? "Open project " : "Otevřít projekt ") + el.dataset.title);
    el.addEventListener('click', () => open(el));
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(el); } });
  });
  $('#lbClose').addEventListener('click', close);
  $('#lbPrev').addEventListener('click', () => step(-1));
  $('#lbNext').addEventListener('click', () => step(1));
  lb.addEventListener('click', e => { if (e.target === lb) close(); });

  // Na dotykových zařízeních se listuje přejetím prstem doleva nebo doprava.
  // Svislý pohyb a dva prsty (zvětšení) necháváme být.
  const lbBox = $('.lb__box');
  let tx = 0, ty = 0, tahne = false;
  const pustit = () => { tahne = false; if (lbBox) { lbBox.style.transition = ''; lbBox.style.transform = ''; } };
  lb.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) { pustit(); return; }
    tx = e.touches[0].clientX; ty = e.touches[0].clientY; tahne = true;
    if (lbBox) lbBox.style.transition = 'none';
  }, { passive: true });
  lb.addEventListener('touchmove', e => {
    if (!tahne || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - tx, dy = e.touches[0].clientY - ty;
    if (lbBox && Math.abs(dx) > Math.abs(dy)) lbBox.style.transform = `translateX(${(dx * .35).toFixed(1)}px)`;
  }, { passive: true });
  lb.addEventListener('touchend', e => {
    if (!tahne) return;
    const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty;
    pustit();
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
  }, { passive: true });
  lb.addEventListener('touchcancel', pustit, { passive: true });
  addEventListener('keydown', e => {
    if (!lb.classList.contains('on')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
}

/* Email format checks and opt-in typo correction. No address is sent to a lookup service.
   Syntax checks cannot prove that a mailbox exists or belongs to the visitor. */
const contactEmail = document.querySelector('form.form input[name="email"]');
if (contactEmail) {
  const en = document.documentElement.lang === 'en';
  const hint = document.getElementById('emailHelp');
  const corrections = {
    'gmial.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmai.com': 'gmail.com',
    'gmail.con': 'gmail.com', 'gmail.cmo': 'gmail.com', 'gnail.com': 'gmail.com',
    'seznam.czz': 'seznam.cz', 'seznma.cz': 'seznam.cz', 'seznam.zc': 'seznam.cz',
    'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com',
    'hotmial.com': 'hotmail.com', 'hotmai.com': 'hotmail.com',
    'yahoo.con': 'yahoo.com', 'icloud.con': 'icloud.com'
  };
  function validateEmail() {
    contactEmail.setCustomValidity('');
    const value = contactEmail.value;
    if (!value) return; // The existing required attribute handles empty input.
    const parts = value.split('@');
    const local = parts[0];
    const domain = parts[1] || '';
    const labels = domain.split('.');
    const invalid = parts.length !== 2 || local.length > 64 || value.length > 254 ||
      local.startsWith('.') || local.endsWith('.') || local.includes('..') ||
      labels.length < 2 || labels.some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label)) ||
      !/[a-z]/i.test(labels[labels.length - 1]);
    if (invalid || contactEmail.validity.typeMismatch) contactEmail.setCustomValidity(en
      ? 'Enter a complete email address, for example name@company.com.'
      : 'Zadej úplnou e-mailovou adresu, například jmeno@firma.cz.');
  }
  function hideSuggestion() {
    if (hint) hint.textContent = '';   // oblast zůstává v dokumentu, aby čtečka nápovědu ohlásila
  }
  contactEmail.addEventListener('input', () => { hideSuggestion(); validateEmail(); });
  contactEmail.addEventListener('blur', () => {
    contactEmail.value = contactEmail.value.trim();
    validateEmail();
    hideSuggestion();
    if (!hint || !contactEmail.validity.valid) return;
    const at = contactEmail.value.lastIndexOf('@');
    const suggestedDomain = corrections[contactEmail.value.slice(at + 1).toLowerCase()];
    if (!suggestedDomain) return;
    const address = contactEmail.value.slice(0, at + 1) + suggestedDomain;
    hint.append(document.createTextNode(en ? 'Possible typo. Did you mean ' : 'Možný překlep. Nemyslíš '));
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = address + '?';
    button.style.cssText = 'color:var(--neon);text-decoration:underline;overflow-wrap:anywhere';
    button.addEventListener('click', () => {
      contactEmail.value = address;
      contactEmail.dispatchEvent(new Event('input', { bubbles: true }));
      contactEmail.dispatchEvent(new Event('change', { bubbles: true }));
      contactEmail.focus();
    });
    hint.append(button);
  });
  contactEmail.form.addEventListener('submit', e => {
    contactEmail.value = contactEmail.value.trim();
    validateEmail();
    if (!contactEmail.validity.valid) {
      e.preventDefault();
      contactEmail.reportValidity();
    }
  });
}

/* ═══════════ 7. PŘÍLOHY V POPTÁVCE ═══════════ */
const LIMIT = 10 * 1024 * 1024;
const fileInput = $('#attach');
const fileTxt = $('#fileTxt');
const IDLE_TXT = (document.documentElement.lang === "en" ? "Attach your questionnaire or project files" : "Přiložit vyplněný dotazník nebo podklady");

if (fileInput && fileTxt) {
  const wrap = fileInput.closest('.file');

  fileInput.addEventListener('change', () => {
    const files = [...fileInput.files];
    if (!files.length) {
      wrap.classList.remove('has-file', 'is-over');
      fileTxt.textContent = IDLE_TXT;
      return;
    }
    const total = files.reduce((s, f) => s + f.size, 0);
    const mb = (total / 1048576).toFixed(1);
    const over = total > LIMIT;

    wrap.classList.add('has-file');
    wrap.classList.toggle('is-over', over);

    if (over) fileTxt.textContent = (document.documentElement.lang === "en" ? `Attachments total ${mb} MB (limit 10 MB)` : `Přílohy mají ${mb} MB (limit je 10 MB)`);
    else if (files.length === 1) fileTxt.textContent = `${files[0].name} · ${mb} MB`;
    else fileTxt.textContent = (document.documentElement.lang === "en" ? `${files.length} files · ${mb} MB` : `${files.length} ${files.length < 5 ? 'soubory' : 'souborů'} · ${mb} MB`);
  });

  fileInput.form.addEventListener('submit', e => {
    if (!wrap.classList.contains('is-over')) return;
    e.preventDefault();
    wrap.scrollIntoView({ block: 'center', behavior: REDUCED ? 'auto' : 'smooth' });
  });
}

/* ═══════════ 8. ODHALENÍ PŘI SCROLLU ═══════════ */
const io = new IntersectionObserver(entries => {
  entries.forEach((e, i) => {
    if (!e.isIntersecting) return;
    setTimeout(() => e.target.classList.add('in'), i * 80);
    io.unobserve(e.target);
  });
}, { threshold: .1, rootMargin: '0px 0px -6% 0px' });
$$('.reveal').forEach(el => io.observe(el));

// Pojistka: kdyby observer nedoručil, po 5 s ukaž, co je na obrazovce.
setTimeout(() => {
  $$('.reveal:not(.in)').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.top < vh && r.bottom > 0) el.classList.add('in');
  });
}, 5000);

/* Web a digitál: přepínání ukázek webů (záložky, šipky vlevo/vpravo). */
const wsTabs = $$('.webshow__tabs [role="tab"]');
wsTabs.forEach((t, i) => {
  const pick = () => {
    wsTabs.forEach(o => {
      const on = o === t;
      o.setAttribute('aria-selected', on);
      o.tabIndex = on ? 0 : -1;
      document.getElementById(o.getAttribute('aria-controls')).hidden = !on;
    });
    $$('.webshow__case[data-ws]').forEach(c => { c.hidden = c.dataset.ws !== t.id.slice(5); });
  };
  t.addEventListener('click', pick);
  t.addEventListener('keydown', e => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = wsTabs[(i + d + wsTabs.length) % wsTabs.length];
    n.focus(); n.click();
  });
});

/* ═══════════ 9. ROK, KOTVY ═══════════ */
/* Nejbližší volný hovor: údaj chodí z mého serveru, ne přímo z Googlu. Načte se, až když se místo blíží k obrazovce.
   Když nepřijde, je prázdný nebo už prošel, prvky zůstanou skryté a na stránce se nic nezmění. */
const terminy = $$('[data-termin]');
if (terminy.length && 'IntersectionObserver' in window) {
  const nacti = new IntersectionObserver(zaznamy => {
    if (!zaznamy.some(z => z.isIntersecting)) return;
    nacti.disconnect();
    fetch('https://termin.tomaspetera.cz/')
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        const m = d && typeof d.termin === 'string' && /^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})$/.exec(d.termin);
        if (!m || Date.parse(d.termin) < Date.now()) return;
        const den = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
        const en = document.documentElement.lang === 'en';
        const text = en
          ? 'Next free call: ' + den.toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'short' }).replace(',', '') + ', ' + m[4]
          : 'Nejbližší volný hovor: ' + ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'][den.getUTCDay()] + ' ' + (+m[3]) + '.\u00A0' + (+m[2]) + '.\u00A0v\u00A0' + m[4];
        terminy.forEach(el => { el.insertBefore(document.createTextNode(text), el.firstChild); el.hidden = false; });
      })
      .catch(() => {});
  });
  terminy.forEach(el => nacti.observe(el.parentElement));
}
const yearEl = $('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* Odkazy na sekce (#…) nechávají skok na prohlížeči: posune i pozici klávesnice. Odsazení pod hlavičkou dělá CSS (scroll-padding-top). */

/* „Poptat“ v ceníku předvyplní balíček ve formuláři */
$$('[data-sluzba]').forEach(a => a.addEventListener('click', () => {
  const sel = $('form.form select[name="Služba"]');
  if (sel && [...sel.options].some(o => o.text === a.dataset.sluzba)) {
    sel.value = a.dataset.sluzba;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  }
}));

/* ═══════════ 10. PRVKY PRO SMYČKU ═══════════ */
const heroSection = $('#hero');
const heroContent = $('#heroContent');
// Shift+Tab zpátky do úvodu: text je po posunu průhledný, tak se úvod vrátí na obrazovku
if (heroContent) heroContent.addEventListener('focusin', () => { if (parseFloat(heroContent.style.opacity) < .5) scrollTo({ top: 0 }); });
const ringWrap = $('#ringWrap');
const heroGlow = $('#heroGlow');
const heroMark = $('#heroMark');
let autoRot = 0, lastT = 0, heroOn = true;
const ringEl = $('#ring');
const faces = $$('.ring__face');
const timeline = $('#timeline');
const timelineFill = $('#timelineFill');
const timelineSteps = $$('.timeline .step');
const showcase = $('#showcase');

/* orientace: zvýraznění v hlavičce a zpět nahoru */
const toTop = $('#toTop');
const navLinks = $$('.nav__links a[href^="#"]');
const sections = ['hero', 'about', 'showcase', 'services', 'process', 'pricing', 'contact']
  .map(id => document.getElementById(id))
  .filter(Boolean);
let activeIdx = -1;

if (toTop) toTop.addEventListener('click', () =>
  scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }));

let heroRange = 1, heroTop = 0, lastRot = 999;

/* Pozice sekcí v dokumentu se počítají jednou v measure().
   Animace pak běží na tlumené hodnotě scrollu (sySmooth) místo
   na scrollY — díky tomu doplouvají a netrhají se při zastavení.
   Sticky pozicování zůstává nativní, takže se nic nerozjede. */
let sySmooth = scrollY, smoothInit = false;
let showcaseTop = 0, showcaseH = 0;
let timelineTop = 0, timelineH = 0;
let markTop = 0;                 // pozice loga pod hero (čte se jen v measure)
let sectionTops = [];            // pozice sekcí pro zvýraznění v hlavičce (čtou se jen v measure)

function measure() {
  vw = innerWidth; vh = innerHeight;
  const sy = scrollY;
  if (heroSection) {
    heroTop = heroSection.getBoundingClientRect().top + sy;
    heroRange = Math.max(1, heroSection.offsetHeight - vh);
  }
  if (showcase) {
    showcaseTop = showcase.getBoundingClientRect().top + sy;
    showcaseH = showcase.offsetHeight;
  }
  if (timeline) {
    timelineTop = timeline.getBoundingClientRect().top + sy;
    timelineH = timeline.offsetHeight;
  }
  if (heroMark) markTop = heroMark.getBoundingClientRect().top + sy;
  sectionTops = sections.map(el => el.getBoundingClientRect().top + sy);
}

/* ═══════════ 11. HLAVNÍ SMYČKA ═══════════ */
/* Smyčka běží jen tehdy, když se něco hýbe. Jakmile se scroll, myš i dojezdy
   ustálí, po ~20 klidných snímcích se zastaví (nulová zátěž procesoru a baterie)
   a znovu ji probudí scroll, pohyb myši, dotyk nebo změna velikosti okna. */
let running = false, idleFrames = 0;
function wake() {
  idleFrames = 0;
  if (!running) { running = true; requestAnimationFrame(frame); }
}

function frame(t = 0) {
  const sy = scrollY;
  const dt = lastT ? Math.min(50, t - lastT) : 0;
  lastT = t;

  if (nav) nav.classList.toggle('stuck', sy > 40);

  // ── kde právě jsem ────────────────────────────────
  if (sections.length) {
    // aktivní je poslední sekce, jejíž vršek už minul třetinu obrazovky
    let idx = 0;
    for (let i = 0; i < sections.length; i++) {
      if (sectionTops[i] - sy <= vh * .34) idx = i;
    }
    if (idx !== activeIdx) {
      activeIdx = idx;
      const id = '#' + sections[idx].id;
      navLinks.forEach(a => a.classList.toggle('is-here', a.getAttribute('href') === id));
    }
  }
  if (toTop) toTop.classList.toggle('on', sy > vh * 1.4);

  mNX = lerp(mNX, mouseNX, .05);
  mNY = lerp(mNY, mouseNY, .05);

  // tlumený scroll — animace doplouvají, i když prst nebo kolečko zastaví
  if (!smoothInit) { sySmooth = sy; smoothInit = true; }
  sySmooth = REDUCED ? sy : lerp(sySmooth, sy, .1);

  if (heroSection) heroP = REDUCED ? 0 : clamp((sySmooth - heroTop) / heroRange);

  // ── 3D prstenec ───────────────────────────────────
  // prstenec se pomalu točí sám, dokud je úvod vidět (při omezení pohybu stojí)
  heroOn = !!heroSection && sy < heroTop + heroRange + vh;
  if (heroOn && !REDUCED) autoRot += dt * .006;
  if (heroGlow && !REDUCED) heroGlow.style.transform =
    `translate3d(${(mNX * vw * .08).toFixed(1)}px,${(mNY * vh * .06 - heroP * vh * .25).toFixed(1)}px,0)`;
  if (ringEl && ringWrap) {
    const rot  = -heroP * 160 + mNX * 14 - autoRot;       // otáčení scrollem + myš + samo
    const tilt = -5 - heroP * 12 + mNY * 5;
    const back = -heroP * 240;                            // prstenec couvá do dálky
    ringEl.style.transform =
      `translateZ(${back.toFixed(1)}px) rotateX(${tilt.toFixed(2)}deg) translateZ(var(--posun, 0px)) rotateY(${rot.toFixed(2)}deg)`;
    ringWrap.style.opacity = (1 - .35 * clamp((heroP - .5) / .5)).toFixed(3);   // ke konci jen ztlumí a odjede se scénou

    // krytí desek podle toho, jak jsou natočené k divákovi
    if (Math.abs(rot - lastRot) > .2) {
      lastRot = rot;
      const RAD = Math.PI / 180, KROK = 360 / faces.length;
      faces.forEach((f, i) => {
        const a = (i * KROK + rot) * RAD, c = Math.cos(a);
        f.style.setProperty('--g', Math.sin(a).toFixed(3));   // odlesk přejíždí po desce podle natočení
        f.style.opacity = c <= 0 ? '0' : (.18 + .82 * Math.pow(c, .7)).toFixed(3);
      });
    }
  }

  // ── logo pod hero se vykreslí zleva doprava, jak vyjíždí do obrazovky (0 = obrys, 1 = plné) ──
  if (heroMark && !REDUCED) heroMark.style.setProperty('--p', clamp((sySmooth + vh * .92 - markTop) / (vh * .5)).toFixed(3));

  // ── text v hero ───────────────────────────────────
  if (heroContent && !REDUCED) {
    const o = 1 - clamp((heroP - .05) / .4);
    heroContent.style.opacity = o;
    heroContent.style.transform = `translateY(${-heroP * 60}px)`;
    heroContent.style.pointerEvents = o < .05 ? 'none' : '';
  }

  // ── časová osa procesu ────────────────────────────
  if (timeline && timelineFill) {
    const top = timelineTop - sySmooth;
    if (top + timelineH > -200 && top < vh + 200) {
      const START = vh * .85;
      const p = clamp((START - top) / Math.max(1, timelineH + START - vh * .25));
      timelineFill.style.setProperty('--fill', p.toFixed(4));
      timelineSteps.forEach((s, i) => s.classList.toggle('is-on', p >= (i + .3) / timelineSteps.length));
    }
  }

  // ustálilo se všechno, co doplouvá? pak smyčku po chvíli uspíme
  const moving = (heroOn && !REDUCED && !document.hidden) || Math.abs(sy - sySmooth) > .05 ||
                 Math.abs(mNX - mouseNX) > .001 || Math.abs(mNY - mouseNY) > .001;
  idleFrames = moving ? 0 : idleFrames + 1;
  if (idleFrames > 20) { running = false; return; }
  requestAnimationFrame(frame);
}

/* ═══ VYBRANÉ PRÁCE — vodorovný pás: šipky, ukazatel a přiblížení prostřední práce ═══ */
{
  const stage = $('#stage'), fill = $('#showcaseFill');
  if (stage) {
    const cards = $$('.shot', stage);
    const update = () => {
      const max = stage.scrollWidth - stage.clientWidth;
      if (fill) fill.style.transform = 'scaleX(' + (max > 0 ? stage.scrollLeft / max : 1).toFixed(4) + ')';
      // aktivní je karta u levého okraje; na konci pásu se cíl posouvá doprava, aby šla zvýraznit i poslední
      const padL = parseFloat(getComputedStyle(stage).paddingLeft) || 0, w = cards[0] ? cards[0].offsetWidth : 1;
      const start = stage.scrollLeft + padL + (max > 0 ? stage.scrollLeft / max : 0) * Math.max(0, stage.clientWidth - 2 * padL - w);
      cards.forEach(c => c.style.setProperty('--d',
        Math.min(1, Math.abs(c.offsetLeft - start) / c.offsetWidth).toFixed(3)));
    };
    let pending = false;
    stage.addEventListener('scroll', () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; update(); });
    }, { passive: true });
    addEventListener('resize', update, { passive: true });
    addEventListener('load', update);
    update();
    $$('.showcase__arrow').forEach(b => b.addEventListener('click', () => {
      const step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : stage.clientWidth;
      stage.scrollBy({ left: +b.dataset.dir * step, behavior: REDUCED ? 'auto' : 'smooth' });
    }));
  }
}

/* Pozice se cachují, takže je nutné přeměřit při každé změně layoutu —
   doloadované obrázky, výměna fontu, otočení telefonu. Bez toho by
   animace jely proti zastaralým souřadnicím. */
let measurePending = false;
function requestMeasure() {
  if (measurePending) return;
  measurePending = true;
  requestAnimationFrame(() => { measurePending = false; measure(); wake(); });
}

addEventListener('resize', requestMeasure, { passive: true });
addEventListener('load', requestMeasure);
if (window.ResizeObserver) new ResizeObserver(requestMeasure).observe(document.body);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(requestMeasure);

measure();
['scroll', 'mousemove', 'touchstart', 'touchmove', 'resize'].forEach(ev =>
  addEventListener(ev, wake, { passive: true }));
wake();

// reference: pás se sám posouvá, dokud do něj člověk nesáhne; tečky pod ním přepínají
document.querySelectorAll('.refs__grid').forEach(track => {
  const cards = [...track.querySelectorAll('.ref')];
  if (cards.length < 2) return;
  const cs = document.documentElement.lang === 'cs';
  const dots = document.createElement('div');
  dots.className = 'refs__dots';
  dots.setAttribute('role', 'group');
  dots.setAttribute('aria-label', cs ? 'Přepínání referencí' : 'Switch testimonials');
  let idx = 0, pausedUntil = 0, visible = false;
  const go = i => track.scrollTo({ left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: REDUCED ? 'auto' : 'smooth' });
  // po doteku nebo kliknutí počká, ať si člověk dočte, a pak jede dál
  const stop = () => { pausedUntil = Date.now() + 8000; };
  cards.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', (cs ? 'Reference ' : 'Testimonial ') + (i + 1));
    b.addEventListener('click', () => { stop(); go(i); });
    dots.append(b);
  });
  track.after(dots);
  const fits = () => track.scrollWidth <= track.clientWidth + 2;
  const sync = () => {
    const max = track.scrollWidth - track.clientWidth;
    // kam až se pás ke každé kartě dostane; na počítači jsou vidět dvě naráz, poslední tečka by vedla na stejné místo
    const pos = cards.map(c => Math.min(c.offsetLeft - cards[0].offsetLeft, max));
    const x = track.scrollLeft;
    idx = pos.reduce((best, p, i) => Math.abs(p - x) < Math.abs(pos[best] - x) ? i : best, 0);
    [...dots.children].forEach((b, i) => { b.hidden = i > 0 && pos[i] - pos[i - 1] < 4; b.setAttribute('aria-current', i === idx); });
    dots.hidden = fits();
  };
  track.addEventListener('scroll', sync, { passive: true });
  addEventListener('resize', sync, { passive: true });
  sync();
  ['pointerdown', 'keydown'].forEach(ev => track.addEventListener(ev, stop, { passive: true }));
  // svislé kolečko jen posouvá stránku, pauzu dělá jen vodorovné
  track.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) stop(); }, { passive: true });
  let hover = false;
  track.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
  track.addEventListener('pointerleave', () => { hover = false; });
  // karty mimo obraz by jinak zůstaly neviditelné (reveal je hlídá jen svisle)
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) cards.forEach(c => c.classList.add('in')); }, { threshold: .4 }).observe(track);
  setInterval(() => {
    if (REDUCED || Date.now() < pausedUntil || hover || !visible || fits() || document.hidden) return;
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    go(atEnd ? 0 : Math.min(idx + 1, cards.length - 1));
  }, 6000);
});

})();
