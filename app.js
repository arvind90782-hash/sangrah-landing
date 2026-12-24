(() => {
  const RELEASE_REPO = 'arvind90782-hash/Sangrah-app';
  const FALLBACK_VERSION = 'v1.0.18';
  const FALLBACK_APK_NAME = 'Sangrah-v1.0.18.apk';
  const FALLBACK_APK_URL = `https://github.com/${RELEASE_REPO}/releases/download/${FALLBACK_VERSION}/${FALLBACK_APK_NAME}`;
  const FALLBACK_SIZE_BYTES = 20630592;
  const CONTACT_PHONE = '+91 9277072409';
  const VISITOR_KEY = 'sangrah_visitor_name_v1';

  const latest = {
    version: FALLBACK_VERSION,
    name: FALLBACK_APK_NAME,
    url: FALLBACK_APK_URL,
    sizeBytes: FALLBACK_SIZE_BYTES,
    publishedAt: null,
  };

  function formatBytes(bytes) {
    if (!bytes || !Number.isFinite(bytes)) return '19.7 MB';
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function formatDate(iso) {
    if (!iso) return 'Latest Release';
    try {
      return new Date(iso).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return 'Latest Release';
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  // -------------------------------------------------------
  // Smart non-login visitor name detection (privacy-safe)
  // Order: ?name= / ?user= URL param -> saved localStorage -> "Dost"
  // (Browsers never allow silently reading Gmail without sign-in.)
  // -------------------------------------------------------
  function sanitizeName(raw) {
    if (!raw || typeof raw !== 'string') return '';
    return raw.trim().replace(/[<>{}"'`]/g, '').slice(0, 28);
  }

  function detectVisitorName() {
    try {
      const sp = new URLSearchParams(window.location.search);
      const fromUrl = sanitizeName(sp.get('name') || sp.get('user') || '');
      if (fromUrl) {
        localStorage.setItem(VISITOR_KEY, fromUrl);
        return fromUrl;
      }
      const saved = sanitizeName(localStorage.getItem(VISITOR_KEY) || '');
      if (saved) return saved;
    } catch {
      // ignore storage issues
    }
    return 'Dost';
  }

  function applyVisitorName(name) {
    const clean = sanitizeName(name) || 'Dost';
    document.querySelectorAll('.js-visitor-name').forEach((el) => {
      el.textContent = clean;
    });
    const hint = document.querySelector('.js-name-hint');
    if (hint) {
      hint.textContent = clean === 'Dost' ? 'Personalize name' : `Hi, ${clean} · Edit`;
    }
  }

  applyVisitorName(detectVisitorName());

  // Personalize name modal
  const nameModal = document.getElementById('name-modal');
  const nameInput = document.getElementById('name-input');
  const nameForm = document.getElementById('name-form');

  document.querySelectorAll('.js-edit-name').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!nameModal) return;
      nameInput.value = detectVisitorName() === 'Dost' ? '' : detectVisitorName();
      nameModal.hidden = false;
      setTimeout(() => nameInput.focus(), 40);
    });
  });

  document.querySelectorAll('.js-close-name').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (nameModal) nameModal.hidden = true;
    });
  });

  nameModal?.addEventListener('click', (e) => {
    if (e.target === nameModal) nameModal.hidden = true;
  });

  nameForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const next = sanitizeName(nameInput.value) || 'Dost';
    try {
      if (next === 'Dost') localStorage.removeItem(VISITOR_KEY);
      else localStorage.setItem(VISITOR_KEY, next);
    } catch {
      // ignore
    }
    applyVisitorName(next);
    nameModal.hidden = true;
    showToast(`Namashkar ${next}!`);
  });

  // -------------------------------------------------------
  // Direct GitHub Release APK updater & download handler
  // -------------------------------------------------------
  function applyReleaseToDom() {
    document.querySelectorAll('.js-apk-download').forEach((link) => {
      link.setAttribute('href', latest.url);
      link.setAttribute('download', latest.name);
    });
    document.querySelectorAll('.js-apk-version, .js-apk-version-big').forEach((el) => {
      el.textContent = latest.version;
    });
    document.querySelectorAll('.js-apk-name').forEach((el) => {
      el.textContent = latest.name;
    });
    document.querySelectorAll('.js-apk-size').forEach((el) => {
      el.textContent = formatBytes(latest.sizeBytes);
    });
    document.querySelectorAll('.js-apk-date').forEach((el) => {
      el.textContent = formatDate(latest.publishedAt);
    });
  }

  async function fetchLatestRelease() {
    try {
      const res = await fetch(
        `https://api.github.com/repos/${RELEASE_REPO}/releases/latest`,
        { headers: { Accept: 'application/vnd.github+json' } }
      );
      if (!res.ok) return;
      const data = await res.json();
      const assets = Array.isArray(data.assets) ? data.assets : [];
      const apkAsset = assets.find(
        (a) => typeof a.name === 'string' && a.name.toLowerCase().endsWith('.apk')
      );
      if (apkAsset && apkAsset.browser_download_url) {
        latest.version = data.tag_name || FALLBACK_VERSION;
        latest.name = apkAsset.name;
        latest.url = apkAsset.browser_download_url;
        latest.sizeBytes = apkAsset.size || FALLBACK_SIZE_BYTES;
        latest.publishedAt = data.published_at || null;
        applyReleaseToDom();
      }
    } catch {
      // Keep verified fallback URL
    }
  }

  function triggerDirectDownload(e) {
    e.preventDefault();
    const a = document.createElement('a');
    a.href = latest.url;
    a.download = latest.name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast(`Downloading ${latest.name}…`);
  }

  document.querySelectorAll('.js-apk-download').forEach((link) => {
    link.addEventListener('click', triggerDirectDownload);
  });

  document.querySelectorAll('.js-copy-phone').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(CONTACT_PHONE);
        showToast(`Copied ${CONTACT_PHONE}`);
      } catch {
        showToast(`Phone: ${CONTACT_PHONE}`);
      }
    });
  });

  // -------------------------------------------------------
  // GSAP 3D ScrollTrigger Choreography (Gemini Aurora)
  // -------------------------------------------------------
  function initScrollChoreography() {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
      document.querySelectorAll('.story-act-1 .word-3d').forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      return;
    }

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    // Subtle iPhone-style entrance on load for Namashkar words
    gsap.from('.js-s1-word', {
      y: 38,
      opacity: 0,
      rotateX: -48,
      z: -120,
      duration: 0.9,
      stagger: 0.14,
      ease: 'power3.out',
      clearProps: 'filter',
    });

    gsap.from('.js-s1-sub', {
      y: 22,
      opacity: 0,
      duration: 0.7,
      stagger: 0.06,
      delay: 0.35,
      ease: 'power2.out',
    });

    // Main pinned 3D ScrollTrigger timeline
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '#story-stage',
        start: 'top top',
        end: '+=3400',
        scrub: 0.85,
        pin: true,
        anticipatePin: 1,
        onUpdate: (self) => {
          const fill = document.getElementById('story-progress-fill');
          if (fill) fill.style.width = `${Math.round(self.progress * 100)}%`;
        },
      },
    });

    // Gentle aurora drift
    tl.to('.aurora-orbit-top', { y: 90, scale: 1.25, ease: 'none', duration: 3 }, 0);
    tl.to('.aurora-orbit-bottom', { y: -90, scale: 1.25, ease: 'none', duration: 3 }, 0);

    // Act 1 out + hide scroll cue
    tl.to('.scroll-cue, .name-chip-btn, .story-badge', { opacity: 0, y: -20, duration: 0.4 }, 0.15);
    tl.to('.story-act-1 .story-greeting', {
      scale: 0.88,
      rotateX: 28,
      y: -70,
      opacity: 0,
      duration: 0.7,
      ease: 'power2.in',
    }, 0.25);
    tl.to('.story-act-1 .story-sub-line', { opacity: 0, y: -30, duration: 0.5 }, 0.25);

    // Act 2: Glowing dot rises from bottom -> expands into full-screen Gemini aurora circle
    tl.fromTo(
      '#intro-dot',
      { scale: 0.5, y: '34vh', opacity: 0 },
      { scale: 2.2, y: '0vh', opacity: 1, duration: 0.55, ease: 'power2.out' },
      0.35
    );
    tl.to(
      '#intro-dot',
      { scale: 145, duration: 1.15, ease: 'power3.inOut' },
      0.85
    );

    // Introducing Sangrah inside expanded circle
    tl.set('.story-act-2', { opacity: 1 }, 1.2);
    tl.fromTo(
      '.js-s2-item',
      { y: 40, opacity: 0, scale: 0.94 },
      { y: 0, opacity: 1, scale: 1, stagger: 0.14, duration: 0.65, ease: 'power3.out' },
      1.28
    );
    tl.to('.story-act-2', { opacity: 0, y: -50, scale: 0.92, duration: 0.55, ease: 'power2.in' }, 2.15);

    // Act 3: 3D floating App & Web cards
    tl.set('.story-act-3', { opacity: 1 }, 2.45);
    tl.fromTo(
      '.js-s3-card-left',
      { x: -110, y: 60, rotateY: 22, rotateX: 8, opacity: 0, scale: 0.9 },
      { x: 0, y: 0, rotateY: 0, rotateX: 0, opacity: 1, scale: 1, duration: 0.85, ease: 'power3.out' },
      2.5
    );
    tl.fromTo(
      '.js-s3-card-right',
      { x: 110, y: 60, rotateY: -22, rotateX: 8, opacity: 0, scale: 0.9 },
      { x: 0, y: 0, rotateY: 0, rotateX: 0, opacity: 1, scale: 1, duration: 0.85, ease: 'power3.out' },
      2.62
    );
    tl.to('.story-act-3', { opacity: 0, y: -60, scale: 0.92, duration: 0.6, ease: 'power2.in' }, 3.85);

    // Act 4: Thanks word-by-word moment
    tl.set('.story-act-4', { opacity: 1 }, 4.18);
    tl.fromTo(
      '.js-s4-word',
      { y: 42, opacity: 0, rotateX: -40 },
      { y: 0, opacity: 1, rotateX: 0, stagger: 0.14, duration: 0.65, ease: 'power3.out' },
      4.22
    );
    tl.fromTo(
      '.js-s4-sub',
      { y: 20, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.55, ease: 'power2.out' },
      4.75
    );
    // Smooth fade out as user enters normal Bento site
    tl.to('.story-act-4, #intro-dot', { opacity: 0, duration: 0.55, ease: 'power2.in' }, 5.45);
  }

  // Smooth scroll reveal for normal Bento site
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
  );

  document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

  applyReleaseToDom();
  fetchLatestRelease();

  if (document.readyState === 'complete') {
    initScrollChoreography();
  } else {
    window.addEventListener('load', initScrollChoreography, { once: true });
  }
})();
