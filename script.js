(() => {
  'use strict';

  const STORY_DURATION_MS = 25000;
  const RING_CIRCUMFERENCE = 97.4;
  const FREE_SHIPPING_THRESHOLD = 45;
  const SHIPPING_FEE = 5;
  const CART_STORAGE_KEY = 'brewAndBeanCart_v1';

  const ROAST_PROFILES = {
    light: {
      name: 'Solstice Light Roast',
      shortName: 'Solstice · Light',
      pouchLabel: 'SOLSTICE · LIGHT ROAST',
      notes: 'Bergamot · Honey · White Peach',
      origin: 'Yirgacheffe, Ethiopia',
      stageTag: 'Solstice Profile Active',
      meters: {
        acidity: { pct: 82, label: 'Bright' },
        body: { pct: 54, label: 'Silky' },
        sweetness: { pct: 88, label: 'Honeyed' }
      }
    },
    dark: {
      name: 'Nocturne Dark Roast',
      shortName: 'Nocturne · Dark',
      pouchLabel: 'NOCTURNE · DARK ROAST',
      notes: 'Dark Cacao · Hazelnut · Molasses',
      origin: 'Huila, Colombia',
      stageTag: 'Nocturne Profile Active',
      meters: {
        acidity: { pct: 36, label: 'Mellow' },
        body: { pct: 92, label: 'Velvety' },
        sweetness: { pct: 78, label: 'Caramelized' }
      }
    }
  };

  const PACK_PINS = {
    valve: {
      kicker: '01 · ONE-WAY AROMA VALVE',
      text: 'Allows freshly roasted coffee to naturally degas CO₂ while blocking oxygen from entering the pouch.'
    },
    barrier: {
      kicker: '02 · TRIPLE-LAYER BARRIER',
      text: 'Plant-based compostable inner film shields delicate floral and cocoa aromatics from moisture and UV light.'
    },
    stamp: {
      kicker: '03 · FOIL BATCH SEAL',
      text: 'Every bag is embossed with its harvest lot, roast date, and tasting notes for complete transparency.'
    },
    tie: {
      kicker: '04 · RESEALABLE TIN-TIE',
      text: 'Fold-down craft seal keeps your beans crisp from the first morning bloom to the final scoop.'
    }
  };

  const BREW_RECIPES = {
    pourover: {
      dose: '18g',
      yield: '288g',
      temp: '93°C',
      ratio: '1 : 16',
      tag: 'Pour-Over Extraction · 93°C'
    },
    espresso: {
      dose: '18g',
      yield: '36g',
      temp: '93°C',
      ratio: '1 : 2',
      tag: 'Espresso Extraction · 9 Bar'
    }
  };

  const CHAPTER_LABELS = [
    'Intro',
    '01 · Harvest',
    '02 · Roast',
    '03 · Packaging',
    '04 · Brewing',
    '05 · Shop'
  ];

  const NAV_IDS = ['home', 'story', 'roast', 'pack', 'ritual', 'order'];

  // State
  const state = {
    roast: 'light',
    grind: 'WHOLE BEAN',
    weight: '250 G',
    unitPrice: 18,
    qty: 1,
    cart: loadCart()
  };

  // DOM References
  const introCurtain = document.getElementById('introCurtain');
  const cursorHalo = document.getElementById('cursorHalo');
  const topbar = document.getElementById('topbar');
  const progressBar = document.getElementById('progressBar');

  const traveler = document.getElementById('traveler');
  const travelerInner = document.getElementById('travelerInner');
  const travelerShadow = document.getElementById('travelerShadow');
  const pouchSheen = document.getElementById('pouchSheen');
  const pouchRoastName = document.getElementById('pouchRoastName');
  const pouchNotes = document.getElementById('pouchNotes');
  const pouchGrind = document.getElementById('pouchGrind');
  const pouchWeight = document.getElementById('pouchWeight');

  const anchors = Array.from(document.querySelectorAll('.product-anchor'));
  const sections = Array.from(document.querySelectorAll('[data-section]'));
  const railDots = Array.from(document.querySelectorAll('.rail-dot'));
  const navLinks = Array.from(document.querySelectorAll('#primaryNav a'));
  const parallaxBeans = Array.from(document.querySelectorAll('[data-parallax]'));
  const sceneRoastCard = document.querySelector('.scene-roast');

  const playStoryBtn = document.getElementById('playStoryBtn');
  const heroPlayBtn = document.getElementById('heroPlayBtn');
  const playGlyph = document.getElementById('playGlyph');
  const playText = document.getElementById('playText');
  const playRingProgress = document.getElementById('playRingProgress');
  const playerChapter = document.getElementById('playerChapter');

  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');

  // Cart & Checkout DOM
  const cartTriggerBtn = document.getElementById('cartTriggerBtn');
  const cartCountEl = document.getElementById('cartCount');
  const cartBackdrop = document.getElementById('cartBackdrop');
  const cartDrawer = document.getElementById('cartDrawer');
  const closeCartBtn = document.getElementById('closeCartBtn');
  const cartItemsView = document.getElementById('cartItemsView');
  const checkoutView = document.getElementById('checkoutView');
  const checkoutSuccessView = document.getElementById('checkoutSuccessView');
  const cartFooter = document.getElementById('cartFooter');
  const cartItemsList = document.getElementById('cartItemsList');
  const cartEmptyState = document.getElementById('cartEmptyState');
  const quickAddSampleBtn = document.getElementById('quickAddSampleBtn');
  const shippingNote = document.getElementById('shippingNote');
  const shippingFill = document.getElementById('shippingFill');
  const cartSubtotalEl = document.getElementById('cartSubtotal');
  const cartShippingEl = document.getElementById('cartShipping');
  const cartGrandTotalEl = document.getElementById('cartGrandTotal');
  const proceedCheckoutBtn = document.getElementById('proceedCheckoutBtn');
  const backToCartBtn = document.getElementById('backToCartBtn');
  const checkoutForm = document.getElementById('checkoutForm');
  const checkoutError = document.getElementById('checkoutError');
  const checkoutReceiptMsg = document.getElementById('checkoutReceiptMsg');
  const receiptSummary = document.getElementById('receiptSummary');
  const finishOrderBtn = document.getElementById('finishOrderBtn');

  // Wholesale Modal DOM
  const enquiryModal = document.getElementById('enquiryModal');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const openWholesaleModal = document.getElementById('openWholesaleModal');
  const enquiryForm = document.getElementById('enquiryForm');
  const modalSuccess = document.getElementById('modalSuccess');
  const doneModalBtn = document.getElementById('doneModalBtn');
  const formError = document.getElementById('formError');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let measuredAnchors = [];
  let maxScroll = 1;
  let scrollRafPending = false;

  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (t) => t * t * (3 - 2 * t);
  const blendedEase = (t) => 0.25 * t + 0.75 * smoothstep(t);

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
    } catch {
      // Ignore storage quota or sandbox restrictions
    }
  }

  function formatGrind(grind) {
    return grind.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  }

  /* =========================================================
     EDITORIAL INTRO CURTAIN & SUBTLE CURSOR HALO
     ========================================================= */
  function dismissCurtain() {
    if (!introCurtain) return;
    setTimeout(() => {
      introCurtain.classList.add('is-done');
    }, 320);
  }

  if (document.readyState === 'complete') {
    dismissCurtain();
  } else {
    window.addEventListener('load', dismissCurtain, { once: true });
    setTimeout(dismissCurtain, 1200);
  }

  if (cursorHalo && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !prefersReducedMotion.matches) {
    let targetX = -100;
    let targetY = -100;
    let curX = -100;
    let curY = -100;
    let haloRaf = null;

    const tickHalo = () => {
      curX = lerp(curX, targetX, 0.22);
      curY = lerp(curY, targetY, 0.22);
      cursorHalo.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0)`;
      if (Math.abs(targetX - curX) > 0.3 || Math.abs(targetY - curY) > 0.3) {
        haloRaf = requestAnimationFrame(tickHalo);
      } else {
        haloRaf = null;
      }
    };

    window.addEventListener('mousemove', (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      cursorHalo.classList.add('is-visible');
      if (!haloRaf) haloRaf = requestAnimationFrame(tickHalo);

      const isInteractive = Boolean(e.target.closest('a, button, .scene-card'));
      cursorHalo.classList.toggle('is-active', isInteractive);
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      cursorHalo.classList.remove('is-visible');
    });
  }

  /* =========================================================
     SCROLL REVEALS
     ========================================================= */
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14, rootMargin: '0px 0px -36px 0px' }
  );

  document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

  /* =========================================================
     TRAVELING COFFEE PRODUCT ENGINE
     ========================================================= */
  function measureAnchors() {
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const sx = window.scrollX;
    const sy = window.scrollY;
    const vh = window.innerHeight;

    measuredAnchors = anchors.map((el, idx) => {
      const rect = el.getBoundingClientRect();
      const docX = rect.left + rect.width / 2 + sx;
      const docY = rect.top + rect.height / 2 + sy;
      const baseScale = (rect.width / 208) * Number(el.dataset.scale || 1);
      const rot = Number(el.dataset.rot || 0);
      const tilt = Number(el.dataset.tilt || 0);

      let triggerScroll = 0;
      if (idx > 0) {
        triggerScroll = clamp(docY - vh * 0.5, 0, maxScroll);
      }

      return { docX, docY, scale: baseScale, rot, tilt, triggerScroll };
    });

    for (let i = 1; i < measuredAnchors.length; i++) {
      if (measuredAnchors[i].triggerScroll <= measuredAnchors[i - 1].triggerScroll) {
        measuredAnchors[i].triggerScroll = Math.min(
          maxScroll,
          measuredAnchors[i - 1].triggerScroll + 1
        );
      }
    }

    updateScrollVisuals();
  }

  function updateScrollVisuals() {
    const sy = window.scrollY;
    const sx = window.scrollX;

    topbar.classList.toggle('is-scrolled', sy > 30);
    const pct = maxScroll > 0 ? clamp((sy / maxScroll) * 100, 0, 100) : 0;
    progressBar.style.width = pct.toFixed(2) + '%';

    const vhMid = sy + window.innerHeight * 0.45;
    let activeIdx = 0;
    sections.forEach((sec, idx) => {
      if (sec.offsetTop <= vhMid) {
        activeIdx = idx;
      }
    });

    railDots.forEach((dot, idx) => dot.classList.toggle('active', idx === activeIdx));
    const activeId = NAV_IDS[activeIdx];
    navLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === '#' + activeId);
    });
    if (playerChapter) {
      playerChapter.textContent = CHAPTER_LABELS[activeIdx] || 'Story';
    }

    if (!prefersReducedMotion.matches) {
      parallaxBeans.forEach((bean, i) => {
        const factor = Number(bean.dataset.parallax || 0.05);
        const offset = sy * factor;
        const baseRot = i === 0 ? 52 : -28;
        const baseScale = i === 0 ? 0.72 : 0.54;
        bean.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0) rotate(${(baseRot + offset * 0.3).toFixed(1)}deg) scale(${baseScale})`;
      });
    }

    if (!measuredAnchors.length) return;

    let seg = 0;
    while (
      seg < measuredAnchors.length - 2 &&
      sy > measuredAnchors[seg + 1].triggerScroll
    ) {
      seg++;
    }

    const a = measuredAnchors[seg];
    const b = measuredAnchors[seg + 1] || a;
    const span = Math.max(1, b.triggerScroll - a.triggerScroll);
    const rawT = clamp((sy - a.triggerScroll) / span, 0, 1);
    const t = blendedEase(rawT);

    const curDocX = lerp(a.docX, b.docX, t);
    const curDocY = lerp(a.docY, b.docY, t);
    const curScale = lerp(a.scale, b.scale, t);
    const curRot = prefersReducedMotion.matches ? 0 : lerp(a.rot, b.rot, t);
    const curTilt = prefersReducedMotion.matches ? 0 : lerp(a.tilt, b.tilt, t);

    const viewX = curDocX - sx - 104;
    const viewY = curDocY - sy - 140;

    traveler.style.transform = `translate3d(${viewX.toFixed(2)}px, ${viewY.toFixed(2)}px, 0) scale(${curScale.toFixed(4)})`;
    travelerInner.style.transform = `rotate(${curRot.toFixed(2)}deg) rotateY(${curTilt.toFixed(2)}deg)`;

    const shadowScale = 0.92 + Math.sin(rawT * Math.PI) * 0.08;
    travelerShadow.style.transform = `translateX(${(-curRot * 0.6).toFixed(1)}px) scale(${shadowScale.toFixed(3)})`;

    const sheenShift = -18 + (pct / 100) * 36;
    pouchSheen.style.transform = `translateX(${sheenShift.toFixed(1)}%)`;
  }

  function onScroll() {
    if (!scrollRafPending) {
      scrollRafPending = true;
      requestAnimationFrame(() => {
        scrollRafPending = false;
        updateScrollVisuals();
      });
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', measureAnchors);
  window.addEventListener('load', measureAnchors);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measureAnchors);
  }
  if (typeof ResizeObserver !== 'undefined') {
    const mainEl = document.getElementById('mainContent');
    if (mainEl) {
      new ResizeObserver(measureAnchors).observe(mainEl);
    }
  }

  /* =========================================================
     PLAY STORY (~25 SECONDS AUTO-SCROLL)
     ========================================================= */
  const player = {
    active: false,
    rafId: null,
    startY: 0,
    targetY: 0,
    duration: STORY_DURATION_MS,
    startTime: 0
  };

  function setPlayUI(isPlaying, pausedMidway = false) {
    if (isPlaying) {
      playGlyph.textContent = '❚❚';
      playText.textContent = 'Pause story';
      if (heroPlayBtn) heroPlayBtn.querySelector('span:last-child').textContent = 'Story playing…';
    } else if (pausedMidway) {
      playGlyph.textContent = '▶';
      playText.textContent = 'Resume story';
      if (heroPlayBtn) heroPlayBtn.querySelector('span:last-child').textContent = 'Resume 25s story';
    } else {
      playGlyph.textContent = '▶';
      const atEnd = window.scrollY >= maxScroll - 24;
      playText.textContent = atEnd ? '↻ Replay story' : 'Play story · 25s';
      if (heroPlayBtn) heroPlayBtn.querySelector('span:last-child').textContent = 'Play 25s story';
    }
  }

  function stopStory(pausedMidway = false) {
    if (!player.active) return;
    player.active = false;
    if (player.rafId) {
      cancelAnimationFrame(player.rafId);
      player.rafId = null;
    }
    setPlayUI(false, pausedMidway);
  }

  function storyEase(t) {
    if (t < 0.06) {
      const k = t / 0.06;
      return 0.03 * k * k;
    }
    if (t > 0.94) {
      const k = (1 - t) / 0.06;
      return 1 - 0.03 * k * k;
    }
    return 0.03 + ((t - 0.06) / 0.88) * 0.94;
  }

  function startStory() {
    if (player.active) {
      stopStory(true);
      return;
    }

    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    if (window.scrollY >= maxScroll - 24) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      playRingProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
    }

    player.startY = window.scrollY;
    player.targetY = maxScroll;
    const remainingRatio = clamp((player.targetY - player.startY) / maxScroll, 0.05, 1);
    player.duration = Math.max(1500, Math.round(STORY_DURATION_MS * remainingRatio));
    player.startTime = performance.now();
    player.active = true;
    setPlayUI(true);

    function tick(now) {
      if (!player.active) return;
      const elapsed = now - player.startTime;
      const t = clamp(elapsed / player.duration, 0, 1);
      const eased = storyEase(t);
      const nextY = lerp(player.startY, player.targetY, eased);

      window.scrollTo({ top: nextY, behavior: 'instant' });

      const overallProgress = clamp(nextY / maxScroll, 0, 1);
      playRingProgress.style.strokeDashoffset = (RING_CIRCUMFERENCE * (1 - overallProgress)).toFixed(2);

      if (t < 1) {
        player.rafId = requestAnimationFrame(tick);
      } else {
        player.active = false;
        player.rafId = null;
        setPlayUI(false, false);
      }
    }

    player.rafId = requestAnimationFrame(tick);
  }

  playStoryBtn.addEventListener('click', startStory);
  if (heroPlayBtn) {
    heroPlayBtn.addEventListener('click', () => {
      if (!player.active) startStory();
    });
  }

  ['wheel', 'touchstart'].forEach((evt) => {
    window.addEventListener(
      evt,
      () => {
        if (player.active) stopStory(true);
      },
      { passive: true }
    );
  });

  window.addEventListener('keydown', (e) => {
    if (player.active && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' '].includes(e.key)) {
      stopStory(true);
    }
  });

  /* =========================================================
     ROAST, PACKAGING, BREW & PRODUCT CONFIGURATOR
     ========================================================= */
  function syncRoastUI(roastKey) {
    state.roast = roastKey;
    const profile = ROAST_PROFILES[roastKey];

    traveler.setAttribute('data-roast', roastKey);
    pouchRoastName.textContent = profile.pouchLabel;
    pouchNotes.textContent = profile.notes;

    if (sceneRoastCard) {
      sceneRoastCard.setAttribute('data-active-roast', roastKey);
    }

    document.querySelectorAll('[data-roast-choice]').forEach((el) => {
      const isMatch = el.dataset.roastChoice === roastKey;
      el.classList.toggle('active', isMatch);
      el.classList.toggle('is-active', isMatch);
      if (el.getAttribute('role') === 'tab') {
        el.setAttribute('aria-selected', String(isMatch));
      }
    });

    const roastStageTag = document.getElementById('roastStageTag');
    if (roastStageTag) roastStageTag.textContent = profile.stageTag;

    Object.entries(profile.meters).forEach(([key, data]) => {
      const fill = document.querySelector(`[data-meter="${key}"]`);
      const val = document.querySelector(`[data-meter-val="${key}"]`);
      if (fill) fill.style.width = `${data.pct}%`;
      if (val) val.textContent = data.label;
    });

    document.querySelectorAll('[data-cfg-roast]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cfgRoast === roastKey);
    });

    const originText = document.getElementById('originText');
    const notesText = document.getElementById('notesText');
    if (originText) originText.textContent = profile.origin;
    if (notesText) notesText.textContent = profile.notes;

    updateOrderSummary();
  }

  document.querySelectorAll('[data-roast-choice]').forEach((btn) => {
    btn.addEventListener('click', () => syncRoastUI(btn.dataset.roastChoice));
  });

  document.querySelectorAll('[data-cfg-roast]').forEach((btn) => {
    btn.addEventListener('click', () => syncRoastUI(btn.dataset.cfgRoast));
  });

  // Chapter 03 Packaging Pins
  const packDetailKicker = document.getElementById('packDetailKicker');
  const packDetailText = document.getElementById('packDetailText');
  document.querySelectorAll('[data-pin]').forEach((pin) => {
    pin.addEventListener('click', () => {
      const data = PACK_PINS[pin.dataset.pin];
      if (!data) return;
      document.querySelectorAll('[data-pin]').forEach((p) => p.classList.remove('is-active'));
      pin.classList.add('is-active');
      packDetailKicker.textContent = data.kicker;
      packDetailText.textContent = data.text;
    });
  });

  // Chapter 04 Brew Method Toggle
  const pourStageTag = document.getElementById('pourStageTag');
  document.querySelectorAll('[data-brew]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.brew;
      const recipe = BREW_RECIPES[mode];
      if (!recipe) return;

      document.querySelectorAll('[data-brew]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      document.getElementById('brewDose').textContent = recipe.dose;
      document.getElementById('brewYield').textContent = recipe.yield;
      document.getElementById('brewTemp').textContent = recipe.temp;
      document.getElementById('brewRatio').textContent = recipe.ratio;
      if (pourStageTag) pourStageTag.textContent = recipe.tag;
    });
  });

  // Chapter 05 Configurator & Quantity
  function updateOrderSummary() {
    const profile = ROAST_PROFILES[state.roast];
    const niceGrind = formatGrind(state.grind);
    const niceWeight = state.weight.toLowerCase().replace(' ', '');
    const lineTotal = state.unitPrice * state.qty;

    pouchGrind.textContent = state.grind;
    pouchWeight.textContent = state.weight;

    document.getElementById('qtyValue').textContent = String(state.qty);
    document.getElementById('summaryTitle').textContent = `${profile.name} · ${niceWeight}`;
    document.getElementById('summarySub').textContent = `${niceGrind} · Qty ${state.qty} · Roasted to order`;
    document.getElementById('summaryPrice').textContent = `$${lineTotal}`;
    document.getElementById('addToCartLabel').textContent = `Add to Bag — $${lineTotal}`;
    document.getElementById('orderStageTag').textContent = `${niceWeight} · ${niceGrind} · $${state.unitPrice}`;
  }

  document.querySelectorAll('[data-cfg-grind]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.grind = btn.dataset.cfgGrind;
      document.querySelectorAll('[data-cfg-grind]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      updateOrderSummary();
    });
  });

  document.querySelectorAll('[data-cfg-weight]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.weight = btn.dataset.cfgWeight;
      state.unitPrice = Number(btn.dataset.price || 18);
      document.querySelectorAll('[data-cfg-weight]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      updateOrderSummary();
    });
  });

  document.getElementById('qtyMinus').addEventListener('click', () => {
    state.qty = Math.max(1, state.qty - 1);
    updateOrderSummary();
  });

  document.getElementById('qtyPlus').addEventListener('click', () => {
    state.qty = Math.min(20, state.qty + 1);
    updateOrderSummary();
  });

  /* =========================================================
     SHOPPING CART DRAWER & DEMO CHECKOUT
     ========================================================= */
  function setDrawerStep(step) {
    cartItemsView.hidden = step !== 'items';
    checkoutView.hidden = step !== 'checkout';
    checkoutSuccessView.hidden = step !== 'success';
    cartFooter.hidden = step !== 'items';
  }

  function openCartDrawer(step = 'items') {
    setDrawerStep(step);
    cartDrawer.classList.add('open');
    cartBackdrop.classList.add('open');
    cartDrawer.setAttribute('aria-hidden', 'false');
    cartBackdrop.setAttribute('aria-hidden', 'false');
    cartTriggerBtn.setAttribute('aria-expanded', 'true');
  }

  function closeCartDrawer() {
    cartDrawer.classList.remove('open');
    cartBackdrop.classList.remove('open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    cartBackdrop.setAttribute('aria-hidden', 'true');
    cartTriggerBtn.setAttribute('aria-expanded', 'false');
  }

  function bumpCartCount() {
    cartCountEl.classList.remove('bump');
    void cartCountEl.offsetWidth;
    cartCountEl.classList.add('bump');
    setTimeout(() => cartCountEl.classList.remove('bump'), 300);
  }

  function renderCart() {
    const totalItems = state.cart.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = state.cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
    const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
    const grandTotal = subtotal + shipping;

    cartCountEl.textContent = String(totalItems);
    cartSubtotalEl.textContent = `$${subtotal}`;
    cartShippingEl.textContent = subtotal === 0 ? '—' : shipping === 0 ? 'Complimentary' : `$${shipping}`;
    cartGrandTotalEl.textContent = `$${grandTotal}`;
    proceedCheckoutBtn.disabled = state.cart.length === 0;

    // Free shipping progress meter
    const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
    const fillPct = clamp((subtotal / FREE_SHIPPING_THRESHOLD) * 100, 0, 100);
    shippingFill.style.width = `${fillPct}%`;
    shippingNote.innerHTML =
      subtotal >= FREE_SHIPPING_THRESHOLD
        ? 'You unlocked <strong>complimentary roastery shipping</strong>.'
        : `Add <strong>$${remaining}</strong> more for complimentary roastery shipping.`;

    cartEmptyState.hidden = state.cart.length > 0;
    cartItemsList.innerHTML = '';

    state.cart.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'cart-item';
      card.innerHTML = `
        <div class="cart-item-swatch ${item.roast}">${item.weight.replace(' ', '')}</div>
        <div class="cart-item-info">
          <strong>${item.name}</strong>
          <small>${formatGrind(item.grind)} · $${item.unitPrice} each</small>
          <div class="item-controls">
            <div class="item-qty">
              <button type="button" data-cart-dec="${index}" aria-label="Decrease quantity">−</button>
              <span>${item.qty}</span>
              <button type="button" data-cart-inc="${index}" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="item-remove" data-cart-rem="${index}">Remove</button>
          </div>
        </div>
        <strong class="cart-item-price">$${item.unitPrice * item.qty}</strong>
      `;
      cartItemsList.appendChild(card);
    });
  }

  function addItemToCart(roastKey, grind, weight, unitPrice, qty) {
    const profile = ROAST_PROFILES[roastKey];
    const id = `${roastKey}|${grind}|${weight}`;
    const existing = state.cart.find((item) => item.id === id);

    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        id,
        roast: roastKey,
        name: profile.name,
        grind,
        weight,
        unitPrice,
        qty
      });
    }

    saveCart();
    renderCart();
    bumpCartCount();
  }

  document.getElementById('addToCartBtn').addEventListener('click', () => {
    addItemToCart(state.roast, state.grind, state.weight, state.unitPrice, state.qty);
    openCartDrawer('items');
  });

  quickAddSampleBtn.addEventListener('click', () => {
    addItemToCart('light', 'WHOLE BEAN', '250 G', 18, 1);
  });

  cartItemsList.addEventListener('click', (e) => {
    const dec = e.target.closest('[data-cart-dec]');
    const inc = e.target.closest('[data-cart-inc]');
    const rem = e.target.closest('[data-cart-rem]');

    if (dec) {
      const idx = Number(dec.dataset.cartDec);
      if (state.cart[idx].qty > 1) {
        state.cart[idx].qty -= 1;
      } else {
        state.cart.splice(idx, 1);
      }
      saveCart();
      renderCart();
    } else if (inc) {
      const idx = Number(inc.dataset.cartInc);
      state.cart[idx].qty += 1;
      saveCart();
      renderCart();
    } else if (rem) {
      const idx = Number(rem.dataset.cartRem);
      state.cart.splice(idx, 1);
      saveCart();
      renderCart();
    }
  });

  cartTriggerBtn.addEventListener('click', () => openCartDrawer('items'));
  closeCartBtn.addEventListener('click', closeCartDrawer);
  cartBackdrop.addEventListener('click', closeCartDrawer);

  proceedCheckoutBtn.addEventListener('click', () => {
    checkoutError.textContent = '';
    setDrawerStep('checkout');
    document.getElementById('chkName').focus();
  });

  backToCartBtn.addEventListener('click', () => setDrawerStep('items'));

  checkoutForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('chkName').value.trim();
    const email = document.getElementById('chkEmail').value.trim();
    const address = document.getElementById('chkAddress').value.trim();

    if (!name) {
      checkoutError.textContent = 'Please enter your full name.';
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      checkoutError.textContent = 'Please enter a valid email address.';
      return;
    }
    if (!address) {
      checkoutError.textContent = 'Please enter a delivery address for this demo order.';
      return;
    }

    checkoutError.textContent = '';
    const subtotal = state.cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
    const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
    const total = subtotal + shipping;
    const orderRef = 'BB-' + Math.floor(10000 + Math.random() * 90000);

    const linesHtml = state.cart
      .map(
        (item) =>
          `<div>${item.qty}× ${item.name} (${item.weight}, ${formatGrind(item.grind)}) — $${item.unitPrice * item.qty}</div>`
      )
      .join('');

    checkoutReceiptMsg.textContent = `Thank you, ${name}. Demo confirmation sent to ${email}.`;
    receiptSummary.innerHTML = `
      <strong>Order Reference: ${orderRef}</strong><br>
      <span>Ship to: ${address}</span>
      <hr style="border:0;border-top:1px solid rgba(36,22,16,0.12);margin:8px 0;">
      ${linesHtml}
      <div style="margin-top:8px;"><strong>Total Paid (Demo): $${total}</strong></div>
    `;

    state.cart = [];
    saveCart();
    renderCart();
    checkoutForm.reset();
    setDrawerStep('success');
  });

  finishOrderBtn.addEventListener('click', closeCartDrawer);

  /* =========================================================
     MOBILE NAVIGATION & WHOLESALE MODAL
     ========================================================= */
  function setMobileDrawer(open) {
    mobileDrawer.classList.toggle('open', open);
    mobileDrawer.setAttribute('aria-hidden', String(!open));
    menuToggle.setAttribute('aria-expanded', String(open));
  }

  menuToggle.addEventListener('click', () => {
    const isOpen = mobileDrawer.classList.contains('open');
    setMobileDrawer(!isOpen);
  });

  mobileDrawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      setMobileDrawer(false);
      if (player.active) stopStory(true);
    });
  });

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      if (player.active) stopStory(true);
    });
  });

  function openWholesale() {
    enquiryForm.hidden = false;
    modalSuccess.hidden = true;
    formError.textContent = '';
    enquiryModal.classList.add('open');
    enquiryModal.setAttribute('aria-hidden', 'false');
    document.getElementById('custName').focus();
  }

  function closeWholesale() {
    enquiryModal.classList.remove('open');
    enquiryModal.setAttribute('aria-hidden', 'true');
  }

  openWholesaleModal.addEventListener('click', openWholesale);
  closeModalBtn.addEventListener('click', closeWholesale);
  doneModalBtn.addEventListener('click', closeWholesale);

  enquiryModal.addEventListener('click', (e) => {
    if (e.target === enquiryModal) closeWholesale();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (cartDrawer.classList.contains('open')) closeCartDrawer();
      if (enquiryModal.classList.contains('open')) closeWholesale();
      if (mobileDrawer.classList.contains('open')) setMobileDrawer(false);
    }
  });

  enquiryForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('custName').value.trim();
    const email = document.getElementById('custEmail').value.trim();

    if (!name) {
      formError.textContent = 'Please enter your name.';
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      formError.textContent = 'Please enter a valid email address.';
      return;
    }

    formError.textContent = '';
    const refCode = 'BB-WS-' + Math.floor(1000 + Math.random() * 9000);
    document.getElementById('successMessage').textContent =
      `Thank you, ${name}. Our roastery team will reach out to ${email} with wholesale samples (Ref: ${refCode}).`;

    enquiryForm.hidden = true;
    modalSuccess.hidden = false;
    enquiryForm.reset();
  });

  // Initialize UI
  syncRoastUI('light');
  renderCart();
  measureAnchors();
})();
