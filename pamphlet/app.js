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
      s.setAttribute('aria-hidden', idx === currentIndex ? 'false' : 'true');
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

  // Keyboard navigation (Mobile swipe mode only)
  window.addEventListener('keydown', (e) => {
    if (!isMobileMode()) return;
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
    if (e.target.closest('a, button')) return;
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

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  updateUI();
  updatePcNav();
})();
