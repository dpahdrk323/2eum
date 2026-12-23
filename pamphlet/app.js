(() => {
  const viewport = document.getElementById('slidesViewport');
  const track = document.getElementById('slidesTrack');
  const slides = Array.from(track.querySelectorAll('.slide'));
  const total = slides.length;

  const mobPrev = document.getElementById('mobPrev');
  const mobNext = document.getElementById('mobNext');
  const hudTitle = document.getElementById('hudTitle');
  const hudCounter = document.getElementById('hudCounter');
  const hudProgressFill = document.getElementById('hudProgressFill');
  const mobTopLang = document.getElementById('mobTopLang');

  const tocToggle = document.getElementById('tocToggle');
  const tocOverlay = document.getElementById('tocOverlay');
  const tocClose = document.getElementById('tocClose');
  const tocList = document.getElementById('tocList');

  const solutionOpen = document.getElementById('solutionOpen');
  const solutionOverlay = document.getElementById('solutionOverlay');
  const solutionClose = document.getElementById('solutionClose');
  const solutionSheetBody = document.getElementById('solutionSheetBody');
  const sourceSolutionGrid = document.querySelector('.solution-native .solution-grid');
  function syncSolutionPopupGrid() {
    if (!solutionSheetBody || !sourceSolutionGrid) return;
    solutionSheetBody.innerHTML = '';
    solutionSheetBody.appendChild(sourceSolutionGrid.cloneNode(true));
  }
  syncSolutionPopupGrid();

  const mobileQuery = window.matchMedia('(max-width: 860px)');
  const pad2 = (n) => String(n).padStart(2, '0');

  let currentIndex = 0;

  // Build Mobile Table of Contents
  const tocButtons = slides.map((slide, i) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toc-item-btn';
    btn.innerHTML = `<span class="toc-num">${pad2(i + 1)}</span><span>${slide.dataset.title || `페이지 ${i + 1}`}</span>`;
    btn.addEventListener('click', () => {
      goTo(i);
      closeToc();
    });
    li.appendChild(btn);
    tocList.appendChild(li);
    return btn;
  });

  function isMobileMode() {
    return mobileQuery.matches;
  }

  function updateUI() {
    if (!isMobileMode()) {
      track.style.transform = '';
      slides.forEach((s) => s.removeAttribute('aria-hidden'));
      return;
    }

    track.style.transform = `translate3d(${-currentIndex * 100}%, 0, 0)`;

    const title = slides[currentIndex]?.dataset.title || '';
    hudTitle.textContent = title;
    hudCounter.textContent = `${pad2(currentIndex + 1)} / ${pad2(total)}`;
    hudProgressFill.style.width = `${((currentIndex + 1) / total) * 100}%`;

    mobPrev.disabled = currentIndex === 0;
    mobNext.disabled = currentIndex === total - 1;

    slides.forEach((s, idx) => {
      const active = idx === currentIndex;
      s.setAttribute('aria-hidden', active ? 'false' : 'true');
      s.classList.toggle('is-current', active);
    });

    if (mobTopLang) {
      const activeSlide = slides[currentIndex];
      const isCover = currentIndex === 0;
      mobTopLang.hidden = isCover;
      if (!isCover && activeSlide) {
        mobTopLang.dataset.tone = activeSlide.classList.contains('slide--burgundy') ? 'light' : 'dark';
      }
    }

    tocButtons.forEach((btn, idx) => {
      btn.classList.toggle('is-active', idx === currentIndex);
    });
  }

  function goTo(index) {
    if (!isMobileMode()) return;
    currentIndex = Math.max(0, Math.min(total - 1, index));
    track.classList.remove('is-dragging');
    updateUI();
  }

  function openToc() {
    tocOverlay.hidden = false;
    tocToggle.setAttribute('aria-expanded', 'true');
  }

  function closeToc() {
    tocOverlay.hidden = true;
    tocToggle.setAttribute('aria-expanded', 'false');
  }

  function openSolution() {
    if (!solutionOverlay) return;
    solutionOverlay.hidden = false;
    if (solutionOpen) solutionOpen.setAttribute('aria-expanded', 'true');
  }

  function closeSolution() {
    if (!solutionOverlay) return;
    solutionOverlay.hidden = true;
    if (solutionOpen) solutionOpen.setAttribute('aria-expanded', 'false');
  }

  // Mobile HUD button events
  mobPrev.addEventListener('click', () => goTo(currentIndex - 1));
  mobNext.addEventListener('click', () => goTo(currentIndex + 1));

  tocToggle.addEventListener('click', () => {
    if (tocOverlay.hidden) openToc();
    else closeToc();
  });
  tocClose.addEventListener('click', closeToc);
  tocOverlay.addEventListener('click', (e) => {
    if (e.target === tocOverlay) closeToc();
  });

  if (solutionOpen && solutionOverlay && solutionClose) {
    solutionOpen.addEventListener('click', openSolution);
    solutionClose.addEventListener('click', closeSolution);
    solutionOverlay.addEventListener('click', (e) => {
      if (e.target === solutionOverlay) closeSolution();
    });
  }

  // Keyboard navigation (Mobile swipe mode only)
  window.addEventListener('keydown', (e) => {
    if (!isMobileMode()) return;
    if (solutionOverlay && !solutionOverlay.hidden) {
      if (e.key === 'Escape') closeSolution();
      return;
    }
    if (!tocOverlay.hidden) {
      if (e.key === 'Escape') closeToc();
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'PageDown') {
      e.preventDefault();
      goTo(currentIndex + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      goTo(currentIndex - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      goTo(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      goTo(total - 1);
    }
  });

  // Touch / Pointer horizontal swipe (Mobile mode only)
  let isDown = false;
  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let deltaX = 0;
  let pointerId = null;

  function onPointerDown(e) {
    if (!isMobileMode()) return;
    if (e.target.closest('a, button, [data-map-zone]')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    isDown = true;
    isDragging = false;
    startX = e.clientX;
    startY = e.clientY;
    startTime = Date.now();
    deltaX = 0;
    pointerId = e.pointerId;
  }

  function onPointerMove(e) {
    if (!isDown || e.pointerId !== pointerId || !isMobileMode()) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (!isDragging) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        isDown = false;
        return;
      }
      isDragging = true;
      track.classList.add('is-dragging');
      if (viewport.setPointerCapture) {
        try { viewport.setPointerCapture(pointerId); } catch {}
      }
    }

    let effectiveDx = dx;
    if ((currentIndex === 0 && dx > 0) || (currentIndex === total - 1 && dx < 0)) {
      effectiveDx = dx * 0.28;
    }

    deltaX = effectiveDx;
    const width = viewport.clientWidth || 1;
    const percentOffset = (effectiveDx / width) * 100;
    track.style.transform = `translate3d(${-currentIndex * 100 + percentOffset}%, 0, 0)`;
  }

  function onPointerUp(e) {
    if (!isDown || e.pointerId !== pointerId) return;
    isDown = false;

    if (viewport.releasePointerCapture) {
      try { viewport.releasePointerCapture(pointerId); } catch {}
    }

    if (!isDragging) return;
    isDragging = false;
    track.classList.remove('is-dragging');

    const width = viewport.clientWidth || 1;
    const elapsed = Math.max(1, Date.now() - startTime);
    const velocity = Math.abs(deltaX) / elapsed;

    const passedThreshold = Math.abs(deltaX) > width * 0.18 || (velocity > 0.35 && Math.abs(deltaX) > 28);

    if (passedThreshold && deltaX < 0 && currentIndex < total - 1) {
      currentIndex += 1;
    } else if (passedThreshold && deltaX > 0 && currentIndex > 0) {
      currentIndex -= 1;
    }

    updateUI();
  }

  viewport.addEventListener('pointerdown', onPointerDown);
  viewport.addEventListener('pointermove', onPointerMove);
  viewport.addEventListener('pointerup', onPointerUp);
  viewport.addEventListener('pointercancel', onPointerUp);

  mobileQuery.addEventListener('change', () => {
    closeToc();
    closeSolution();
    updateUI();
    updatePcNav();
  });

  // PC Architectural Sticky Nav: reveal after Poster & highlight active section
  const pcNav = document.getElementById('pcNav');
  const coverSlide = document.getElementById('sec-cover');
  const pcNavLinks = pcNav ? Array.from(pcNav.querySelectorAll('.pc-nav-link')) : [];
  const navTargets = pcNavLinks
    .map((link) => {
      const id = link.dataset.section;
      const el = id ? document.getElementById(id) : null;
      return el ? { id, el, link } : null;
    })
    .filter(Boolean);

  let rafPending = false;

  function updatePcNav() {
    if (!pcNav || !coverSlide) return;
    if (isMobileMode()) {
      pcNav.classList.remove('is-visible');
      return;
    }

    const coverRect = coverSlide.getBoundingClientRect();
    const shouldShow = coverRect.bottom <= 96;
    pcNav.classList.toggle('is-visible', shouldShow);

    let activeId = navTargets[0]?.id || '';
    const probeY = window.innerHeight * 0.32;
    for (const item of navTargets) {
      if (item.el.getBoundingClientRect().top <= probeY) {
        activeId = item.id;
      }
    }

    // If scrolled to the very bottom, highlight credits
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
      activeId = navTargets[navTargets.length - 1]?.id || activeId;
    }

    navTargets.forEach((item) => {
      item.link.classList.toggle('is-active', item.id === activeId);
    });
  }

  function onScroll() {
    if (rafPending) return;
    rafPending = true;
    window.requestAnimationFrame(() => {
      rafPending = false;
      updatePcNav();
    });
  }

  // Mobile Preface vertical scroll cue (shows fade + hint only when overflowing)
  const prefaceWrap = document.getElementById('prefaceScrollWrap');
  const prefaceBody = document.getElementById('prefaceBody');

  function updatePrefaceScroll() {
    if (!prefaceWrap || !prefaceBody) return;
    if (!isMobileMode()) {
      prefaceWrap.classList.remove('has-scroll', 'is-at-bottom');
      return;
    }
    const canScroll = prefaceBody.scrollHeight > prefaceBody.clientHeight + 4;
    const atBottom = prefaceBody.scrollTop + prefaceBody.clientHeight >= prefaceBody.scrollHeight - 8;
    prefaceWrap.classList.toggle('has-scroll', canScroll);
    prefaceWrap.classList.toggle('is-at-bottom', !canScroll || atBottom);
  }

  if (prefaceBody) {
    prefaceBody.addEventListener('scroll', updatePrefaceScroll, { passive: true });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    onScroll();
    updatePrefaceScroll();
  }, { passive: true });

  // Mobile Exhibition Map Interactive Inline Description (Big map by default -> swaps below on tap)
  let mapZones = (window.PAMPHLET_I18N && window.PAMPHLET_I18N.ko.mapZones) || {
    scent: {
      index: '01',
      title: '잔향 (殘香) : 겨울의 향기',
      artists: '참여 작가 | 강선아 · 박혜신',
      desc: '아로마무드와 함께 작품의 이미지와 감정을 공간 향으로 풀어낸 구역입니다. 〈눈 오는 풍경〉, 〈나무 그림자〉, 〈둥지(겨울)〉를 향기로 만나보세요.',
    },
    sound: {
      index: '02',
      title: '공명 (共鳴) : 겨울의 소리',
      artists: '참여 작가 | 강선아 · 권한솔 · 박태현 · 박혜신',
      desc: '작가들이 자신의 눈으로 담아낸 겨울 풍경과 이야기를 소리로 확장해 감상하는 구역입니다.',
    },
    warmth: {
      index: '03',
      title: '온기 (溫氣) : 겨울의 손길',
      artists: '참여 작가 | 강선아 · 권한솔 · 박태현 · 박혜신',
      desc: '네 작가가 바라본 겨울의 표정과 온기를 촉감과 손길로 가까이 경험하는 구역입니다.',
    },
    artistwinter: {
      index: '04',
      title: '작가의 겨울',
      artists: '참여 작가 | 강선아 · 권한솔 · 박태현 · 박혜신',
      desc: '같은 겨울을 살아도 서로 다르게 기억하고 느끼는 네 작가만의 겨울 이야기를 들여다보는 공간입니다.',
    },
    myscent: {
      index: '04',
      title: '나의 겨울은 무슨 향일까?',
      artists: '아로마무드 체험',
      desc: '겨울 향기 찾기 검사를 통해 내가 생각하는 겨울의 향을 알아보고, 시향 카드에 직접 향기를 담아보는 공간입니다.',
    },
  };

  const mapSlide = document.getElementById('sec-map');
  const mapInlineIdle = document.getElementById('mapInlineIdle');
  const mapInlineActive = document.getElementById('mapInlineActive');
  const mapDetailIndex = document.getElementById('mapDetailIndex');
  const mapDetailTitle = document.getElementById('mapDetailTitle');
  const mapDetailArtists = document.getElementById('mapDetailArtists');
  const mapDetailDesc = document.getElementById('mapDetailDesc');
  const mapDetailReset = document.getElementById('mapDetailReset');
  const mapZoneTriggers = Array.from(document.querySelectorAll('[data-map-zone]'));
  let selectedMapZone = null;
  let mapSwapTimer = null;

  function fillMapZone(info) {
    mapDetailIndex.textContent = info.index;
    mapDetailTitle.textContent = info.title;
    mapDetailArtists.textContent = info.artists;
    mapDetailDesc.textContent = info.desc;
  }

  function selectMapZone(key) {
    if (!isMobileMode()) return;
    if (mapSwapTimer) {
      clearTimeout(mapSwapTimer);
      mapSwapTimer = null;
    }

    if (!key || selectedMapZone === key) {
      selectedMapZone = null;
      if (mapSlide) mapSlide.classList.remove('has-zone-selected');
      if (mapInlineActive) mapInlineActive.classList.remove('is-swapping');
      mapZoneTriggers.forEach((el) => el.classList.remove('is-selected'));
      return;
    }

    const info = mapZones[key];
    if (!info || !mapInlineActive) return;

    const wasOpen = Boolean(selectedMapZone);
    selectedMapZone = key;

    mapZoneTriggers.forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.mapZone === key);
    });

    if (wasOpen) {
      // Smooth crossfade when switching between two zones
      mapInlineActive.classList.add('is-swapping');
      mapSwapTimer = setTimeout(() => {
        fillMapZone(info);
        mapInlineActive.classList.remove('is-swapping');
      }, 150);
    } else {
      fillMapZone(info);
      mapInlineActive.classList.remove('is-swapping');
      if (mapSlide) mapSlide.classList.add('has-zone-selected');
    }
  }

  mapZoneTriggers.forEach((el) => {
    el.addEventListener('click', () => selectMapZone(el.dataset.mapZone));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectMapZone(el.dataset.mapZone);
      }
    });
  });

  if (mapDetailReset) {
    mapDetailReset.addEventListener('click', () => selectMapZone(null));
  }

  // Experiential Programs Tabs (SLIDE 08)
  const programTabs = Array.from(document.querySelectorAll('[data-program-tab]'));
  const programPanels = Array.from(document.querySelectorAll('[data-program-panel]'));

  function activateProgramTab(index) {
    programTabs.forEach((tab, i) => {
      const active = i === index;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    programPanels.forEach((panel, i) => {
      const active = i === index;
      panel.hidden = !active;
      panel.classList.toggle('is-active', active);
    });
  }

  programTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => activateProgramTab(idx));
  });

  // Subtle PC scroll-reveal & artist portrait pop-up
  const revealTargets = Array.from(
    document.querySelectorAll(
      '.slide--preface .slide-frame, .slide--map .slide-frame, .slide--artist .slide-frame, .slide--program .slide-frame, .slide--partner .slide-frame, .slide--scents .slide-frame, .slide--info .slide-frame, .slide--credits .slide-frame'
    )
  );

  let revealObserver = null;

  function setupScrollReveal() {
    if (revealObserver) {
      revealObserver.disconnect();
      revealObserver = null;
    }

    if (isMobileMode() || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      revealTargets.forEach((el) => {
        el.classList.remove('reveal-ready', 'is-revealed');
      });
      return;
    }

    revealTargets.forEach((el) => {
      if (!el.classList.contains('is-revealed')) {
        el.classList.add('reveal-ready');
      }
    });

    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    revealTargets.forEach((el) => {
      if (!el.classList.contains('is-revealed')) {
        revealObserver.observe(el);
      }
    });
  }

  mobileQuery.addEventListener('change', () => {
    updatePrefaceScroll();
    setupScrollReveal();
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(updatePrefaceScroll);
  }

  updateUI();
  updatePcNav();
  updatePrefaceScroll();
  setupScrollReveal();

  // ============================================================
  // BILINGUAL SWITCHING (KOR / ENG)
  // ============================================================
  const LANG_STORAGE_KEY = '2eum.pamphlet.lang';
  const langButtons = Array.from(document.querySelectorAll('[data-lang]'));

  function detectInitialLang() {
    const param = new URLSearchParams(window.location.search).get('lang');
    if (param === 'en' || param === 'ko') return param;
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'ko') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'ko';
  }

  function applyLanguage(lang, { persist = true } = {}) {
    const dict = window.PAMPHLET_I18N && window.PAMPHLET_I18N[lang];
    if (!dict) return;

    document.documentElement.lang = lang;
    document.title = dict.pageTitle;

    if (persist) {
      try { window.localStorage.setItem(LANG_STORAGE_KEY, lang); } catch {}
    }

    langButtons.forEach((btn) => {
      const active = btn.dataset.lang === lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    // PC Nav links
    pcNavLinks.forEach((link) => {
      const key = link.dataset.section;
      if (key && dict.nav[key]) link.textContent = dict.nav[key];
    });

    // Slide titles (HUD + TOC)
    slides.forEach((slide, idx) => {
      if (dict.slideTitles[idx]) slide.dataset.title = dict.slideTitles[idx];
    });
    tocButtons.forEach((btn, idx) => {
      const labelSpan = btn.querySelector('span:last-child');
      if (labelSpan && dict.slideTitles[idx]) labelSpan.textContent = dict.slideTitles[idx];
    });

    // Simple UI strings
    const setText = (sel, text) => {
      const el = document.querySelector(sel);
      if (el && typeof text === 'string') el.textContent = text;
    };
    setText('.swipe-hint', dict.ui.swipeHint);
    setText('.pc-scroll-cue', dict.ui.scrollCue);
    setText('#prefaceScrollCue', dict.ui.prefaceScrollCue);
    setText('.toc-heading', dict.ui.tocHeading);
    setText('.map-inline-prompt', dict.ui.mapPrompt);
    setText('#mapDetailReset', dict.ui.mapClose);
    setText('#solutionOpen > span:first-child', dict.ui.solutionOpen);
    setText('.partner-link > span:first-child', dict.ui.partnerLink);
    document.querySelectorAll('.solution-sub').forEach((el) => {
      el.textContent = dict.ui.solutionSub;
    });

    // SVG Map zone text labels
    Object.entries(dict.svgMap).forEach(([zoneKey, lines]) => {
      const group = document.querySelector(`[data-map-zone="${zoneKey}"]`);
      if (!group) return;
      const texts = group.querySelectorAll('text');
      lines.forEach((line, i) => {
        if (texts[i]) texts[i].textContent = line;
      });
    });

    // Mobile interactive map zones
    mapZones = dict.mapZones;
    if (selectedMapZone && mapZones[selectedMapZone]) {
      const info = mapZones[selectedMapZone];
      mapDetailIndex.textContent = `ZONE ${info.index}`;
      mapDetailTitle.textContent = info.title;
      mapDetailArtists.textContent = info.artists;
      mapDetailDesc.textContent = info.desc;
    }

    // Main content sections
    const setHtml = (sel, html) => {
      const el = document.querySelector(sel);
      if (el && typeof html === 'string') el.innerHTML = html;
    };
    setHtml('#prefaceBody', dict.html.prefaceBody);
    setText('#sec-map .serif-title', dict.html.mapTitle);
    setHtml('#sec-map .zone-list', dict.html.zoneList);

    // 4 Artists
    const artistSlides = Array.from(document.querySelectorAll('.slide--artist'));
    artistSlides.forEach((slide, idx) => {
      const data = dict.html.artists[idx];
      if (!data) return;
      const nameEl = slide.querySelector('.artist-name');
      const quoteEl = slide.querySelector('.artist-quote');
      const bioEl = slide.querySelector('.artist-bio');
      if (nameEl) nameEl.textContent = data.name;
      if (quoteEl) quoteEl.innerHTML = data.quote;
      if (bioEl) bioEl.innerHTML = data.bio;
    });

    // Programs
    setText('#sec-programs .serif-title', dict.html.programsTitle);
    programTabs.forEach((tab, idx) => {
      const label = tab.querySelector('.program-tab-label');
      if (label && dict.html.programTabs[idx]) label.textContent = dict.html.programTabs[idx];
    });
    programPanels.forEach((panel, idx) => {
      if (dict.html.programPanels[idx]) panel.innerHTML = dict.html.programPanels[idx];
    });

    // Partner & Scent Solution
    setText('.partner-kicker', dict.html.partnerKicker);
    setHtml('.partner-copy', dict.html.partnerCopy);
    const solutionKoEls = Array.from(document.querySelectorAll('.solution-native .solution-ko'));
    solutionKoEls.forEach((el, idx) => {
      if (dict.html.solutionItems[idx]) el.innerHTML = dict.html.solutionItems[idx];
    });
    syncSolutionPopupGrid();

    // Capturing the Scents
    setText('.slide--scents .serif-title', dict.html.scentTitle);
    setHtml('.slide--scents .scent-body', dict.html.scentBody);

    // Visitor Information
    if (dict.html.info) {
      const info = dict.html.info;
      setText('#infoSectionTitle', info.title);
      Object.entries(info.labels).forEach(([k, v]) => {
        setText(`[data-info-label="${k}"]`, v);
      });
      Object.entries(info.values).forEach(([k, v]) => {
        setText(`[data-info-value="${k}"]`, v);
      });
      setText('#infoAddress', info.address);
      setText('#infoMapBtn .info-btn-text', info.mapBtn);
      const copyBtn = document.getElementById('infoCopyBtn');
      if (copyBtn) {
        copyBtn.dataset.copyLabel = info.copyBtn;
        copyBtn.dataset.copiedLabel = info.copiedBtn;
        copyBtn.dataset.copyAddress = info.address;
        if (!copyBtn.classList.contains('is-copied')) {
          copyBtn.textContent = info.copyBtn;
        }
      }
    }

    // Credits
    setHtml('.credit-intro', dict.html.creditIntro);
    const creditLabels = Array.from(document.querySelectorAll('#sec-credits .credit-label'));
    const labelOrder = [
      dict.html.creditLabels.hosts,
      dict.html.creditLabels.planning,
      dict.html.creditLabels.collab,
      dict.html.creditLabels.music,
      dict.html.creditLabels.interactive,
    ];
    creditLabels.forEach((el, idx) => {
      if (labelOrder[idx]) el.innerHTML = labelOrder[idx];
    });
    const creditTeamEl = document.querySelector('.credit-team-name');
    if (creditTeamEl) {
      creditTeamEl.textContent = dict.html.creditTeamName || '';
      creditTeamEl.hidden = !dict.html.creditTeamName;
    }
    const creditValues = Array.from(document.querySelectorAll('#sec-credits .credit-value'));
    if (creditValues[0]) creditValues[0].textContent = dict.html.creditMembers;
    if (creditValues[1]) creditValues[1].textContent = dict.html.creditMusic;
    if (creditValues[2]) creditValues[2].textContent = dict.html.creditInteractive;
    setText('.credit-text-item', dict.html.creditPartnerText);

    updateUI();
    updatePrefaceScroll();
  }

  langButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetLang = btn.dataset.lang;
      if (targetLang === 'ko' || targetLang === 'en') {
        applyLanguage(targetLang, { persist: true });
      }
    });
  });

  const initialLang = detectInitialLang();
  if (initialLang !== 'ko') {
    applyLanguage(initialLang, { persist: false });
  }

  // Copy venue address button
  const infoCopyBtn = document.getElementById('infoCopyBtn');
  if (infoCopyBtn) {
    let copyResetTimer = null;
    infoCopyBtn.addEventListener('click', async () => {
      const addr = infoCopyBtn.dataset.copyAddress || document.getElementById('infoAddress')?.textContent?.trim() || '서울 성동구 왕십리로 63';
      let ok = false;
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(addr);
          ok = true;
        } catch {}
      }
      if (!ok) {
        const ta = document.createElement('textarea');
        ta.value = addr;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); ok = true; } catch {}
        document.body.removeChild(ta);
      }
      if (ok) {
        infoCopyBtn.classList.add('is-copied');
        infoCopyBtn.textContent = infoCopyBtn.dataset.copiedLabel || '주소 복사됨 ✓';
        clearTimeout(copyResetTimer);
        copyResetTimer = setTimeout(() => {
          infoCopyBtn.classList.remove('is-copied');
          infoCopyBtn.textContent = infoCopyBtn.dataset.copyLabel || '주소 복사';
        }, 2000);
      }
    });
  }

  // ============================================================
  // COVER LIVE EFFECTS: STAR ALIGNMENT
  // ============================================================
  const coverScene = document.getElementById('coverScene');
  const coverBg = document.getElementById('coverBg');

  if (coverScene && coverBg) {
    // Painted star center in cover-bg.webp (1600x2238)
    const STAR_NORM_X = 0.582;
    const STAR_NORM_Y = 0.068;

    function parseObjectPositionPercent(value, fallback) {
      if (!value) return fallback;
      const num = parseFloat(value);
      return Number.isFinite(num) ? num / 100 : fallback;
    }

    function syncCoverStarPosition() {
      const boxW = coverBg.clientWidth;
      const boxH = coverBg.clientHeight;
      if (!boxW || !boxH) return;

      const natW = coverBg.naturalWidth || 1600;
      const natH = coverBg.naturalHeight || 2238;
      const scale = Math.max(boxW / natW, boxH / natH);
      const renderedW = natW * scale;
      const renderedH = natH * scale;

      const objPos = window.getComputedStyle(coverBg).objectPosition.split(/\s+/);
      const posX = parseObjectPositionPercent(objPos[0], 0.56);
      const posY = parseObjectPositionPercent(objPos[1], 0.22);

      const offsetX = (boxW - renderedW) * posX;
      const offsetY = (boxH - renderedH) * posY;

      const starPxX = offsetX + renderedW * STAR_NORM_X;
      const starPxY = offsetY + renderedH * STAR_NORM_Y;

      coverScene.style.setProperty('--star-x', `${(starPxX / boxW) * 100}%`);
      coverScene.style.setProperty('--star-y', `${(starPxY / boxH) * 100}%`);
    }

    syncCoverStarPosition();
    if (!coverBg.complete) {
      coverBg.addEventListener('load', syncCoverStarPosition, { once: true });
    }
    window.addEventListener('resize', syncCoverStarPosition);
    mobileQuery.addEventListener('change', syncCoverStarPosition);
  }
})();
