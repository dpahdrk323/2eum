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

  const tocToggle = document.getElementById('tocToggle');
  const tocOverlay = document.getElementById('tocOverlay');
  const tocClose = document.getElementById('tocClose');
  const tocList = document.getElementById('tocList');

  const solutionOpen = document.getElementById('solutionOpen');
  const solutionOverlay = document.getElementById('solutionOverlay');
  const solutionClose = document.getElementById('solutionClose');
  const solutionSheetBody = document.getElementById('solutionSheetBody');
  const sourceSolutionGrid = document.querySelector('.solution-native .solution-grid');
  if (solutionSheetBody && sourceSolutionGrid) {
    solutionSheetBody.appendChild(sourceSolutionGrid.cloneNode(true));
  }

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
  const mapZones = {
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
      '.slide--preface .slide-frame, .slide--map .slide-frame, .slide--artist .slide-frame, .slide--program .slide-frame, .slide--partner .slide-frame, .slide--scents .slide-frame, .slide--credits .slide-frame'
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
})();
