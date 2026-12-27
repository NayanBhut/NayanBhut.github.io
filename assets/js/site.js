/* Nayan Bhut — site behaviour. No dependencies. */
(function () {
  'use strict';

  var root = document.documentElement;
  var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  /* ----------------------------------------------------------------------
     Sticky header: hairline once the page moves
     ---------------------------------------------------------------------- */
  var header = document.querySelector('[data-header]');
  var ticking = false;

  function onScrollHeader() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 8);
    ticking = false;
  }

  window.addEventListener(
    'scroll',
    function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(onScrollHeader);
      }
    },
    { passive: true }
  );
  onScrollHeader();

  /* ----------------------------------------------------------------------
     Theme: system by default, explicit choice remembered
     ---------------------------------------------------------------------- */
  var themeToggle = document.querySelector('[data-theme-toggle]');

  function effectiveTheme() {
    var explicit = root.getAttribute('data-theme');
    if (explicit === 'light' || explicit === 'dark') return explicit;
    return darkQuery.matches ? 'dark' : 'light';
  }

  function syncThemeLabel() {
    if (!themeToggle) return;
    var next = effectiveTheme() === 'dark' ? 'light' : 'dark';
    var label = 'Switch to ' + next + ' theme';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.setAttribute('title', label);
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = effectiveTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try {
        localStorage.setItem('theme', next);
      } catch (e) {}
      syncThemeLabel();
    });
  }

  if (darkQuery.addEventListener) {
    darkQuery.addEventListener('change', syncThemeLabel);
  } else if (darkQuery.addListener) {
    darkQuery.addListener(syncThemeLabel);
  }

  window.addEventListener('storage', function (event) {
    if (event.key !== 'theme') return;
    if (event.newValue === 'light' || event.newValue === 'dark') {
      root.setAttribute('data-theme', event.newValue);
    } else {
      root.removeAttribute('data-theme');
    }
    syncThemeLabel();
  });

  syncThemeLabel();

  /* ----------------------------------------------------------------------
     Mobile menu: a small panel, never a full-screen layer
     ---------------------------------------------------------------------- */
  var navToggle = document.querySelector('[data-nav-toggle]');
  var mobileNav = document.querySelector('[data-mobile-nav]');

  function setMenu(open) {
    if (!navToggle || !mobileNav) return;
    mobileNav.hidden = !open;
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  if (navToggle && mobileNav) {
    navToggle.addEventListener('click', function () {
      setMenu(mobileNav.hidden);
    });

    mobileNav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setMenu(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !mobileNav.hidden) {
        setMenu(false);
        navToggle.focus();
      }
    });

    document.addEventListener('click', function (event) {
      if (mobileNav.hidden) return;
      if (event.target.closest('[data-header]')) return;
      setMenu(false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 960) setMenu(false);
    });
  }

  /* ----------------------------------------------------------------------
     Scroll spy for the section menu
     ---------------------------------------------------------------------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  var spyLinks = navLinks.filter(function (link) {
    return link.hash && link.hash.length > 1 && document.querySelector(link.hash);
  });

  if (spyLinks.length) {
    var spyTicking = false;

    function updateSpy() {
      var offset = (header ? header.offsetHeight : 64) + 140;
      var current = null;

      spyLinks.forEach(function (link) {
        var section = document.querySelector(link.hash);
        if (section && section.getBoundingClientRect().top + window.scrollY - offset <= window.scrollY) {
          current = link;
        }
      });

      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        var contactLink = spyLinks.filter(function (link) {
          return link.hash === '#contact';
        })[0];
        if (contactLink) current = contactLink;
      }

      spyLinks.forEach(function (link) {
        link.classList.toggle('is-active', link === current);
      });
      spyTicking = false;
    }

    window.addEventListener(
      'scroll',
      function () {
        if (!spyTicking) {
          spyTicking = true;
          window.requestAnimationFrame(updateSpy);
        }
      },
      { passive: true }
    );
    updateSpy();
  }

  /* ----------------------------------------------------------------------
     Copy email
     ---------------------------------------------------------------------- */
  var copyButtons = Array.prototype.slice.call(document.querySelectorAll('[data-copy]'));

  function legacyCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  copyButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      var text = button.getAttribute('data-copy') || '';
      var status = document.querySelector('[data-copy-status]');
      var copyIcon = button.querySelector('[data-copy-icon]');
      var doneIcon = button.querySelector('[data-copy-done]');

      function finish(ok) {
        if (status) {
          status.textContent = ok ? 'Copied to clipboard' : 'Copy failed — select the address above';
        }
        if (copyIcon && doneIcon) {
          copyIcon.hidden = ok;
          doneIcon.hidden = !ok;
          window.setTimeout(function () {
            copyIcon.hidden = false;
            doneIcon.hidden = true;
            if (status) status.textContent = '';
          }, 2500);
        }
      }

      if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(
          function () {
            finish(true);
          },
          function () {
            finish(legacyCopy(text));
          }
        );
      } else {
        finish(legacyCopy(text));
      }
    });
  });

  /* ----------------------------------------------------------------------
     Motion: the head script sets .motion-ok only when motion is welcome.
     This flag tells it site.js is alive so the CSS never stays hidden.
     ---------------------------------------------------------------------- */
  var motionOk = root.classList.contains('motion-ok');
  root.classList.add('motion-ready');

  /* ----------------------------------------------------------------------
     Reading progress: a 2px accent line at the top of the page
     ---------------------------------------------------------------------- */
  var progressBar = document.querySelector('[data-scroll-progress]');
  var progressTicking = false;

  function updateProgress() {
    progressTicking = false;
    if (!progressBar) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progressBar.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
  }

  if (progressBar) {
    window.addEventListener(
      'scroll',
      function () {
        if (!progressTicking) {
          progressTicking = true;
          window.requestAnimationFrame(updateProgress);
        }
      },
      { passive: true }
    );
    window.addEventListener('resize', updateProgress, { passive: true });
    updateProgress();
  }

  /* ----------------------------------------------------------------------
     Scroll reveal: [data-motion] rises into place once, when it enters view
     ---------------------------------------------------------------------- */
  var motionEls = Array.prototype.slice.call(document.querySelectorAll('[data-motion]'));

  if (motionEls.length && motionOk && 'IntersectionObserver' in window) {
    try {
      var revealObserver = new IntersectionObserver(
        function (entries, observer) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-inview');
            observer.unobserve(entry.target);
          });
        },
        { rootMargin: '0px 0px -6% 0px', threshold: 0.05 }
      );

      motionEls.forEach(function (el) {
        revealObserver.observe(el);
      });

      // Safety net: anything at or above the fold is never left hidden.
      window.setTimeout(function () {
        var fold = window.innerHeight + 80;
        motionEls.forEach(function (el) {
          if (el.getBoundingClientRect().top < fold) el.classList.add('is-inview');
        });
      }, 1600);
    } catch (e) {
      root.classList.remove('motion-ok');
      motionEls.forEach(function (el) {
        el.classList.add('is-inview');
      });
    }
  } else {
    motionEls.forEach(function (el) {
      el.classList.add('is-inview');
    });
  }

  /* ----------------------------------------------------------------------
     Custom cursor: fine pointers only, and only when motion is allowed
     ---------------------------------------------------------------------- */
  function initCursor() {
    if (!motionOk) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    var dot = document.createElement('div');
    dot.className = 'cursor-dot';
    dot.setAttribute('aria-hidden', 'true');

    var ring = document.createElement('div');
    ring.className = 'cursor-ring';
    ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML = '<span class="cursor-ring-inner"></span><span class="cursor-label"></span>';

    document.body.appendChild(dot);
    document.body.appendChild(ring);
    root.classList.add('has-cursor');

    var label = ring.querySelector('.cursor-label');
    var targetX = -100;
    var targetY = -100;
    var currentX = -100;
    var currentY = -100;
    var raf = 0;
    var shown = false;

    function place() {
      ring.style.transform = 'translate3d(' + currentX + 'px,' + currentY + 'px,0)';
    }

    function render() {
      raf = 0;
      var dx = targetX - currentX;
      var dy = targetY - currentY;
      currentX += dx * 0.18;
      currentY += dy * 0.18;
      if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15) {
        place();
        raf = window.requestAnimationFrame(render);
      } else {
        currentX = targetX;
        currentY = targetY;
        place();
      }
    }

    function show() {
      if (shown) return;
      shown = true;
      dot.classList.add('is-visible');
      ring.classList.add('is-visible');
    }

    function hide() {
      shown = false;
      dot.classList.remove('is-visible');
      ring.classList.remove('is-visible');
    }

    function setState(target) {
      var el = target && target.closest ? target : null;
      var view = el && el.closest('[data-cursor-label]');
      var link = el && el.closest('a[href], button, [role="button"]');

      ring.classList.toggle('is-view', !!view);
      ring.classList.toggle('is-link', !!link && !view);
      dot.classList.toggle('is-view', !!view);
      label.textContent = view ? view.getAttribute('data-cursor-label') || 'View' : '';
    }

    document.addEventListener(
      'pointermove',
      function (event) {
        if (event.pointerType === 'touch') return;
        targetX = event.clientX;
        targetY = event.clientY;
        dot.style.transform = 'translate3d(' + targetX + 'px,' + targetY + 'px,0)';
        if (!shown) {
          currentX = targetX;
          currentY = targetY;
          place();
          show();
        }
        setState(event.target);
        if (!raf) raf = window.requestAnimationFrame(render);
      },
      { passive: true }
    );

    // Scrolling moves a new element under a still pointer; keep the state honest.
    window.addEventListener(
      'scroll',
      function () {
        if (!shown) return;
        var under = document.elementFromPoint(targetX, targetY);
        if (under && under !== document.documentElement && under !== document.body) setState(under);
      },
      { passive: true }
    );

    document.documentElement.addEventListener('pointerleave', hide);
    window.addEventListener('blur', hide);
  }

  initCursor();
})();
