(() => {
  const RELEASE_REPO = 'arvind90782-hash/Sangrah-app';
  const PORTAL_ORIGIN = 'https://sangrah-portal.vercel.app';
  const FALLBACK_VERSION = 'v1.0.22';
  const FALLBACK_APK_NAME = 'Sangrah-v1.0.22.apk';
  const FALLBACK_APK_URL = `https://github.com/${RELEASE_REPO}/releases/download/${FALLBACK_VERSION}/${FALLBACK_APK_NAME}`;
  const FALLBACK_SIZE_BYTES = 20634988;
  const CONTACT_PHONE = '+91 9277072409';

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

  function applyReleaseToDom() {
    document.querySelectorAll('.js-apk-download').forEach((link) => {
      link.setAttribute('href', latest.url);
      link.setAttribute('download', latest.name);
    });
    document.querySelectorAll('.js-apk-version').forEach((el) => {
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

  // Always auto-fetch latest GitHub Release (no-store so new releases show up instantly!)
  async function fetchLatestRelease() {
    try {
      const res = await fetch(
        `https://api.github.com/repos/${RELEASE_REPO}/releases/latest`,
        {
          cache: 'no-store',
          headers: { Accept: 'application/vnd.github+json' },
        }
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
      // keep verified fallback
    }
  }

  // Live-sync subject covers, logo, and hero banner directly from Sangrah Portal API
  function resolvePortalUrl(u) {
    if (!u || typeof u !== 'string') return null;
    if (/^https?:\/\//i.test(u)) return u;
    return `${PORTAL_ORIGIN}${u.startsWith('/') ? u : `/${u}`}`;
  }

  async function syncLivePortalMedia() {
    // Wire local fallback on image error first
    document.querySelectorAll('.subject-card img[data-fallback]').forEach((img) => {
      img.addEventListener(
        'error',
        () => {
          const fb = img.getAttribute('data-fallback');
          if (fb && img.getAttribute('src') !== fb) img.setAttribute('src', fb);
        },
        { once: true }
      );
    });

    try {
      const res = await fetch(`${PORTAL_ORIGIN}/api/app-config`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const cfg = data?.config;
      if (!cfg) return;

      const covers = cfg.subject_covers || {};
      document.querySelectorAll('.subject-card[data-subject]').forEach((card) => {
        const code = card.getAttribute('data-subject');
        const liveUrl = code ? resolvePortalUrl(covers[code]) : null;
        const img = card.querySelector('img');
        if (liveUrl && img && img.getAttribute('src') !== liveUrl) {
          img.setAttribute('src', liveUrl);
        }
      });

      const liveLogo = resolvePortalUrl(cfg.logo_url);
      if (liveLogo) {
        document.querySelectorAll('.js-live-logo').forEach((img) => img.setAttribute('src', liveLogo));
      }

      const liveHero = resolvePortalUrl(cfg.hero_banner_url);
      if (liveHero) {
        document.querySelectorAll('.js-live-hero').forEach((img) => img.setAttribute('src', liveHero));
      }
    } catch {
      // keep pre-seeded live URLs + local fallback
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

  // Split headings into words for buttery fade-up word-by-word reveal
  function splitWordsForReveal() {
    document.querySelectorAll('.anim-words').forEach((el) => {
      const text = (el.textContent || '').trim();
      if (!text) return;
      el.textContent = '';
      text.split(/\s+/).forEach((word) => {
        const wrap = document.createElement('span');
        wrap.className = 'word-wrap';
        const inner = document.createElement('span');
        inner.className = 'word-inner';
        inner.textContent = word;
        wrap.appendChild(inner);
        el.appendChild(wrap);
      });
    });
  }

  function initAnimations() {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
      return;
    }

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    // Word-by-word smooth fade-up headings
    document.querySelectorAll('.anim-words').forEach((heading, idx) => {
      const words = heading.querySelectorAll('.word-inner');
      if (!words.length) return;
      const isHero = idx === 0;
      gsap.from(words, {
        y: 36,
        opacity: 0,
        duration: 0.72,
        stagger: 0.045,
        ease: 'power3.out',
        ...(isHero
          ? { delay: 0.05 }
          : {
              scrollTrigger: {
                trigger: heading,
                start: 'top 88%',
                once: true,
              },
            }),
      });
    });

    // Smooth card-by-card fade-up scrolling
    gsap.utils.toArray('.anim-card').forEach((card, i) => {
      const isHeroEl = Boolean(card.closest('.hero-grid'));
      gsap.from(card, {
        y: 28,
        opacity: 0,
        duration: 0.68,
        delay: isHeroEl ? i * 0.06 : 0,
        ease: 'power3.out',
        ...(isHeroEl
          ? {}
          : {
              scrollTrigger: {
                trigger: card,
                start: 'top 90%',
                once: true,
              },
            }),
      });
    });
  }

  // Continuous scroll-scrubbed Dynamic Island navbar collapse -> centered dotted circle -> smooth hide
  function initDynamicIslandNavbar() {
    const nav = document.querySelector('.navbar');
    const dot = document.querySelector('.nav-island-dot');
    if (!nav || !dot) return;
    const innerEls = nav.querySelectorAll(':scope > .brand, :scope > .nav-links, :scope > .nav-actions');

    const START = 110;
    const END = 380;
    const BASE_MAX_W = 1180;
    let ticking = false;

    const update = () => {
      ticking = false;
      const y = window.scrollY || window.pageYOffset || 0;
      const p = Math.max(0, Math.min(1, (y - START) / (END - START)));

      // Ease smoothly with gentle cubic curve while preserving partial scroll positions
      const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

      // Shrink pill width continuously toward a centered small circle
      const vw = Math.min(BASE_MAX_W, Math.max(280, window.innerWidth - 40));
      const targetW = vw + (44 - vw) * eased;
      nav.style.maxWidth = `${targetW.toFixed(1)}px`;
      nav.style.paddingLeft = `${(16 * (1 - eased)).toFixed(1)}px`;
      nav.style.paddingRight = `${(14 * (1 - eased)).toFixed(1)}px`;

      // Fade inner content out early as island narrows
      const contentOpacity = Math.max(0, Math.min(1, 1 - p * 2.15));
      const contentScale = 1 - p * 0.14;
      innerEls.forEach((el) => {
        el.style.opacity = contentOpacity.toFixed(3);
        el.style.transform = `scale(${contentScale.toFixed(3)})`;
      });

      // Center dotted circle appears during mid-collapse, then gently lifts & hides at p = 1
      let dotOpacity = 0;
      let dotScale = 0.4;
      if (p > 0.25 && p < 0.72) {
        const t = (p - 0.25) / 0.47;
        dotOpacity = Math.min(1, t * 1.4);
        dotScale = 0.5 + 0.5 * Math.min(1, t * 1.2);
      } else if (p >= 0.72) {
        const t = (p - 0.72) / 0.28;
        dotOpacity = Math.max(0, 1 - t);
        dotScale = 1 - t * 0.45;
      }
      dot.style.opacity = dotOpacity.toFixed(3);
      dot.style.transform = `translate(-50%, -50%) scale(${dotScale.toFixed(3)})`;

      // Smoothly hide the outer capsule during the final stretch
      const navOpacity = p < 0.68 ? 1 : Math.max(0, 1 - (p - 0.68) / 0.32);
      const navShiftY = p < 0.6 ? 0 : -((p - 0.6) / 0.4) * 18;
      nav.style.opacity = navOpacity.toFixed(3);
      nav.style.transform = `translate3d(0, ${navShiftY.toFixed(1)}px, 0)`;
      nav.style.pointerEvents = p > 0.85 ? 'none' : 'auto';
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  }

  applyReleaseToDom();
  fetchLatestRelease();
  syncLivePortalMedia();
  splitWordsForReveal();
  initDynamicIslandNavbar();

  if (document.readyState === 'complete') {
    initAnimations();
  } else {
    window.addEventListener('load', initAnimations, { once: true });
  }
})();
