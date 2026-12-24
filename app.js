(() => {
  const RELEASE_REPO = 'arvind90782-hash/Sangrah-app';
  const FALLBACK_VERSION = 'v1.0.18';
  const FALLBACK_APK_NAME = 'Sangrah-v1.0.18.apk';
  const FALLBACK_APK_URL = `https://github.com/${RELEASE_REPO}/releases/download/${FALLBACK_VERSION}/${FALLBACK_APK_NAME}`;
  const FALLBACK_SIZE_BYTES = 20630592;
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
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  }

  function formatDate(iso) {
    if (!iso) return 'Latest Release';
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('en-IN', {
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
    document.querySelectorAll('.js-apk-version-big').forEach((el) => {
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
      // Silently keep verified fallback URL so download always works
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

  // Bind direct download handlers
  document.querySelectorAll('.js-apk-download').forEach((link) => {
    link.addEventListener('click', triggerDirectDownload);
  });

  // Copy contact number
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

  // Smooth scroll reveal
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
})();
