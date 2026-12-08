/* ============================================================
   LUCKY NAKOLA PORTFOLIO — Interaction Engine
   Vanilla ES6+ | Zero Dependencies | Production-Ready
   ============================================================ */

(function () {
  'use strict';

  // --- Configuration ---
  const CONFIG = {
    scrollThreshold: 50,
    revealThreshold: 0.12,
    counterDuration: 2000,
    typingSpeed: 80,
    typingDeleteSpeed: 50,
    typingPause: 2000,
  };

  // --- Utilities ---
  function debounce(fn, delay) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // --- Page Loader ---
  // Fade the loader out as soon as the DOM is ready. Waiting for window "load"
  // kept the whole page behind a spinner until every image had downloaded
  // (up to 3 s), which visitors and Core Web Vitals both feel as a slow page.
  function initLoader() {
    const loader = document.querySelector('.page-loader');
    if (!loader) return;

    requestAnimationFrame(() => {
      loader.classList.add('hidden');
      document.body.classList.remove('loading');
    });
  }

  // --- Navbar Scroll Behavior ---
  function initNavbar() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    const update = () => {
      if (window.scrollY > CONFIG.scrollThreshold) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    };

    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  // --- Active Page Detection ---
  function initActiveNav() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const links = document.querySelectorAll('.nav-link[data-page]');

    links.forEach(link => {
      const page = link.getAttribute('data-page');
      const isHome = (page === 'home' && (currentPage === 'index.html' || currentPage === ''));

      if (isHome || currentPage.startsWith(page)) {
        link.classList.add('active');
      }
    });
  }

  // --- Mobile Menu ---
  function initMobileMenu() {
    const btn = document.getElementById('mobile-menu-btn');
    const menu = document.getElementById('mobile-menu');
    if (!btn || !menu) return;

    const hamburger = btn.querySelector('.hamburger');

    function toggle() {
      const isOpen = menu.classList.contains('open');
      menu.classList.toggle('open');
      hamburger?.classList.toggle('active');
      document.body.style.overflow = isOpen ? '' : 'hidden';
      btn.setAttribute('aria-expanded', !isOpen);
    }

    btn.addEventListener('click', toggle);

    // Close on link click
    menu.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        menu.classList.remove('open');
        hamburger?.classList.remove('active');
        document.body.style.overflow = '';
        btn.setAttribute('aria-expanded', 'false');
      });
    });

    // Close on Escape
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu.classList.contains('open')) {
        toggle();
      }
    });
  }

  // --- Scroll Reveal ---
  function initScrollReveal() {
    if (prefersReducedMotion()) {
      document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale, .stagger-children')
        .forEach(el => el.classList.add('visible'));
      return;
    }

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: CONFIG.revealThreshold, rootMargin: '0px 0px -40px 0px' }
    );

    document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale, .stagger-children')
      .forEach(el => observer.observe(el));
  }

  // --- Counter Animation ---
  function initCounters() {
    // The HTML already holds each final figure ("10+"), so crawlers, no-JS and
    // reduced-motion visitors read the real number; the count-up starts from 0
    // only on its first animation frame, once the figure is on screen.
    const counters = document.querySelectorAll('[data-count]');
    if (!counters.length || prefersReducedMotion()) return;

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );

    counters.forEach(el => observer.observe(el));
  }

  function animateCounter(el) {
    const target = parseInt(el.getAttribute('data-count'), 10);
    const suffix = el.getAttribute('data-suffix') || '';
    const duration = CONFIG.counterDuration;
    const startTime = performance.now();

    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * target);

      el.textContent = current + suffix;

      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }

    requestAnimationFrame(update);
  }

  // --- Typing Effect ---
  function initTyping() {
    const el = document.getElementById('typing-text');
    if (!el) return;

    if (prefersReducedMotion()) {
      const words = JSON.parse(el.getAttribute('data-words') || '[]');
      el.textContent = words[0] || '';
      return;
    }

    const words = JSON.parse(el.getAttribute('data-words') || '[]');
    if (!words.length) return;

    let wordIndex = 0;
    let charIndex = 0;
    let isDeleting = false;

    function type() {
      const currentWord = words[wordIndex];

      if (isDeleting) {
        charIndex--;
        el.textContent = currentWord.substring(0, charIndex);
      } else {
        charIndex++;
        el.textContent = currentWord.substring(0, charIndex);
      }

      let delay = isDeleting ? CONFIG.typingDeleteSpeed : CONFIG.typingSpeed;

      if (!isDeleting && charIndex === currentWord.length) {
        delay = CONFIG.typingPause;
        isDeleting = true;
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        wordIndex = (wordIndex + 1) % words.length;
        delay = CONFIG.typingSpeed;
      }

      setTimeout(type, delay);
    }

    type();
  }

  // --- Scroll-to-Top ---
  function initScrollTop() {
    const btn = document.querySelector('.scroll-top-btn');
    if (!btn) return;

    const toggle = () => {
      if (window.scrollY > 400) {
        btn.classList.add('visible');
      } else {
        btn.classList.remove('visible');
      }
    };

    window.addEventListener('scroll', toggle, { passive: true });
    toggle();

    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // --- Smooth Scroll for Anchor Links ---
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(link => {
      link.addEventListener('click', e => {
        const id = link.getAttribute('href');
        if (id === '#') return;
        const target = document.querySelector(id);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });
  }

  // --- Project Filter ---
  function initProjectFilter() {
    const buttons = document.querySelectorAll('.filter-btn');
    const cards = document.querySelectorAll('.project-item');
    if (!buttons.length || !cards.length) return;

    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-filter');

        buttons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        cards.forEach(card => {
          const category = card.getAttribute('data-category');
          const show = filter === 'all' || category === filter;

          if (show) {
            card.style.display = '';
            requestAnimationFrame(() => {
              card.style.opacity = '1';
              card.style.transform = 'translateY(0)';
            });
          } else {
            card.style.opacity = '0';
            card.style.transform = 'translateY(20px)';
            setTimeout(() => { card.style.display = 'none'; }, 300);
          }
        });
      });
    });
  }

  // --- Form Submission (FormSubmit.co) ---
  function initForms() {
    const forms = document.querySelectorAll('.contact-form');
    forms.forEach(form => {
      form.addEventListener('submit', e => {
        e.preventDefault();

        // Honeypot: if a bot filled this hidden field, silently drop the submission
        const honey = form.querySelector('[name="_honey"]');
        if (honey && honey.value) return;

        let isValid = true;
        form.querySelectorAll('[required]').forEach(input => {
          if (!input.value.trim()) {
            isValid = false;
            input.classList.add('border-red-500');
          } else {
            input.classList.remove('border-red-500');
          }
        });

        if (!isValid) return;

        const endpoint = form.dataset.formsubmitEndpoint;
        const btn = form.querySelector('button[type="submit"]');
        const status = form.querySelector('.form-status');
        const originalText = btn.textContent;

        btn.textContent = 'Sending...';
        btn.disabled = true;
        btn.classList.remove('btn-sent', 'btn-error');

        fetch(endpoint, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new FormData(form),
        })
          .then(res => {
            if (!res.ok) throw new Error('Request failed');
            btn.textContent = 'Sent ✓';
            btn.classList.add('btn-sent');
            if (status) {
              status.textContent = "Message sent — I'll get back to you within 24 hours.";
              status.classList.remove('hidden', 'text-red-400');
              status.classList.add('text-emerald-400');
            }
            form.reset();
          })
          .catch(() => {
            btn.textContent = 'Failed — Try Again';
            btn.classList.add('btn-error');
            if (status) {
              status.textContent = 'Something went wrong. Please email me directly instead.';
              status.classList.remove('hidden', 'text-emerald-400');
              status.classList.add('text-red-400');
            }
          })
          .finally(() => {
            setTimeout(() => {
              btn.textContent = originalText;
              btn.disabled = false;
              btn.classList.remove('btn-sent', 'btn-error');
            }, 3000);
          });
      });
    });
  }

  // --- Print Resume Button ---
  function initPrintButton() {
    const btn = document.getElementById('print-resume-btn');
    if (!btn) return;
    btn.addEventListener('click', () => window.print());
  }

  // --- Lazy Image Load ---
  function initLazyImages() {
    document.querySelectorAll('img[loading="lazy"]').forEach(img => {
      if (img.complete) {
        img.classList.add('loaded');
      } else {
        img.addEventListener('load', () => img.classList.add('loaded'), { once: true });
      }
    });
  }

  // --- Parallax (Hero only) ---
  function initParallax() {
    if (prefersReducedMotion()) return;

    const hero = document.querySelector('.hero-gradient');
    if (!hero) return;

    const orbs = hero.querySelectorAll('.orb');
    if (!orbs.length) return;

    window.addEventListener('scroll', () => {
      const scrolled = window.scrollY;
      if (scrolled > window.innerHeight) return; // Skip when out of view

      orbs.forEach((orb, i) => {
        const speed = 0.15 + i * 0.08;
        orb.style.transform = `translateY(${scrolled * speed}px)`;
      });
    }, { passive: true });
  }

  // --- Service Tabs ---
  function initServiceTabs() {
    const tabs = document.querySelectorAll('.svc-tab');
    const panels = document.querySelectorAll('.svc-panel');
    if (!tabs.length) return;

    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        const target = tab.dataset.tab;
        panels.forEach(p => {
          const isActive = p.id === 'panel-' + target;
          p.classList.toggle('active', isActive);
          p.hidden = !isActive;
        });
      });
    });
  }

  // --- Cost Estimator ---
  function initCostEstimator() {
    const calc = document.getElementById('cost-calculator');
    if (!calc) return;

    const totalEl = document.getElementById('est-total');
    const pagesSlider = document.getElementById('est-pages');
    const pagesVal = document.getElementById('est-pages-val');
    const nonprofitCheck = document.getElementById('est-nonprofit');

    function selectOne(group, el) {
      calc.querySelectorAll('.' + group).forEach(b => b.classList.remove('active'));
      el.classList.add('active');
    }

    // Project type buttons
    calc.querySelectorAll('.est-option').forEach(btn => {
      btn.addEventListener('click', () => { selectOne('est-option', btn); recalc(); });
    });

    // Complexity buttons
    calc.querySelectorAll('.est-complexity').forEach(btn => {
      btn.addEventListener('click', () => { selectOne('est-complexity', btn); recalc(); });
    });

    // Urgency buttons
    calc.querySelectorAll('.est-urgency').forEach(btn => {
      btn.addEventListener('click', () => { selectOne('est-urgency', btn); recalc(); });
    });

    // Pages slider
    pagesSlider.addEventListener('input', () => {
      pagesVal.textContent = pagesSlider.value + (pagesSlider.value === '1' ? ' page' : ' pages');
      recalc();
    });

    // Feature checkboxes
    calc.querySelectorAll('.est-check input').forEach(cb => {
      cb.addEventListener('change', recalc);
    });

    // Nonprofit discount
    nonprofitCheck.addEventListener('change', recalc);

    function recalc() {
      const activeType = calc.querySelector('.est-option.active');
      const base = parseInt(activeType?.dataset.base || '15000', 10);
      const pages = parseInt(pagesSlider.value, 10);
      const pageCost = pages * 1500;

      let featureCost = 0;
      calc.querySelectorAll('.est-check input:checked').forEach(cb => {
        featureCost += parseInt(cb.value, 10);
      });

      const complexity = parseFloat(calc.querySelector('.est-complexity.active')?.dataset.multiplier || '1');
      const urgency = parseFloat(calc.querySelector('.est-urgency.active')?.dataset.multiplier || '1');
      const discount = nonprofitCheck.checked ? 0.85 : 1;

      let total = (base + pageCost + featureCost) * complexity * urgency * discount;
      total = Math.round(total / 500) * 500; // round to nearest 500

      totalEl.textContent = 'Ksh ' + total.toLocaleString('en-KE');
    }

    recalc();
  }

  // --- Initialize Everything ---
  function init() {
    initLoader();
    initNavbar();
    initActiveNav();
    initMobileMenu();
    initScrollReveal();
    initCounters();
    initTyping();
    initScrollTop();
    initSmoothScroll();
    initProjectFilter();
    initForms();
    initLazyImages();
    initParallax();
    initServiceTabs();
    initCostEstimator();
    initPrintButton();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
