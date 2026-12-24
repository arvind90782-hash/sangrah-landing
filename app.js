(() => {
  const RELEASE_REPO = 'arvind90782-hash/Sangrah-app';
  const FALLBACK_VERSION = 'v1.0.19';
  const FALLBACK_APK_NAME = 'Sangrah-v1.0.19.apk';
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

  // Automatic privacy-safe visitor name detection (browsers block silently reading Gmail/Chrome profile without OAuth)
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

  const visitorName = detectVisitorName();
  document.querySelectorAll('.js-visitor-name').forEach((el) => {
    el.textContent = visitorName;
  });

  // Direct GitHub Release APK auto-sync & instant download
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
  // Smooth Mouse Pointer Aurora + Magnetic Card Spotlight
  // -------------------------------------------------------
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (isFinePointer) {
    const glow = document.getElementById('cursor-glow');
    const dot = document.getElementById('cursor-dot');
    let tx = -200, ty = -200;
    let gx = -200, gy = -200;
    let dx = -200, dy = -200;

    window.addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
      document.body.classList.add('cursor-active');
    }, { passive: true });

    window.addEventListener('pointerleave', () => {
      document.body.classList.remove('cursor-active');
    });

    document.querySelectorAll('a, button, .interactive-target').forEach((el) => {
      el.addEventListener('pointerenter', () => document.body.classList.add('cursor-hover'));
      el.addEventListener('pointerleave', () => document.body.classList.remove('cursor-hover'));
    });

    function animateCursor() {
      gx += (tx - gx) * 0.1;
      gy += (ty - gy) * 0.1;
      dx += (tx - dx) * 0.34;
      dy += (ty - dy) * 0.34;
      if (glow) glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
      if (dot) dot.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      requestAnimationFrame(animateCursor);
    }
    requestAnimationFrame(animateCursor);

    // Subtle 3D tilt + Gemini radial spotlight inside Bento cards
    document.querySelectorAll('.tilt-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        const rx = (0.5 - py) * 5.2;
        const ry = (px - 0.5) * 5.2;
        card.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  // -------------------------------------------------------
  // GSAP 3D ScrollTrigger Choreography (Intro + Full Site)
  // -------------------------------------------------------
  function initScrollChoreography() {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
      return;
    }

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    // Act 1: Smooth iPhone-style 3D word-by-word entrance
    gsap.from('.js-s1-word', {
      y: 44,
      opacity: 0,
      rotateX: -52,
      z: -140,
      duration: 1.0,
      stagger: 0.16,
      ease: 'power3.out',
    });

    gsap.from('.js-s1-sub', {
      y: 26,
      opacity: 0,
      duration: 0.78,
      stagger: 0.065,
      delay: 0.38,
      ease: 'power2.out',
    });

    // Extended, buttery-smooth pinned 3D ScrollTrigger timeline
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '#story-stage',
        start: 'top top',
        end: '+=4200',
        scrub: 1.0,
        pin: true,
        anticipatePin: 1,
        onUpdate: (self) => {
          const fill = document.getElementById('story-progress-fill');
          if (fill) fill.style.width = `${Math.round(self.progress * 100)}%`;
        },
      },
    });

    tl.to('.aurora-orbit-top', { y: 120, scale: 1.35, ease: 'none', duration: 4 }, 0);
    tl.to('.aurora-orbit-bottom', { y: -120, scale: 1.35, ease: 'none', duration: 4 }, 0);
    tl.to('.aurora-orbit-mid', { scale: 1.8, opacity: 0.45, ease: 'none', duration: 4 }, 0);

    // Act 1 exit
    tl.to('.story-badge', { opacity: 0, y: -24, duration: 0.4 }, 0.15);
    tl.to('.story-act-1 .story-greeting', {
      scale: 0.86,
      rotateX: 30,
      y: -85,
      opacity: 0,
      duration: 0.8,
      ease: 'power2.in',
    }, 0.25);
    tl.to('.story-act-1 .story-sub-line', { opacity: 0, y: -36, duration: 0.55 }, 0.28);

    // Act 2: Glowing dot rises -> expands into full-screen Gemini circle
    tl.fromTo(
      '#intro-dot',
      { scale: 0.4, y: '34vh', opacity: 0 },
      { scale: 2.5, y: '0vh', opacity: 1, duration: 0.65, ease: 'power2.out' },
      0.4
    );
    tl.to('#intro-dot', { scale: 155, duration: 1.35, ease: 'power3.inOut' }, 1.0);

    tl.set('.story-act-2', { opacity: 1 }, 1.38);
    tl.fromTo(
      '.js-s2-item',
      { y: 46, opacity: 0, scale: 0.93 },
      { y: 0, opacity: 1, scale: 1, stagger: 0.15, duration: 0.72, ease: 'power3.out' },
      1.48
    );
    tl.to('.story-act-2', { opacity: 0, y: -60, scale: 0.92, duration: 0.6, ease: 'power2.in' }, 2.55);

    // Act 3: 3D App & Website Cards
    tl.set('.story-act-3', { opacity: 1 }, 2.85);
    tl.fromTo(
      '.js-s3-card-left',
      { x: -130, y: 70, rotateY: 26, rotateX: 10, opacity: 0, scale: 0.88 },
      { x: 0, y: 0, rotateY: 0, rotateX: 0, opacity: 1, scale: 1, duration: 0.95, ease: 'power3.out' },
      2.92
    );
    tl.fromTo(
      '.js-s3-card-right',
      { x: 130, y: 70, rotateY: -26, rotateX: 10, opacity: 0, scale: 0.88 },
      { x: 0, y: 0, rotateY: 0, rotateX: 0, opacity: 1, scale: 1, duration: 0.95, ease: 'power3.out' },
      3.05
    );
    tl.to('.story-act-3', { opacity: 0, y: -70, scale: 0.92, duration: 0.68, ease: 'power2.in' }, 4.55);

    // Act 4: Thanks word-by-word moment
    tl.set('.story-act-4', { opacity: 1 }, 4.92);
    tl.fromTo(
      '.js-s4-word',
      { y: 46, opacity: 0, rotateX: -44 },
      { y: 0, opacity: 1, rotateX: 0, stagger: 0.16, duration: 0.72, ease: 'power3.out' },
      4.98
    );
    tl.fromTo('.js-s4-sub', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out' }, 5.65);
    tl.to('.story-act-4, #intro-dot', { opacity: 0, duration: 0.65, ease: 'power2.in' }, 6.45);

    // Post-intro Bento scroll animations
    gsap.utils.toArray('.gsap-head').forEach((head) => {
      gsap.from(head, {
        y: 36,
        opacity: 0,
        duration: 0.85,
        ease: 'power3.out',
        scrollTrigger: { trigger: head, start: 'top 86%', toggleActions: 'play none none reverse' },
      });
    });

    gsap.utils.toArray('.gsap-card').forEach((card, i) => {
      gsap.from(card, {
        y: 44,
        opacity: 0,
        scale: 0.96,
        rotateX: -6,
        duration: 0.82,
        delay: (i % 3) * 0.06,
        ease: 'power3.out',
        scrollTrigger: { trigger: card, start: 'top 88%', toggleActions: 'play none none reverse' },
      });
    });

    gsap.from('.gsap-subject', {
      y: 50,
      opacity: 0,
      scale: 0.92,
      duration: 0.78,
      stagger: 0.09,
      ease: 'power3.out',
      scrollTrigger: { trigger: '.subjects-grid', start: 'top 84%', toggleActions: 'play none none reverse' },
    });

    // Subtle parallax inside feature/hero photos
    gsap.utils.toArray('.gsap-parallax').forEach((img) => {
      gsap.fromTo(
        img,
        { scale: 1.12, yPercent: -5 },
        {
          scale: 1.12,
          yPercent: 5,
          ease: 'none',
          scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.9 },
        }
      );
    });

    // Counter animation for "60 pages per upload"
    document.querySelectorAll('.js-counter').forEach((el) => {
      const target = parseInt(el.getAttribute('data-target') || '60', 10);
      const obj = { val: 0 };
      gsap.to(obj, {
        val: target,
        duration: 1.2,
        ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        onUpdate: () => {
          el.textContent = String(Math.round(obj.val));
        },
      });
    });
  }

  applyReleaseToDom();
  fetchLatestRelease();

  if (document.readyState === 'complete') {
    initScrollChoreography();
  } else {
    window.addEventListener('load', initScrollChoreography, { once: true });
  }
})();
