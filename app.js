(() => {
  const RELEASE_REPO = 'arvind90782-hash/Sangrah-app';
  const PORTAL_ORIGIN = 'https://sangrah-portal.vercel.app';
  const FALLBACK_VERSION = 'v1.0.24';
  const FALLBACK_APK_NAME = 'Sangrah-v1.0.24.apk';
  const FALLBACK_APK_URL = `https://github.com/${RELEASE_REPO}/releases/download/${FALLBACK_VERSION}/${FALLBACK_APK_NAME}`;
  const FALLBACK_SIZE_BYTES = 20638556;
  const FALLBACK_PUBLISHED_AT = '2026-12-26T05:02:51Z';
  const CONTACT_PHONE = '+91 9277072409';

  const latest = {
    version: FALLBACK_VERSION,
    name: FALLBACK_APK_NAME,
    url: FALLBACK_APK_URL,
    sizeBytes: FALLBACK_SIZE_BYTES,
    publishedAt: FALLBACK_PUBLISHED_AT,
    notes: [],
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

  function parseReleaseNotes(body) {
    if (!body || typeof body !== 'string') return [];
    return body
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => /^[-*]\s+/.test(line))
      .slice(0, 4)
      .map((line) => {
        const clean = line.replace(/^[-*]\s+/, '').trim();
        const boldMatch = clean.match(/^\*\*(.+?)\*\*:?\s*(.*)$/);
        if (boldMatch) {
          return { title: boldMatch[1].replace(/:$/, ''), text: boldMatch[2].replace(/\*\*/g, '') };
        }
        return { title: '', text: clean.replace(/\*\*/g, '') };
      });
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
    if (latest.notes.length) {
      document.querySelectorAll('.js-release-notes').forEach((list) => {
        list.textContent = '';
        latest.notes.forEach((item) => {
          const li = document.createElement('li');
          if (item.title) {
            const strong = document.createElement('strong');
            strong.textContent = `${item.title}: `;
            li.appendChild(strong);
          }
          li.appendChild(document.createTextNode(item.text.replace(/`/g, '')));
          list.appendChild(li);
        });
      });
    }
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
        latest.publishedAt = data.published_at || FALLBACK_PUBLISHED_AT;
        latest.notes = parseReleaseNotes(data.body);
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

  // Apple-style Spring-Bounce Dynamic Island Navbar (matches user spec)
  function initDynamicIslandNavbar() {
    const navbar = document.getElementById('dynamic-navbar');
    if (!navbar) return;
    let lastScrollY = window.scrollY || 0;

    window.addEventListener(
      'scroll',
      () => {
        const currentScrollY = window.scrollY || 0;
        if (currentScrollY > lastScrollY && currentScrollY > 60) {
          navbar.classList.add('compact');
        } else if (currentScrollY < lastScrollY) {
          navbar.classList.remove('compact');
        }
        lastScrollY = currentScrollY;
      },
      { passive: true }
    );

    navbar.addEventListener('click', (e) => {
      if (navbar.classList.contains('compact')) {
        e.preventDefault();
        navbar.classList.remove('compact');
      }
    });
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
