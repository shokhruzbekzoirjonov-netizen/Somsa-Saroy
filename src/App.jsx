/**
 * Somsa Saroy — bitta fayldagi React sayt.
 * Animatsiyalar: anime.js (npm i animejs). Boshqa fayl kerak emas.
 * main.jsx ichida faqat:  import App from './App.jsx'
 */
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { animate, createLayout, createScope, onScroll, splitText, stagger, svg } from 'animejs';

/* ====================================================================
   MA'LUMOTLAR — namuna bo'lganlarini mijozning haqiqiy ma'lumotlari bilan almashtiring
   ==================================================================== */
const SITE = {
  name: 'Somsa Saroy',
  city: 'Jizzax',
  area: 'Sharof Rashidov hududi',
  landmark: "«Shohsaroy» to'yxonasi",
  radius: 200, // metr
  phone: '+998 94 193 30 08',
  instagram: 'jizzax_somsa_saroy',
  hours: '07:00 — 21:00', // namuna
  // Aniq koordinata ma'lum bo'lsa shu yerga yozing: { lat: 40.12, lng: 67.84 }
  // Shunda xarita aynan shu nuqtada, ~200 m ko'rinadigan masshtabda (zoom 17) ochiladi.
  coords: null,
};
const PHONE_HREF = `tel:${SITE.phone.replace(/\s/g, '')}`;
const INSTAGRAM_URL = `https://instagram.com/${SITE.instagram}`;
const MAP_QUERY = "Shohsaroy to'yxonasi, Sharof Rashidov hududi, Jizzax";
const MAP_LINKS = SITE.coords
  ? {
      google: `https://www.google.com/maps/@?api=1&map_action=map&center=${SITE.coords.lat},${SITE.coords.lng}&zoom=17`,
      yandex: `https://yandex.uz/maps/?ll=${SITE.coords.lng}%2C${SITE.coords.lat}&z=17`,
    }
  : {
      google: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(MAP_QUERY)}`,
      yandex: `https://yandex.uz/maps/?text=${encodeURIComponent(MAP_QUERY)}&z=17`,
    };

const NAV = [
  { id: 'menyu', label: 'Menu' },
  { id: 'biz', label: 'Biz haqimizda' },
  { id: 'manzil', label: 'Manzil' },
];

const CATEGORIES = ['Barchasi', 'Somsa', 'Osh', 'Shashlik', 'Salatlar', 'Buyurtmaga'];

/* Haqiqiy menu va narxlar (so'mda).
   price — bitta (dona / porsiya / six) narxi, kg — kilogramm narxi (bo'lsa).
   photo — public/img dagi rasm; yo'q bo'lsa kartochkada logotipli zaxira rasm chiqadi.
   Yangi rasm qo'shish: faylni public/img ga tashlang va shu yerda photo: 'fayl-nomi' deb yozing. */
const MENU = [
  { id: 'somsa-qoy', category: 'Somsa', name: "Qo'y go'shtli somsa", desc: "Faqat qo'y go'shtidan, qatlamli xamirda", unit: '1 dona', price: 20000, photo: 'somsa-qoy.jpg' },
  { id: 'somsa-mol', category: 'Somsa', name: "Mol go'shtli somsa", desc: "Faqat mol go'shtidan, qatlamli xamirda", unit: '1 dona', price: 16000, photo: 'somsa-mol.jpg' },
  { id: 'osh', category: 'Osh', name: 'Osh', desc: 'Bonusiga: non, salat va choy', unit: '1 porsiya', price: 35000, kg: 340000, photo: 'osh.jpg' },
  { id: 'qiyma-shashlik', category: 'Shashlik', name: 'Qiyma shashlik', desc: "Mol go'shtidan", unit: '1 six', price: 17000, kg: 170000, photo: 'shashlik.jpg' },
  { id: 'koska-shashlik', category: 'Shashlik', name: "Ko'ska shashlik", desc: "Bo'lak go'shtdan, ko'mirda pishiriladi", unit: '1 six', price: 35000, kg: 210000, photo: 'koska.webp' },
  { id: 'tovuq-shashlik', category: 'Shashlik', name: 'Tovuq shashlik', desc: "Tovuq go'shtidan", unit: '1 six', price: 18000, kg: 70000, photo: 'tovuq.webp' },
  { id: 'qanot-shashlik', category: 'Shashlik', name: 'Qanot shashlik', desc: 'Tovuq qanotidan', unit: '1 six', price: 18000, kg: 210000, photo: 'qanot.webp' },
  { id: 'jigar-shashlik', category: 'Shashlik', name: 'Jigar shashlik', desc: 'Jigardan', unit: '1 six', price: 20000, photo: 'jigar.webp' },
  { id: 'orama-qiyma', category: 'Shashlik', name: "O'rama qiyma", desc: "Qiymadan o'rab pishiriladi", unit: '1 dona', price: 20000, photo: 'orama.webp' },
  { id: 'banka-salat', category: 'Salatlar', name: 'Banka salat', unit: '1 porsiya', price: 10000 },
  { id: 'shor-karam', category: 'Salatlar', name: "Sho'r karam", unit: '1 porsiya', price: 6000 },
  { id: 'sevji-salat', category: 'Salatlar', name: 'Sevji salat', unit: '1 porsiya', price: 10000 },
  { id: 'turp', category: 'Salatlar', name: 'Turip', unit: '1 porsiya', price: 5000 },
  { id: 'jiz', category: 'Buyurtmaga', name: 'Jiz', desc: 'Faqat oldindan buyurtma bilan tayyorlanadi', unit: 'buyurtma', price: 240000, order: true, photo: 'jiz.webp' },
  { id: 'shorva', category: 'Buyurtmaga', name: "Sho'rva", desc: 'Faqat oldindan buyurtma bilan tayyorlanadi', unit: 'buyurtma', price: 220000, photo: 'shorva.jpg', order: true },
];

// Savatchadagi har bir tanlov: "osh" — porsiya, "osh@kg" — kilogramm
const VARIANTS = MENU.flatMap((m) => [
  { key: m.id, item: m, label: m.unit, price: m.price },
  ...(m.kg ? [{ key: `${m.id}@kg`, item: m, label: '1 kg', price: m.kg }] : []),
]);

const FEATURES = [
  { title: "Faqat ikki xil go'sht", text: "Qo'y yoki mol — boshqasi yo'q. Shuning uchun har safar o'sha tanish, sevimli ta'm: bir tishlaysiz va farqini sezasiz." },
  { title: 'Qatlam-qatlam xamir', text: "Xamir qatlamlab yoyiladi va qizarguncha pishiriladi — usti qarsildoq, ichi sershira bo'lib chiqadi." },
  { title: 'Butun bir dasturxon', text: "Somsadan tashqari osh va olti xil shashlik, buyurtmaga esa jiz va sho'rva — oilangiz bilan to'yib ovqatlanasiz." },
  { title: 'Navbatsiz buyurtma', text: "Saytda bir daqiqada buyurtma bering. U zahoti oshxonaga yetib boradi, kelganingizda esa tayyor turadi." },
];

const STATS = [
  { count: 2, unit: '', label: "xil go'sht: qo'y va mol" },
  { count: MENU.length, unit: '', label: 'xil taom' },
  { count: 3, unit: '', label: 'qadamda onlayn buyurtma' },
];

const photoSrc = (id) => `${process.env.PUBLIC_URL}/img/${MENU.find((m) => m.id === id)?.photo}`;
const formatPrice = (n) => `${n.toLocaleString('ru-RU').replace(/ |,/g, ' ')} so'm`;

/* ====================================================================
   ANIMATSIYA YORDAMCHILARI (anime.js)
   ==================================================================== */
const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * anime.js Scope + React: setup(rootElement) ichida yaratilgan animatsiyalar
 * komponent o'chirilganda avtomatik tozalanadi. setup tozalash funksiyasini qaytarishi mumkin.
 */
function useScope(setup, deps = []) {
  const root = useRef(null);
  useLayoutEffect(() => {
    if (reducedMotion() || !root.current) return undefined;
    let cleanup;
    const scope = createScope({ root }).add(() => {
      cleanup = setup(root.current);
    });
    return () => {
      if (cleanup) cleanup();
      scope.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return root;
}

/** Element ko'ringanda bir marta ijro etiladigan "reveal" (boshlang'ich holat darhol qo'llanadi). */
function reveal(trigger, targets, params = {}) {
  if (!targets || targets.length === 0) return () => {};
  const anim = animate(targets, {
    opacity: [0, 1],
    translateY: [36, 0],
    duration: 1000,
    ease: 'outExpo',
    delay: stagger(90),
    autoplay: false,
    ...params,
  });
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        anim.play();
      }
    },
    { rootMargin: '0px 0px -8% 0px' }
  );
  io.observe(trigger);
  return () => io.disconnect();
}

/** Tugma bosilganda "pop" effekti. */
function pop(el) {
  if (!el || reducedMotion()) return;
  animate(el, { scale: [0.78, 1], duration: 520, ease: 'outBack(3)' });
}

/* ====================================================================
   HOOKS
   ==================================================================== */
const CART_KEY = 'somsa-saroy:cart';

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function cartReducer(state, action) {
  switch (action.type) {
    case 'add':
      return { ...state, [action.id]: (state[action.id] ?? 0) + 1 };
    case 'remove': {
      const qty = (state[action.id] ?? 0) - 1;
      const next = { ...state };
      if (qty > 0) next[action.id] = qty;
      else delete next[action.id];
      return next;
    }
    case 'clear':
      return {};
    default:
      return state;
  }
}

// Har 1 kg shashlikka 1 ta 1.5 L Pepsi sovg'a
const GIFT = 'Pepsi 1.5 L';
const hasGift = (v) => v.key.endsWith('@kg') && v.item.category === 'Shashlik';
const giftCount = (lines) => lines.filter((l) => l.gift).reduce((s, l) => s + l.qty, 0);

function useCart() {
  const [items, dispatch] = useReducer(cartReducer, undefined, loadCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      /* storage mavjud bo'lmasa — jim o'tamiz */
    }
  }, [items]);

  const lines = useMemo(
    () => VARIANTS.filter((v) => items[v.key]).map((v) => ({
      key: v.key,
      id: v.item.id,
      name: v.key === v.item.id && !v.item.kg ? v.item.name : `${v.item.name} (${v.label})`,
      price: v.price,
      qty: items[v.key],
      subtotal: v.price * items[v.key],
      gift: hasGift(v),
    })),
    [items]
  );

  return {
    items,
    lines,
    count: lines.reduce((s, l) => s + l.qty, 0),
    gifts: giftCount(lines),
    total: lines.reduce((s, l) => s + l.subtotal, 0),
    add: (id) => dispatch({ type: 'add', id }),
    remove: (id) => dispatch({ type: 'remove', id }),
    clear: () => dispatch({ type: 'clear' }),
  };
}

function useLockBody(locked) {
  useEffect(() => {
    if (!locked) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [locked]);
}

/* ====================================================================
   KOMPONENTLAR
   ==================================================================== */

function Header({ cartCount, onCartClick }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const badge = useRef(null);
  const firstRender = useRef(true);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Savatcha soni o'zgarganda nishon "sakraydi"
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (badge.current && !reducedMotion()) {
      animate(badge.current, { scale: [1.7, 1], duration: 600, ease: 'outBack(3)' });
    }
  }, [cartCount]);

  const root = useScope((el) => {
    animate(el.querySelectorAll('.header__inner > *'), {
      opacity: [0, 1],
      translateY: [-18, 0],
      duration: 900,
      delay: stagger(80),
      ease: 'outExpo',
    });
  });

  return (
    <header ref={root} className={`header${scrolled ? ' header--scrolled' : ''}`}>
      <div className="container header__inner">
        <a className="header__logo" href="#top" aria-label={`${SITE.name} — bosh sahifa`}>
          <img className="header__wordmark" src="img/logo-wordmark.svg" alt={SITE.name} />
        </a>

        <nav className={`header__nav${menuOpen ? ' is-open' : ''}`} aria-label="Asosiy menyu">
          {NAV.map((item) => (
            <a key={item.id} href={`#${item.id}`} onClick={() => setMenuOpen(false)}>
              {item.label}
            </a>
          ))}
          <a className="header__phone" href={PHONE_HREF}>
            {SITE.phone}
          </a>
        </nav>

        <div className="header__actions">
          <button className="btn btn--sm" onClick={onCartClick} aria-label={`Savatcha, ${cartCount} ta`}>
            Savatcha
            <span ref={badge} className="badge" aria-hidden="true">{cartCount}</span>
          </button>
          <button className="burger" aria-label="Menuni ochish" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  );
}

/* ---------- Hero ---------- */
const dishById = (id) => MENU.find((m) => m.id === id);
const HERO_SHOTS = [
  { id: 'somsa-qoy', cls: 'main' },
  { id: 'osh', cls: 'b' },
  { id: 'koska-shashlik', cls: 'c' },
];
const PERKS = ["Faqat qo'y va mol go'shti", 'Buyurtma — 1 daqiqada', 'Kelganingizda tayyor'];

function Hero() {
  const root = useScope((el) => {
    const cleanups = [];

    // 1) Sarlavha: harflar stagger bilan ko'tariladi (anime.js text effects)
    const split = splitText(el.querySelector('.hero__title'), {
      words: { wrap: 'clip', class: 'w' },
      chars: { class: 'c' },
    });
    animate(split.chars, { translateY: ['115%', '0%'], duration: 1100, delay: stagger(26, { start: 200 }), ease: 'outExpo' });
    cleanups.push(() => split.revert());

    // 2) Qolgan elementlar ketma-ket paydo bo'ladi
    animate(el.querySelectorAll('.hero__fade'), {
      opacity: [0, 1],
      translateY: [26, 0],
      duration: 900,
      delay: stagger(110, { start: 700 }),
      ease: 'outExpo',
    });

    // 3) Raqamlar sanaladi
    el.querySelectorAll('[data-count]').forEach((node) => {
      const to = Number(node.dataset.count);
      const state = { v: 0 };
      node.textContent = '0';
      animate(state, {
        v: to,
        duration: 1800,
        delay: 1100,
        ease: 'outExpo',
        onUpdate: () => { node.textContent = String(Math.round(state.v)); },
        onComplete: () => { node.textContent = String(to); },
      });
      cleanups.push(() => { node.textContent = String(to); });
    });

    // 4) Taom suratlari kirib keladi, keyin sekin "suzib" turadi
    animate(el.querySelectorAll('.hero__shot'), {
      opacity: [0, 1],
      scale: [0.86, 1],
      translateY: [50, 0],
      duration: 1300,
      delay: stagger(170, { start: 350 }),
      ease: 'outExpo',
    });
    el.querySelectorAll('.hero__bob').forEach((node, i) => {
      animate(node, { translateY: [-9, 9], duration: 3400 + i * 600, alternate: true, loop: true, ease: 'inOutSine' });
    });
    animate(el.querySelector('.hero__seal svg'), { rotate: 360, duration: 22000, loop: true, ease: 'linear' });

    return () => cleanups.forEach((fn) => fn());
  });

  const openDish = (id) => document.getElementById('menyu')?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });

  return (
    <section ref={root} className="hero" id="top">
      <div className="container hero__inner">
        <div className="hero__content">
          <p className="hero__kicker hero__fade"><span className="live-dot" aria-hidden="true" />{SITE.city} · {SITE.area}</p>
          <h1 className="hero__title">Tandirdan uzilgan issiq somsa</h1>
          <p className="hero__lead hero__fade">
            Qatlam-qatlam qarsildoq xamir, ichida sershira go'sht va piyoz. Somsamiz faqat qo'y va mol go'shtidan
            tayyorlanadi — yonida esa osh va olti xil shashlik. Saytdan buyurtma bering, kelganingizda
            dasturxoningiz tayyor bo'ladi.
          </p>
          <div className="hero__cta hero__fade">
            <a className="btn btn--lg" href="#menyu">
              Buyurtma berish
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </a>
            <a className="cmd" href={PHONE_HREF} aria-label={`Qo'ng'iroq qilish: ${SITE.phone}`}>
              <span>Qo'ng'iroq</span>
              <code>{SITE.phone}</code>
            </a>
          </div>
          <ul className="hero__perks hero__fade">
            {PERKS.map((p) => (
              <li key={p}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                {p}
              </li>
            ))}
          </ul>
          <dl className="hero__stats hero__fade">
            {STATS.map((s) => (
              <div key={s.label}>
                <dt><span data-count={s.count}>{s.count}</span>{s.unit}</dt>
                <dd>{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="hero__visual">
          {HERO_SHOTS.map(({ id, cls }) => {
            const d = dishById(id);
            return (
              <div key={id} className={`hero__bob hero__bob--${cls}`}>
                <figure className="hero__shot">
                  <button type="button" onClick={() => openDish(id)} aria-label={`${d.name} — menuga o'tish`}>
                    <img src={photoSrc(id)} alt={d.name} decoding="async" draggable="false" />
                  </button>
                  <figcaption>
                    <span>{d.name}</span>
                    <b>{formatPrice(d.price)}</b>
                  </figcaption>
                </figure>
              </div>
            );
          })}
          <div className="hero__seal" aria-hidden="true">
            <svg viewBox="0 0 120 120">
              <defs><path id="seal-path" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" /></defs>
              <text><textPath href="#seal-path">ISSIQ · YANGI · MAZALI · SOMSA SAROY · </textPath></text>
            </svg>
            <img src="img/logo-icon.svg" alt="" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 3 qadamda buyurtma ---------- */
const STEPS = [
  { title: 'Taomni tanlang', text: "Menudan yoqqan taomni savatchaga qo'shing. Narx va tarkibi oldindan ko'rinib turadi." },
  { title: 'Buyurtma bering', text: "Ismingiz va raqamingizni qoldiring — buyurtma shu zahoti oshxonamizga yetib boradi." },
  { title: 'Tayyor holda oling', text: "Kelib olib keting. Navbat kutmaysiz — taomingiz issiq holda tayyor turadi." },
];

function Steps() {
  const root = useScope((el) => {
    const cleanups = [];
    cleanups.push(reveal(el, el.querySelectorAll('.steps__head > *'), { delay: stagger(100) }));
    cleanups.push(reveal(el.querySelector('.steps__grid'), el.querySelectorAll('.step'), { delay: stagger(140) }));
    return () => cleanups.forEach((fn) => fn());
  });

  return (
    <section ref={root} className="section steps" id="buyurtma">
      <div className="container">
        <div className="steps__head">
          <p className="eyebrow">Onlayn buyurtma</p>
          <h2 className="section__title">3 qadamda — navbatsiz</h2>
        </div>
        <ol className="steps__grid">
          {STEPS.map((s, i) => (
            <li className="step" key={s.title}>
              <span className="step__n">0{i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------- Marquee (taomlar ro'yxati aylanib turadi) ---------- */
function Marquee() {
  const root = useScope((el) => {
    const anim = animate(el.querySelector('.marquee__track'), {
      translateX: ['0%', '-50%'],
      duration: 42000,
      ease: 'linear',
      loop: true,
    });
    const slow = () => { anim.speed = 0.25; };
    const fast = () => { anim.speed = 1; };
    el.addEventListener('pointerenter', slow);
    el.addEventListener('pointerleave', fast);
    return () => {
      el.removeEventListener('pointerenter', slow);
      el.removeEventListener('pointerleave', fast);
    };
  });

  const group = (suffix) => (
    <ul className="marquee__group" aria-hidden={suffix === 'b' ? 'true' : undefined}>
      {MENU.map((m) => (
        <li key={`${suffix}-${m.id}`}>
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 0l7 7-7 7-7-7z" fill="currentColor" /></svg>
          {m.name}
        </li>
      ))}
    </ul>
  );

  return (
    <div ref={root} className="marquee" aria-label="Taomlar">
      <div className="marquee__track">
        {group('a')}
        {group('b')}
      </div>
    </div>
  );
}

/* ---------- Menyu ---------- */
function QuantityControl({ qty, name, onAdd, onRemove }) {
  return (
    <div className="qty">
      {qty > 0 && (
        <>
          <button className="qty__btn qty__btn--minus" onClick={(e) => { pop(e.currentTarget); onRemove(); }} aria-label={`${name}: bittaga kamaytirish`}>
            −
          </button>
          <span className="qty__value" aria-live="polite">{qty}</span>
        </>
      )}
      <button className="qty__btn" onClick={(e) => { pop(e.currentTarget); onAdd(); }} aria-label={`${name}: savatchaga qo'shish`}>
        +
      </button>
    </div>
  );
}

function PriceRow({ label, price, gift, qty, name, onAdd, onRemove }) {
  return (
    <div className="card__row">
      <span className="card__pp">
        <span className="card__unit">{label}</span>
        <span className="card__price">{formatPrice(price)}</span>
        {gift && <span className="card__gift">+ {GIFT} sovg'a</span>}
      </span>
      <QuantityControl qty={qty} name={`${name}, ${label}`} onAdd={onAdd} onRemove={onRemove} />
    </div>
  );
}

function MenuCard({ item, cart, visible }) {
  const rows = VARIANTS.filter((v) => v.item === item);
  const inCart = rows.reduce((s, v) => s + (cart.items[v.key] ?? 0), 0);
  return (
    <article className={`card${inCart ? ' card--active' : ''}${visible ? '' : ' card--off'}`}>
      <div className={`card__media${item.photo ? '' : ' card__media--empty'}`}>
        {item.photo ? (
          <img src={photoSrc(item.id)} alt={item.name} loading="lazy" decoding="async" draggable="false" />
        ) : (
          <div className="card__ph" aria-hidden="true">
            <img src={`${process.env.PUBLIC_URL}/img/logo-icon.svg`} alt="" />
            <span>{item.name}</span>
          </div>
        )}
        {item.category === 'Somsa' && <span className="card__tag">Saroy tanlovi</span>}
        {item.order && <span className="card__tag card__tag--order">Oldindan buyurtma</span>}
        {inCart > 0 && <span className="card__qty">Savatchada: {inCart}</span>}
      </div>
      <div className="card__body">
        <span className="card__cat">{item.category === 'Buyurtmaga' ? 'Buyurtmaga tayyorlanadi' : item.category}</span>
        <h3 className="card__title">{item.name}</h3>
        <p className="card__desc">{item.desc}</p>
        <div className="card__prices">
          {rows.map((v) => (
            <PriceRow
              key={v.key}
              label={v.label}
              price={v.price}
              gift={hasGift(v)}
              qty={cart.items[v.key] ?? 0}
              name={item.name}
              onAdd={() => cart.add(v.key)}
              onRemove={() => cart.remove(v.key)}
            />
          ))}
        </div>
      </div>
    </article>
  );
}

function Menu({ cart }) {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const layout = useRef(null);

  const root = useScope((el) => {
    const cleanups = [];
    const grid = el.querySelector('.menu-grid');

    // Sarlavha va tablar
    cleanups.push(reveal(el, el.querySelectorAll('.section__head, .tabs'), { delay: stagger(120) }));

    // Kartalar scroll bilan paydo bo'ladi, tugagach inline uslublar tozalanadi (auto layout bilan to'qnashmasligi uchun)
    const cards = grid.querySelectorAll('.card');
    cleanups.push(
      reveal(grid, cards, {
        delay: stagger(70),
        onComplete: () => cards.forEach((c) => { c.style.removeProperty('transform'); c.style.removeProperty('opacity'); }),
      })
    );

    // anime.js Auto Layout: filtr almashganda kartalar o'z joyiga silliq ko'chadi
    layout.current = createLayout(grid, {
      children: '.card',
      duration: 650,
      ease: 'outExpo',
      enterFrom: { opacity: 0, transform: 'translateY(18px)' },
      leaveTo: { opacity: 0 },
    });
    cleanups.push(() => { layout.current?.revert(); layout.current = null; });
    return () => cleanups.forEach((fn) => fn());
  });

  const pick = (c) => {
    if (c === category) return;
    if (layout.current && !reducedMotion()) {
      layout.current.update(() => flushSync(() => setCategory(c)));
    } else {
      setCategory(c);
    }
  };

  return (
    <section ref={root} className="section" id="menyu">
      <div className="container">
        <div className="section__head">
          <div>
            <p className="eyebrow">Menu</p>
            <h2 className="section__title">Bugun nima yeymiz?</h2>
          </div>
          <p className="note">Har 1 kg shashlikka 1.5 L Pepsi sovg'a. Jiz va sho'rva faqat oldindan buyurtma bilan.</p>
        </div>

        <div className="tabs" role="group" aria-label="Kategoriyalar">
          {CATEGORIES.map((c) => (
            <button key={c} className="tabs__btn" aria-pressed={c === category} onClick={() => pick(c)}>
              {c}
            </button>
          ))}
        </div>

        <div className="menu-grid">
          {MENU.filter((m) => m.photo).map((item) => (
            <MenuCard
              key={item.id}
              item={item}
              cart={cart}
              visible={category === CATEGORIES[0] || item.category === category}
            />
          ))}
        </div>

        {/* Rasmsiz taomlar (salatlar) — alohida ixcham ro'yxat */}
        {(category === CATEGORIES[0] || category === 'Salatlar') && (
          <div className="extras">
            <h3 className="extras__title">Salatlar</h3>
            <ul className="extras__list">
              {MENU.filter((m) => !m.photo).map((m) => {
                const qty = cart.items[m.id] ?? 0;
                return (
                  <li key={m.id} className={`extra${qty ? ' extra--active' : ''}`}>
                    <span className="extra__info">
                      <span className="extra__name">{m.name}</span>
                      <span className="extra__price">{formatPrice(m.price)}</span>
                    </span>
                    <QuantityControl qty={qty} name={m.name} onAdd={() => cart.add(m.id)} onRemove={() => cart.remove(m.id)} />
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------- Afzalliklar ---------- */
function Features() {
  const root = useScope((el) => {
    const cleanups = [];
    cleanups.push(reveal(el, el.querySelectorAll('.features__title')));
    cleanups.push(reveal(el.querySelector('.features__grid'), el.querySelectorAll('.features__item'), { delay: stagger(130) }));

    // Scroll bilan sinxron chiziladigan SVG chiziq (anime.js Scroll Observer + SVG draw)
    const drawables = svg.createDrawable(el.querySelectorAll('.features__wave path'));
    animate(drawables, {
      draw: ['0 0', '0 1'],
      ease: 'linear',
      autoplay: onScroll({ target: el, sync: true }),
    });
    return () => cleanups.forEach((fn) => fn());
  });

  return (
    <section ref={root} className="section features" id="biz">
      <svg className="features__wave" viewBox="0 0 1200 130" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 78 C 150 12, 300 12, 450 70 S 750 124, 900 62 S 1100 14, 1200 56" />
      </svg>
      <div className="container">
        <p className="eyebrow features__title">Biz haqimizda</p>
        <h2 className="section__title features__title">Nega aynan {SITE.name}?</h2>
        <div className="features__grid">
          {FEATURES.map((f) => (
            <div className="features__item" key={f.title}>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Manzil ---------- */
function Contact() {
  const root = useScope((el) => {
    const cleanups = [];
    cleanups.push(reveal(el, el.querySelectorAll('.contact__info > *, .contact__card'), { delay: stagger(90) }));
    return () => cleanups.forEach((fn) => fn());
  });

  const rows = [
    { label: 'Manzil', value: `${SITE.city} sh., ${SITE.area}` },
    { label: 'Mo\'ljal', value: `${SITE.landmark}dan taxminan ${SITE.radius} metr atrofida` },
    { label: 'Telefon', value: SITE.phone, href: PHONE_HREF },
    { label: 'Instagram', value: `@${SITE.instagram}`, href: INSTAGRAM_URL },
    { label: 'Ish vaqti', value: `Har kuni ${SITE.hours}` },
  ];

  return (
    <section ref={root} className="section contact" id="manzil">
      <div className="container contact__inner">
        <div className="contact__info">
          <p className="eyebrow">Manzil va aloqa</p>
          <h2 className="section__title">Bizni toping</h2>
          <p className="note">Ish vaqti namuna; qolgan ma'lumotlar mijozdan olingan.</p>
          <dl className="contact__list">
            {rows.map((row) => (
              <div key={row.label}>
                <dt>{row.label}</dt>
                <dd>{row.href ? <a href={row.href} target={row.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">{row.value}</a> : row.value}</dd>
              </div>
            ))}
          </dl>
          <div className="contact__buttons">
            <a className="btn" href={MAP_LINKS.google} target="_blank" rel="noreferrer">Google Maps'da ochish</a>
            <a className="btn btn--ghost" href={MAP_LINKS.yandex} target="_blank" rel="noreferrer">Yandex Xarita</a>
          </div>
        </div>

        <aside className="contact__card">
          <p className="eyebrow">Katta buyurtmalar</p>
          <h3>To'y, ma'raka va ofis uchun</h3>
          <p>
            Ko'p miqdorda somsa yoki milliy taom kerakmi? Miqdor va vaqtni ayting — qolganini o'zimiz
            tayyorlab, belgilangan vaqtga issiq holda topshiramiz.
          </p>
          <ul className="contact__ticks">
            <li>Oldindan kelishilgan aniq vaqt</li>
            <li>Har qanday miqdor — telefon orqali kelishiladi</li>
            <li>Qo'y yoki mol go'shtli somsa — tanlov sizda</li>
          </ul>
          <a className="btn btn--block" href={PHONE_HREF}>Qo'ng'iroq qilish: {SITE.phone}</a>
          <a className="btn btn--ghost btn--block" href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagramda yozish</a>
        </aside>
      </div>
    </section>
  );
}

/* ---------- Buyurtmaga undovchi yakuniy blok ---------- */
function OrderBand({ cart, onCartClick }) {
  const root = useScope((el) => {
    const cleanups = [reveal(el, el.querySelectorAll('.band__inner > *'), { delay: stagger(110) })];
    return () => cleanups.forEach((fn) => fn());
  });

  return (
    <section ref={root} className="band" aria-labelledby="band-title">
      <div className="container band__inner">
        <p className="eyebrow">Qorningiz ochdimi?</p>
        <h2 id="band-title" className="band__title">Issiq somsa sizni kutmoqda</h2>
        <p className="band__lead">
          Hoziroq buyurtma bering — kelguningizcha tayyorlab qo'yamiz. Navbatda turmaysiz, taom esa endigina
          pishgan bo'ladi.
        </p>
        <div className="band__cta">
          {cart.count > 0 ? (
            <button className="btn" onClick={onCartClick}>Buyurtmani yakunlash · {formatPrice(cart.total)}</button>
          ) : (
            <a className="btn" href="#menyu">Taom tanlash</a>
          )}
          <a className="btn btn--ghost" href={PHONE_HREF}>Qo'ng'iroq: {SITE.phone}</a>
        </div>
      </div>
    </section>
  );
}

/* ---------- Telefonda pastda doim turadigan buyurtma paneli ---------- */
function MobileBar({ cart, onCartClick }) {
  const goMenu = () => document.getElementById('menyu')?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
  return (
    <div className="mbar">
      <a className="mbar__call" href={PHONE_HREF} aria-label={`Qo'ng'iroq qilish: ${SITE.phone}`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" /></svg>
      </a>
      <button className="btn mbar__order" onClick={cart.count ? onCartClick : goMenu}>
        {cart.count ? `Savatcha · ${cart.count} ta · ${formatPrice(cart.total)}` : 'Buyurtma berish'}
      </button>
    </div>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <p className="footer__mark" aria-hidden="true">{SITE.name}</p>
        <div className="footer__inner">
          <div className="footer__brand">
            <img src="img/logo-badge.svg" width={72} height={72} alt="" />
            <div>
              <strong>{SITE.name}</strong>
              <span>{SITE.city} · {SITE.area}</span>
            </div>
          </div>
          <nav className="footer__nav" aria-label="Pastki menyu">
            {NAV.map((n) => <a key={n.id} href={`#${n.id}`}>{n.label}</a>)}
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram</a>
            <a href={PHONE_HREF}>{SITE.phone}</a>
          </nav>
          <small>© {new Date().getFullYear()} {SITE.name}</small>
        </div>
      </div>
    </footer>
  );
}

/* ---------- Savatcha ---------- */
// website — botlar uchun yashirin tuzoq; delivery — true bo'lsa, buyurtma address manziliga yetkaziladi
const EMPTY_FORM = { name: '', phone: '', delivery: false, address: '', comment: '', website: '' };
// Buyurtma shu manzilga (server/index.cjs) yuboriladi va Telegram kanaliga tushadi
const ORDER_API = '/api/order';

function buildOrderText(lines, total, form) {
  return [
    `${SITE.name} — yangi buyurtma`,
    ...lines.map((l) => `• ${l.name} × ${l.qty} = ${formatPrice(l.subtotal)}`),
    ...(giftCount(lines) ? [`Sovg'a: ${GIFT} × ${giftCount(lines)}`] : []),
    `Jami: ${formatPrice(total)}`,
    `Ism: ${form.name}`,
    `Telefon: ${form.phone}`,
    form.delivery ? `Yetkazib berish: ${form.address}` : 'Olib ketadi',
    ...(form.comment ? [`Izoh: ${form.comment}`] : []),
  ].join('\n');
}

function CartDrawer({ open, onClose, cart }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [status, setStatus] = useState(null); // null | 'sending' | 'sent' | 'copied' | 'manual'
  const [error, setError] = useState('');
  const [orderText, setOrderText] = useState('');
  const closeRef = useRef(null);
  const panelRef = useRef(null);
  const resultRef = useRef(null);

  useLockBody(open);

  useEffect(() => {
    if (!open) return undefined;
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    if (!reducedMotion() && panelRef.current) {
      animate(panelRef.current.querySelectorAll('.drawer__lines li'), {
        opacity: [0, 1],
        translateX: [28, 0],
        duration: 700,
        delay: stagger(60, { start: 120 }),
        ease: 'outExpo',
      });
    }
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (status && resultRef.current && !reducedMotion()) {
      animate(resultRef.current, { opacity: [0, 1], translateY: [18, 0], duration: 700, ease: 'outExpo' });
    }
  }, [status]);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (status === 'sending') return;
    setError('');
    setStatus('sending');
    const text = buildOrderText(cart.lines, cart.total, form);
    setOrderText(text);
    try {
      const res = await fetch(ORDER_API, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...form,
          items: cart.lines.map((l) => ({ id: l.key, name: l.name, qty: l.qty, price: l.price })),
        }),
        signal: AbortSignal.timeout(12000),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setStatus('sent');
        cart.clear();
        return;
      }
      if (res.status === 400 || res.status === 429) {
        setError(data.error || '');
        setStatus(null);
        return;
      }
      throw new Error('server');
    } catch {
      // Server ishlamasa — eski usul: matnni nusxalab, qo'ng'iroq yoki Instagram orqali yuborish
      try {
        await navigator.clipboard.writeText(text);
        setStatus('copied');
      } catch {
        setStatus('manual');
      }
    }
  };

  const reset = () => { cart.clear(); setForm(EMPTY_FORM); setStatus(null); setError(''); };

  const isEmpty = cart.lines.length === 0;

  return (
    <div className={`drawer${open ? ' is-open' : ''}`} aria-hidden={!open}>
      <div className="drawer__shade" onClick={onClose} />
      <aside ref={panelRef} className="drawer__panel" role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <div className="drawer__head">
          <h2 id="cart-title">Savatcha</h2>
          <button ref={closeRef} className="drawer__close" onClick={onClose} aria-label="Yopish">×</button>
        </div>

        {status === 'sent' ? (
          <div ref={resultRef} className="drawer__empty drawer__sent" role="status">
            <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26" fill="none" stroke="#f2b632" strokeWidth="3" /><path d="M16 29l8 8 16-18" fill="none" stroke="#f2b632" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <h3>Buyurtmangiz qabul qilindi!</h3>
            <p>Tez orada siz bilan bog'lanamiz. Shoshilinch bo'lsa: {SITE.phone}</p>
            <button className="btn btn--ghost" onClick={() => { reset(); onClose(); }}>Yopish</button>
          </div>
        ) : isEmpty ? (
          <div className="drawer__empty">
            <p>Savatcha hozircha bo'sh.</p>
            <a className="btn btn--ghost" href="#menyu" onClick={onClose}>Menuga o'tish</a>
          </div>
        ) : (
          <>
            <ul className="drawer__lines">
              {cart.lines.map((l) => (
                <li key={l.key}>
                  <div>
                    <strong>{l.name}</strong>
                    <span>{formatPrice(l.subtotal)}</span>
                  </div>
                  <QuantityControl qty={l.qty} name={l.name} onAdd={() => cart.add(l.key)} onRemove={() => cart.remove(l.key)} />
                </li>
              ))}
              {cart.gifts > 0 && (
                <li className="drawer__gift">
                  <div>
                    <strong>🎁 {GIFT} × {cart.gifts}</strong>
                    <span>Sovg'a — har 1 kg shashlikka bittadan</span>
                  </div>
                  <b>0 so'm</b>
                </li>
              )}
            </ul>

            <div className="drawer__total">
              <span>Jami</span>
              <strong>{formatPrice(cart.total)}</strong>
            </div>

            <form className="drawer__form" onSubmit={submit}>
              <label>
                Ismingiz
                <input required value={form.name} onChange={update('name')} autoComplete="name" />
              </label>
              <label>
                Telefon
                <input required type="tel" value={form.phone} onChange={update('phone')} autoComplete="tel" placeholder="+998" />
              </label>
              <div className="ship" role="group" aria-label="Qanday olasiz">
                <button type="button" className="ship__btn" aria-pressed={!form.delivery} onClick={() => setForm((f) => ({ ...f, delivery: false }))}>
                  Olib ketaman
                </button>
                <button type="button" className="ship__btn" aria-pressed={form.delivery} onClick={() => setForm((f) => ({ ...f, delivery: true }))}>
                  Yetkazib bering
                </button>
              </div>
              {form.delivery && (
                <label>
                  Yetkazib berish manzili
                  <textarea
                    required
                    rows={3}
                    value={form.address}
                    onChange={update('address')}
                    maxLength={200}
                    autoComplete="street-address"
                    placeholder="Mahalla, ko'cha, uy raqami, mo'ljal"
                  />
                </label>
              )}
              <label>
                Izoh (ixtiyoriy)
                <input value={form.comment} onChange={update('comment')} maxLength={300} placeholder="Masalan: achchiq bo'lmasin" />
              </label>
              <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={form.website} onChange={update('website')} />
              {error && <p className="form__error" role="alert">{error}</p>}
              <button className="btn btn--block" type="submit" disabled={status === 'sending'}>
                {status === 'sending' ? 'Yuborilmoqda…' : 'Buyurtma berish'}
              </button>
            </form>

            {status && (
              <div ref={resultRef} className="drawer__result" role="status">
                <p>
                  {status === 'copied'
                    ? "Hozir buyurtmani avtomatik yuborib bo'lmadi. Matn nusxalandi — uni Instagram direct'ga yuboring yoki qo'ng'iroq qiling:"
                    : "Hozir buyurtmani avtomatik yuborib bo'lmadi. Matnni belgilab nusxalang va Instagram direct'ga yuboring yoki qo'ng'iroq qiling:"}
                </p>
                <pre>{orderText}</pre>
                <a className="btn btn--block" href={PHONE_HREF}>Qo'ng'iroq qilish: {SITE.phone}</a>
                <a className="btn btn--ghost btn--block" href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
                  Instagramda @{SITE.instagram}
                </a>
                <button className="link-btn" onClick={reset}>
                  Savatchani tozalash
                </button>
              </div>
            )}
          </>
        )}
        <p className="note">Savol bo'lsa: {SITE.phone}</p>
      </aside>
    </div>
  );
}

/* ====================================================================
   UTLUBLAR (animejs.com ruhida: qora fon, yirik sarlavhalar, mono "cmd" chip, rangli nuqtalar to'ri)
   ==================================================================== */
const CSS = `@import url('https://fonts.googleapis.com/css2?family=Unbounded:wght@600;800&family=Manrope:wght@400;500;600;700&family=JetBrains+Mono:wght@500&display=swap');

:root {
  color-scheme: dark;
  --bg: #0b0907;
  --bg2: #110d0a;
  --surface: #171210;
  --line: rgb(255 236 210 / 9%);
  --line2: rgb(255 236 210 / 18%);
  --ink: #f6ecdc;
  --muted: #a8977f;
  --gold: #f2b632;
  --gold-dark: #d99a14;
  --ember: #ff5a36;
  --blue: #3f8cff;
  --radius: 22px;
  --font-display: 'Unbounded', 'Manrope', system-ui, sans-serif;
  --font-body: 'Manrope', system-ui, -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace;
}

*, *::before, *::after { box-sizing: border-box; min-width: 0; }
html { scroll-behavior: smooth; scroll-padding-top: 84px; background: var(--bg); }
body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.6 var(--font-body); -webkit-font-smoothing: antialiased; overflow-x: clip; }
h1, h2, h3 { font-family: var(--font-display); line-height: 1.05; margin: 0; }
a { color: inherit; }
svg { display: block; max-width: 100%; }
:focus-visible { outline: 3px solid var(--gold); outline-offset: 3px; border-radius: 8px; }

.container { width: 100%; max-width: 1240px; margin-inline: auto; padding-inline: 20px; }
.section { padding-block: clamp(64px, 9vw, 120px); }
.section__head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.section__title { font-size: clamp(32px, 5vw, 56px); font-weight: 800; letter-spacing: -.02em; margin-bottom: 10px; }
.note { font-size: 13px; color: var(--muted); margin: 0; }

/* Buttons */
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 10px;
  min-height: 52px; padding: 0 28px; border: 0; border-radius: 999px;
  background: var(--gold); color: #1a0e08; font: 700 16px var(--font-body); text-decoration: none; cursor: pointer;
  transition: background .2s, box-shadow .2s;
}
.btn:hover { background: #ffc94d; box-shadow: 0 0 0 6px rgb(242 182 50 / 16%); }
.btn--sm { min-height: 42px; padding: 0 16px; font-size: 15px; }
.btn--ghost { background: transparent; color: var(--ink); box-shadow: inset 0 0 0 2px var(--line2); }
.btn--ghost:hover { background: rgb(255 236 210 / 6%); box-shadow: inset 0 0 0 2px var(--gold); }
.btn--block { width: 100%; }
.badge { display: inline-grid; place-items: center; min-width: 24px; height: 24px; padding: 0 6px; border-radius: 999px; background: #1a0e08; color: var(--gold); font-size: 13px; }
.link-btn { background: none; border: 0; color: var(--muted); text-decoration: underline; cursor: pointer; font: inherit; padding: 8px 0; }
.cmd {
  display: inline-flex; align-items: center; gap: 12px; min-height: 52px; padding: 0 20px; border-radius: 14px;
  background: var(--surface); box-shadow: inset 0 0 0 1px var(--line2); text-decoration: none; transition: box-shadow .2s;
}
.cmd:hover { box-shadow: inset 0 0 0 1px var(--gold); }
.cmd span { font-size: 13px; color: var(--muted); }
.cmd code { font: 500 16px var(--font-mono); color: var(--gold); }

/* Header */
.header { position: sticky; top: 0; z-index: 10; background: rgb(11 9 7 / 82%); backdrop-filter: blur(14px); border-bottom: 1px solid var(--line); }
.header--scrolled { border-bottom-color: var(--line2); }
.header__inner { display: flex; align-items: center; gap: 24px; min-height: 68px; }
.header__logo { display: flex; align-items: center; gap: 10px; text-decoration: none; font: 800 18px var(--font-display); white-space: nowrap; }
@media (max-width: 480px) { .header__inner { gap: 12px; } .header__logo { font-size: 15px; gap: 8px; } }
.header__nav { display: flex; align-items: center; gap: 26px; margin-left: auto; }
.header__nav a { text-decoration: none; font-weight: 600; padding-block: 10px; color: var(--muted); transition: color .2s; }
.header__nav a:hover { color: var(--ink); }
.header__nav .header__phone { color: var(--gold); font: 500 15px var(--font-mono); }
.header__actions { display: flex; align-items: center; gap: 8px; }
.burger { display: none; width: 44px; height: 44px; border: 0; background: transparent; cursor: pointer; padding: 12px 10px; flex-direction: column; justify-content: space-between; }
.burger span { display: block; height: 2px; background: var(--ink); border-radius: 2px; }
@media (max-width: 1040px) {
  .header__actions { margin-left: auto; }
  .burger { display: flex; }
  .header__nav { position: absolute; inset: 68px 0 auto; flex-direction: column; align-items: stretch; gap: 0; background: var(--bg); padding: 8px 20px 20px; border-bottom: 1px solid var(--line2); display: none; }
  .header__nav.is-open { display: flex; }
  .header__nav a { padding: 14px 0; border-bottom: 1px solid var(--line); }
}

/* Hero */
.hero { position: relative; overflow: hidden; padding-block: clamp(40px, 6vw, 84px) clamp(56px, 8vw, 104px); background: radial-gradient(900px 500px at 85% 0%, rgb(255 90 54 / 14%), transparent 70%), var(--bg); }
.hero__inner { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: clamp(32px, 5vw, 64px); align-items: center; }
.hero__kicker { margin: 0 0 18px; font-weight: 600; color: var(--gold); }
.hero__title { font-size: clamp(36px, 5.6vw, 78px); font-weight: 800; letter-spacing: -.03em; color: #fff4e0; }
.hero__title .w { display: inline-block; padding-bottom: .16em; margin-bottom: -.16em; }
.hero__title .c { display: inline-block; }
.hero__lead { font-size: 18px; color: #d8c7ad; max-width: 33em; margin: 26px 0 32px; }
.hero__cta { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
.hero__stats { display: flex; flex-wrap: wrap; gap: 14px 40px; margin: 44px 0 0; }
.hero__stats dt { font: 800 clamp(28px, 3.4vw, 40px) var(--font-display); color: #fff4e0; }
.hero__stats dd { margin: 4px 0 0; font-size: 14px; color: var(--muted); max-width: 12em; }

.hero__kicker { display: inline-flex; align-items: center; gap: 10px; padding: 7px 14px 7px 12px; border-radius: 999px; background: rgb(242 182 50 / 8%); box-shadow: inset 0 0 0 1px rgb(242 182 50 / 22%); font-size: 14px; }
.live-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--ember); box-shadow: 0 0 0 0 rgb(255 90 54 / 60%); animation: ping 2s infinite; }
@keyframes ping { 70% { box-shadow: 0 0 0 10px rgb(255 90 54 / 0%); } 100% { box-shadow: 0 0 0 0 rgb(255 90 54 / 0%); } }
.hero__perks { list-style: none; display: flex; flex-wrap: wrap; gap: 10px 22px; margin: 28px 0 0; padding: 0; }
.hero__perks li { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; font-size: 15px; color: #e6d6bd; }
.hero__perks svg { color: var(--gold); flex: none; }
.btn--lg { min-height: 58px; padding: 0 32px; font-size: 17px; box-shadow: 0 14px 40px -12px rgb(242 182 50 / 55%); }

.hero__visual { position: relative; width: 100%; max-width: 580px; aspect-ratio: 1 / 1; justify-self: end; }
.hero__visual::before { content: ''; position: absolute; inset: 12%; border-radius: 50%; background: radial-gradient(closest-side, rgb(255 140 46 / 38%), transparent); filter: blur(30px); }
.hero__bob { position: absolute; }
.hero__bob--main { inset: 8% 16% 12% 0; }
.hero__bob--b { width: 40%; aspect-ratio: 1; top: 0; right: 0; }
.hero__bob--c { width: 42%; aspect-ratio: 1; right: 2%; bottom: 0; }
.hero__shot { position: relative; width: 100%; height: 100%; margin: 0; border-radius: 28px; overflow: hidden; background: #140c07; box-shadow: 0 0 0 1px var(--line2), 0 40px 80px -30px rgb(0 0 0 / 85%); }
.hero__bob--b .hero__shot, .hero__bob--c .hero__shot { border-radius: 22px; box-shadow: 0 0 0 4px var(--bg), 0 0 0 5px var(--line2), 0 30px 60px -20px rgb(0 0 0 / 85%); }
.hero__shot button { display: block; width: 100%; height: 100%; padding: 0; border: 0; background: none; cursor: pointer; }
.hero__shot img { display: block; width: 100%; height: 100%; object-fit: cover; transform: scale(1.55); transform-origin: 50% 97%; transition: transform .9s cubic-bezier(.16, 1, .3, 1); }
.hero__shot:hover img { transform: scale(1.58); }
.hero__shot figcaption { position: absolute; inset: auto 0 0 0; display: flex; align-items: flex-end; justify-content: space-between; gap: 8px; padding: 40px 18px 16px; background: linear-gradient(transparent, rgb(8 5 3 / 88%)); pointer-events: none; }
.hero__shot figcaption span { font: 700 15px var(--font-display); color: #fff4e0; line-height: 1.2; }
.hero__shot figcaption b { flex: none; padding: 5px 10px; border-radius: 999px; background: var(--gold); color: #1a0e08; font-size: 13px; }
.hero__bob--b figcaption, .hero__bob--c figcaption { padding: 28px 12px 10px; }
.hero__bob--b figcaption span, .hero__bob--c figcaption span { font-size: 13px; }
.hero__bob--b figcaption b, .hero__bob--c figcaption b { font-size: 11px; padding: 4px 8px; }
.hero__seal { position: absolute; left: -5%; top: 0; width: 24%; aspect-ratio: 1; display: grid; place-items: center; border-radius: 50%; background: var(--gold); color: #1a0e08; box-shadow: 0 20px 40px -12px rgb(0 0 0 / 70%); }
.hero__seal svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.hero__seal text { font: 800 10.5px var(--font-display); letter-spacing: .14em; fill: #1a0e08; }
.hero__seal img { width: 34%; }
@media (max-width: 900px) {
  .hero__inner { grid-template-columns: minmax(0, 1fr); }
  .hero__visual { justify-self: center; max-width: 520px; }
}
@media (max-width: 600px) {
  .hero__bob--b figcaption b, .hero__bob--c figcaption b { display: none; }
}

/* Eyebrow */
.eyebrow { margin: 0 0 12px; font: 500 13px var(--font-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--gold); }

/* Steps */
.steps { padding-block: clamp(56px, 8vw, 104px) clamp(24px, 4vw, 40px); }
.steps__grid { list-style: none; margin: 36px 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; counter-reset: s; }
.step { position: relative; padding: 28px 26px 30px; border-radius: var(--radius); background: linear-gradient(160deg, #1d1611, var(--surface) 60%); border: 1px solid var(--line); overflow: hidden; }
.step::after { content: ''; position: absolute; right: -40px; top: -40px; width: 140px; height: 140px; border-radius: 50%; background: radial-gradient(closest-side, rgb(242 182 50 / 14%), transparent); }
.step__n { display: inline-grid; place-items: center; width: 48px; height: 48px; margin-bottom: 22px; border-radius: 14px; background: var(--gold); color: #1a0e08; font: 800 17px var(--font-display); }
.step h3 { font-size: 21px; margin-bottom: 10px; line-height: 1.2; }
.step p { margin: 0; color: #cdbca3; }
@media (max-width: 820px) { .steps__grid { grid-template-columns: minmax(0, 1fr); } }

/* Order band */
.band { position: relative; overflow: hidden; padding-block: clamp(72px, 10vw, 128px); text-align: center; background: radial-gradient(700px 360px at 50% 120%, rgb(255 90 54 / 28%), transparent 70%), radial-gradient(600px 300px at 50% -20%, rgb(242 182 50 / 16%), transparent 70%), var(--bg2); border-top: 1px solid var(--line); }
.band__inner { display: grid; justify-items: center; }
.band__title { font-size: clamp(34px, 6vw, 72px); font-weight: 800; letter-spacing: -.03em; color: #fff4e0; max-width: 14em; }
.band__lead { max-width: 34em; margin: 20px 0 32px; font-size: 18px; color: #d8c7ad; }
.band__cta { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; }

/* Mobile order bar */
.mbar { display: none; }
@media (max-width: 700px) {
  .mbar { position: fixed; z-index: 40; left: 12px; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom)); display: flex; gap: 10px; padding: 8px; border-radius: 999px; background: rgb(23 18 16 / 92%); backdrop-filter: blur(14px); box-shadow: 0 0 0 1px var(--line2), 0 20px 40px -10px rgb(0 0 0 / 80%); }
  .mbar__call { flex: none; display: grid; place-items: center; width: 52px; height: 52px; border-radius: 50%; background: #2a211a; color: var(--gold); }
  .mbar__order { flex: 1; min-height: 52px; padding: 0 16px; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .footer { padding-bottom: 110px; }
}

/* Marquee */
.marquee { overflow: hidden; border-block: 1px solid var(--line); background: var(--bg2); padding-block: 18px; }
.marquee__track { display: flex; width: max-content; will-change: transform; }
.marquee__group { display: flex; list-style: none; margin: 0; padding: 0; }
.marquee__group li { display: flex; align-items: center; gap: 16px; padding-right: 36px; font: 700 20px var(--font-display); white-space: nowrap; color: var(--ink); }
.marquee__group li svg { color: var(--gold); flex: none; }
.marquee__group li:nth-child(3n+2) svg { color: var(--ember); }
.marquee__group li:nth-child(3n) svg { color: var(--blue); }

/* Menu */
.tabs { display: flex; flex-wrap: wrap; gap: 8px; margin: 28px 0 32px; }
.tabs__btn { min-height: 46px; padding: 0 22px; border-radius: 999px; border: 0; box-shadow: inset 0 0 0 1px var(--line2); background: transparent; color: var(--ink); font: 600 15px var(--font-body); cursor: pointer; transition: background .2s, color .2s, box-shadow .2s; }
.tabs__btn:hover { box-shadow: inset 0 0 0 1px var(--gold); }
.tabs__btn[aria-pressed='true'] { background: var(--gold); color: #1a0e08; box-shadow: none; }

.menu-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 16px; }
.extras { margin-top: 40px; }
.extras__title { font-size: 24px; margin-bottom: 16px; }
.extras__list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 12px; }
.extra { display: flex; align-items: center; gap: 12px; min-height: 76px; padding: 14px 14px 14px 22px; border-radius: 18px; background: var(--surface); border: 1px solid var(--line); transition: border-color .25s; }
.extra:hover { border-color: var(--line2); }
.extra--active { border-color: var(--gold); }
.extra__info { flex: 1; display: grid; gap: 4px; }
.extra .qty { flex: none; }
.extra__name { font: 700 17px var(--font-display); color: #fff4e0; line-height: 1.2; }
.extra__price { font: 800 15px var(--font-display); color: var(--gold); white-space: nowrap; }
.card { display: flex; flex-direction: column; overflow: hidden; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); transition: border-color .25s, background .25s, transform .35s cubic-bezier(.16, 1, .3, 1), box-shadow .35s; }
.card:hover { border-color: var(--line2); background: #1c1612; box-shadow: 0 30px 60px -30px rgb(0 0 0 / 90%); }
.card--active { border-color: var(--gold); }
.card__media { position: relative; display: block; width: 100%; aspect-ratio: 16 / 10; overflow: hidden; background: #140c07; }
.card__media img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: 50% 88%; transform: scale(1.04); transition: transform .8s cubic-bezier(.16, 1, .3, 1); }
.card:hover .card__media img { transform: scale(1.12); }
.card__media::after { content: ''; position: absolute; inset: 0; background: linear-gradient(transparent 55%, rgb(23 18 16 / 70%)); pointer-events: none; }
.card__tag, .card__qty { position: absolute; z-index: 1; top: 12px; padding: 5px 11px; border-radius: 999px; font: 700 12px var(--font-body); }
.card__tag { left: 12px; background: var(--ember); color: #fff; }
.card__qty { right: 12px; background: var(--gold); color: #1a0e08; }
.card__body { flex: 1; display: flex; flex-direction: column; gap: 8px; padding: 20px 22px 22px; }
.card--off { display: none; }
.card__cat { font-size: 13px; color: var(--muted); }
.card__title { font-size: 19px; font-weight: 600; }
.card__desc { flex: 1; margin: 0; color: #c9b8a0; font-size: 15px; }
.card__prices { display: grid; margin-top: 8px; }
.card__row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 10px; min-height: 64px; padding-block: 8px; border-top: 1px solid var(--line); }
.card__row .qty { margin-left: auto; }
.card__pp { display: grid; gap: 1px; }
.card__gift { margin-top: 2px; font: 700 12px var(--font-body); color: #7fd39a; }
.drawer__gift b { font: 800 14px var(--font-display); color: #7fd39a; white-space: nowrap; }
.card__unit { font: 500 13px var(--font-mono); color: var(--muted); white-space: nowrap; }
.card__price { font: 800 17px var(--font-display); color: var(--gold); white-space: nowrap; }
.card__tag--order { background: var(--blue); }
.card__media--empty { background: radial-gradient(120% 90% at 50% 0%, rgb(242 182 50 / 22%), transparent 60%), linear-gradient(160deg, #2a1a0f, #140c07); }
.card__ph { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 12px; text-align: center; padding: 16px; }
.card__ph img { width: 64px; height: 64px; object-fit: contain; transform: none; opacity: .9; }
.card__ph span { font: 800 18px var(--font-display); color: #fff4e0; letter-spacing: -.01em; }

.qty { display: flex; align-items: center; gap: 6px; }
.qty__btn { width: 44px; height: 44px; border: 0; border-radius: 50%; cursor: pointer; background: var(--gold); color: #1a0e08; font: 700 22px var(--font-body); transition: background .2s; }
.qty__btn:hover { background: #ffc94d; }
.qty__btn--minus { background: #2a211a; color: var(--ink); }
.qty__btn--minus:hover { background: #352a21; }
.qty__value { min-width: 26px; text-align: center; font-weight: 700; }

/* Features */
.features { position: relative; overflow: hidden; background: var(--bg2); border-block: 1px solid var(--line); }
.features { padding-bottom: clamp(120px, 14vw, 180px); }
.features__wave { position: absolute; inset: auto 0 0 0; width: 100%; height: 130px; pointer-events: none; opacity: .6; }
.features__wave path { fill: none; stroke: var(--ember); stroke-width: 3; stroke-linecap: round; }
.features .container { position: relative; }
.features__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 36px; margin-top: 40px; }
.features__item { padding-top: 22px; border-top: 1px solid var(--line2); }
.features__item h3 { font-size: 20px; color: var(--gold); margin-bottom: 12px; line-height: 1.2; }
.features__item p { margin: 0; color: #d3c2a8; }

/* Contact */
.contact__inner { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: clamp(28px, 4vw, 56px); align-items: stretch; }
.contact__list { display: grid; margin: 24px 0 30px; }
.contact__list div { padding: 14px 0; border-bottom: 1px solid var(--line); }
.contact__list dt { font-size: 14px; color: var(--muted); }
.contact__list dd { margin: 2px 0 0; font-size: 19px; font-weight: 700; }
.contact__list a { text-decoration: none; }
.contact__list a:hover { color: var(--gold); }
.contact__buttons { display: flex; flex-wrap: wrap; gap: 12px; }
.contact__card { align-self: center; display: grid; gap: 14px; padding: clamp(26px, 3.4vw, 40px); border-radius: 28px; background: radial-gradient(420px 240px at 100% 0%, rgb(242 182 50 / 16%), transparent 70%), var(--surface); border: 1px solid var(--line2); }
.contact__card .eyebrow { margin: 0; }
.contact__card h3 { font-size: clamp(24px, 2.6vw, 32px); line-height: 1.15; }
.contact__card > p { margin: 0; color: #d3c2a8; }
.contact__ticks { list-style: none; margin: 4px 0 8px; padding: 0; display: grid; gap: 10px; }
.contact__ticks li { position: relative; padding-left: 30px; font-weight: 600; }
.contact__ticks li::before { content: ''; position: absolute; left: 0; top: 3px; width: 20px; height: 20px; border-radius: 50%; background: var(--gold) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231a0e08' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 12.5l4 4L18 8'/%3E%3C/svg%3E") center / 14px no-repeat; }
@media (max-width: 860px) { .contact__inner { grid-template-columns: minmax(0, 1fr); } }

/* Footer */
.footer { background: #070504; padding-block: 56px 36px; color: var(--muted); overflow: hidden; }
.footer__mark { margin: 0 0 32px; font: 800 clamp(36px, 9.4vw, 124px) var(--font-display); letter-spacing: -.04em; line-height: .95; color: #15100c; white-space: nowrap; user-select: none; }
.footer__inner { display: flex; align-items: center; justify-content: space-between; gap: 24px; flex-wrap: wrap; }
.header__wordmark { display: block; height: 58px; width: auto; }
@media (max-width: 600px) { .header__wordmark { height: 46px; } }
.footer__brand { display: flex; align-items: center; gap: 12px; }
.footer__brand strong { display: block; color: #fff4e0; font-family: var(--font-display); }
.footer__brand span { font-size: 14px; }
.footer__nav { display: flex; flex-wrap: wrap; gap: 8px 22px; }
.footer__nav a { text-decoration: none; padding-block: 8px; }
.footer__nav a:hover { color: var(--gold); }

/* Cart drawer */
.drawer { position: fixed; inset: 0; z-index: 50; pointer-events: none; visibility: hidden; transition: visibility 0s .3s; }
.drawer.is-open { pointer-events: auto; visibility: visible; transition-delay: 0s; }
.drawer__shade { position: absolute; inset: 0; background: rgb(0 0 0 / 62%); opacity: 0; transition: opacity .3s; }
.drawer__panel { position: absolute; top: 0; right: 0; bottom: 0; width: min(440px, 100%); display: flex; flex-direction: column; gap: 18px; padding: 24px; overflow-y: auto; background: var(--bg2); border-left: 1px solid var(--line2); transform: translateX(100%); transition: transform .35s cubic-bezier(.16, 1, .3, 1); }
.drawer.is-open .drawer__shade { opacity: 1; }
.drawer.is-open .drawer__panel { transform: none; }
.drawer__head { display: flex; align-items: center; justify-content: space-between; }
.drawer__head h2 { font-size: 24px; }
.drawer__close { width: 44px; height: 44px; border: 0; border-radius: 50%; background: #2a211a; color: var(--ink); font-size: 24px; cursor: pointer; }
.drawer__empty { display: grid; gap: 16px; justify-items: start; padding: 24px 0; color: var(--muted); }
.drawer__lines { list-style: none; margin: 0; padding: 0; }
.drawer__lines li { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--line); }
.drawer__lines strong { display: block; font-size: 15px; }
.drawer__lines span { font-size: 14px; color: var(--muted); }
.drawer__total { display: flex; justify-content: space-between; align-items: baseline; font: 800 22px var(--font-display); }
.drawer__total strong { color: var(--gold); }
.drawer__form { display: grid; gap: 14px; }
.drawer__form label { display: grid; gap: 6px; font-size: 14px; font-weight: 600; }
.drawer__form input { min-height: 48px; padding: 0 14px; border-radius: 12px; border: 1px solid var(--line2); background: var(--surface); color: var(--ink); font: 16px var(--font-body); }
.drawer__form textarea { padding: 12px 14px; border-radius: 12px; border: 1px solid var(--line2); background: var(--surface); color: var(--ink); font: 16px/1.4 var(--font-body); resize: vertical; min-height: 84px; }
.drawer__form textarea:focus { border-color: var(--gold); outline: none; box-shadow: 0 0 0 4px rgb(242 182 50 / 16%); }
.ship { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding: 5px; border-radius: 16px; background: var(--surface); box-shadow: inset 0 0 0 1px var(--line2); }
.ship__btn { min-height: 44px; border: 0; border-radius: 12px; background: transparent; color: var(--muted); font: 700 15px var(--font-body); cursor: pointer; transition: background .2s, color .2s; }
.ship__btn:hover { color: var(--ink); }
.ship__btn[aria-pressed="true"] { background: var(--gold); color: #1a0e08; }
.drawer__form input:focus { border-color: var(--gold); outline: none; box-shadow: 0 0 0 4px rgb(242 182 50 / 16%); }
.drawer__result { display: grid; gap: 12px; padding: 16px; border-radius: 16px; background: var(--surface); border: 1px dashed var(--line2); }
.drawer__result p { margin: 0; font-weight: 600; }
.drawer__result pre { margin: 0; white-space: pre-wrap; font: 13px/1.6 var(--font-mono); color: #c9b8a0; user-select: all; }

/* Menu card: tarkib */
.card__ing { margin: 2px 0 0; font-size: 13px; line-height: 1.5; color: var(--muted); }
.card__ing b { color: #d8c7ad; font-weight: 600; }
.card__more { align-self: flex-start; background: none; border: 0; padding: 6px 0; color: var(--gold); font: 600 14px var(--font-body); cursor: pointer; }
.card__more:hover { text-decoration: underline; }

/* Tarkib bo'limi: sticky sahna + scroll */
/* Tarkib bo'limi: tab + o'q tugmalari */
.tarkib { scroll-margin-top: 68px; }
.tarkib__head { margin-bottom: 28px; }
.tarkib__head .note { max-width: 46em; }
.show__tools { display: grid; gap: 18px; }
.search { display: flex; align-items: center; gap: 12px; max-width: 520px; min-height: 52px; padding: 0 8px 0 18px; border-radius: 999px; background: var(--surface); box-shadow: inset 0 0 0 1px var(--line2); color: var(--muted); transition: box-shadow .25s; }
.search:focus-within { box-shadow: inset 0 0 0 2px var(--gold); color: var(--gold); }
.search svg { flex: none; }
.search input { flex: 1; min-width: 0; height: 50px; border: 0; outline: 0; background: transparent; color: var(--ink); font: 500 16px var(--font-body); }
.search input::placeholder { color: var(--muted); }
.search input::-webkit-search-cancel-button { display: none; }
.search__clear { width: 38px; height: 38px; border: 0; border-radius: 50%; background: transparent; color: var(--ink); font-size: 24px; line-height: 1; cursor: pointer; }
.search__clear:hover { background: rgb(255 255 255 / 10%); }
.show__group + .show__group { margin-top: 16px; }
.show__grouptitle { margin: 0 0 8px; font: 500 13px var(--font-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--gold); }
.show__empty { margin: 8px 0 0; color: var(--muted); }
.show__tabs { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; padding: 2px 2px 6px; margin-inline: -2px; }
.show__tabs::-webkit-scrollbar { display: none; }
.show__tab { flex: none; min-height: 44px; padding: 0 18px; border-radius: 999px; border: 0; background: transparent; box-shadow: inset 0 0 0 1px var(--line2); color: var(--muted); font: 600 14px var(--font-body); cursor: pointer; transition: background .25s, color .25s, box-shadow .25s; }
.show__tab:hover { color: var(--ink); box-shadow: inset 0 0 0 1px var(--gold); }
.show__tab:focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }
.show__tab[aria-selected='true'] { background: var(--gold); color: #1a0e08; box-shadow: none; }

.dish { margin-top: 28px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: clamp(24px, 4vw, 64px); align-items: center; }
.dish__info { min-width: 0; }
.dish__cat { margin: 0 0 10px; font-size: 14px; color: var(--gold); }
.dish__name { font-size: clamp(28px, 3.8vw, 52px); font-weight: 800; letter-spacing: -.02em; margin-bottom: 14px; }
.dish__desc { margin: 0 0 22px; color: #d3c2a8; font-size: 17px; max-width: 28em; }
.dish__label { margin: 0 0 10px; font-size: 14px; color: var(--muted); }
.dish__pills { list-style: none; margin: 0 0 26px; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
.pill { display: inline-flex; align-items: center; gap: 10px; padding: 9px 16px 9px 12px; border-radius: 999px; background: var(--surface); box-shadow: inset 0 0 0 1px var(--line2); font-weight: 600; font-size: 15px; }
.pill i { width: 14px; height: 14px; border-radius: 50%; flex: none; box-shadow: 0 0 0 2px rgb(255 255 255 / 12%); }
.dish__buy { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
.dish__buy strong { font: 800 22px var(--font-display); color: var(--gold); }

.dish__media { position: relative; width: 100%; max-width: 560px; justify-self: end; }
.photos { position: relative; aspect-ratio: 1 / 1; border-radius: 28px; overflow: hidden; background: #140c07; border: 1px solid var(--line2); isolation: isolate; }
.photo { position: absolute; inset: 0; margin: 0; z-index: 0; clip-path: inset(0 0 0 100%); }
.photos[data-dir='prev'] .photo { clip-path: inset(0 100% 0 0); }
.photos .photo.is-prev { z-index: 1; clip-path: inset(0); }
.photos .photo.is-on { z-index: 2; clip-path: inset(0); transition: clip-path .8s cubic-bezier(.77, 0, .18, 1); }
.photo img { width: 100%; height: 100%; object-fit: contain; display: block; transform: scale(1.14); transition: transform 1.2s cubic-bezier(.16, 1, .3, 1); }
.photo.is-on img { transform: scale(1); }
.photo.is-prev img { transform: scale(1.05); transition-duration: .8s; }
.photos__credit { position: absolute; left: 18px; bottom: 12px; z-index: 4; font-size: 11px; color: rgb(255 255 255 / 62%); text-decoration: none; }
.photos__credit:hover { color: #fff; text-decoration: underline; }
.photos__nav { position: absolute; top: 50%; z-index: 5; width: 48px; height: 48px; margin-top: -24px; display: grid; place-items: center; border: 0; border-radius: 50%; background: rgb(11 9 7 / 62%); color: #fff; box-shadow: inset 0 0 0 1px rgb(255 255 255 / 22%); backdrop-filter: blur(6px); cursor: pointer; transition: background .25s, color .25s, transform .25s; }
.photos__nav:hover { background: var(--gold); color: #1a0e08; transform: scale(1.08); }
.photos__nav:focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }
.photos__nav--prev { left: 12px; }
.photos__nav--next { right: 12px; }
.photos__count { position: absolute; right: 16px; bottom: 12px; z-index: 5; padding: 4px 10px; border-radius: 999px; background: rgb(11 9 7 / 62%); font: 500 12px var(--font-mono); color: #fff; }

@media (max-width: 860px) {
  .dish { grid-template-columns: minmax(0, 1fr); gap: 18px; margin-top: 20px; }
  .dish__media { order: -1; justify-self: center; max-width: min(100%, 460px); }
  .dish__name { font-size: 28px; margin-bottom: 10px; }
  .dish__desc { font-size: 16px; margin-bottom: 16px; }
  .photos__nav { width: 44px; height: 44px; margin-top: -22px; }
}

.hp { position: absolute; left: -9999px; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.form__error { margin: 0; color: #ff8a73; font-size: 14px; }
.btn:disabled { opacity: .6; cursor: progress; }
.drawer__sent { gap: 14px; text-align: center; justify-items: center; }
.drawer__sent h3 { margin: 4px 0 0; font: 800 22px var(--font-display); }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
  html { scroll-behavior: auto; }
}
`;

/* ====================================================================
   APP
   ==================================================================== */
export default function App() {
  const cart = useCart();
  const [cartOpen, setCartOpen] = useState(false);

  return (
    <>
      <style>{CSS}</style>
      <Header cartCount={cart.count} onCartClick={() => setCartOpen(true)} />
      <main>
        <Hero />
        <Marquee />
        <Steps />
        <Menu cart={cart} />
        <Features />
        <Contact />
        <OrderBand cart={cart} onCartClick={() => setCartOpen(true)} />
      </main>
      <Footer />
      <MobileBar cart={cart} onCartClick={() => setCartOpen(true)} />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} cart={cart} />
    </>
  );
}