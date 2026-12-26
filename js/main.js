
/* FreshFold Laundry – site script (no frameworks needed)
   ───────────────────────────────────────────────────────
   Change these two values to your real WhatsApp number and email.
   (Also find & replace them in the .html files – they appear in the footer and contact cards.) */
const WHATSAPP_NUMBER = '919876543210'; // country code + number, digits only
const EMAIL = 'hello@freshfold.example';

(function () {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const svg = (paths, size = 24) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const ICONS = {
    menu: svg('<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>'),
    close: svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),
    plus: svg('<path d="M5 12h14"/><path d="M12 5v14"/>', 18),
    minus: svg('<path d="M5 12h14"/>', 18),
    check: svg('<path d="M20 6 9 17l-5-5"/>', 28),
  };
  const whatsappLink = (msg) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  const todayLocal = () => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  };

  /* Year in footer */
  $$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));

  /* Navbar shadow on scroll */
  const navbar = $('.navbar');
  const onScroll = () => navbar && navbar.classList.toggle('navbar--scrolled', window.scrollY > 12);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Services dropdown (desktop) */
  $$('.dropdown').forEach((dd) => {
    let timer;
    const open = () => { clearTimeout(timer); dd.classList.add('is-open'); };
    const close = () => { timer = setTimeout(() => dd.classList.remove('is-open'), 120); };
    dd.addEventListener('mouseenter', open);
    dd.addEventListener('mouseleave', close);
    dd.addEventListener('focusin', open);
    dd.addEventListener('focusout', (e) => { if (!dd.contains(e.relatedTarget)) dd.classList.remove('is-open'); });
  });

  /* Mobile menu */
  const menu = $('#mobile-menu');
  const toggle = $('.navbar__toggle');
  if (menu && toggle) {
    ICONS.menu = toggle.innerHTML; // keep the page's own menu icon
    const focusables = () => $$('a, button:not(.mobile-menu__backdrop)', menu);
    const setMenu = (open) => {
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', String(!open));
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      toggle.innerHTML = open ? ICONS.close : ICONS.menu;
      document.body.style.overflow = open ? 'hidden' : '';
      focusables().forEach((el) => (el.tabIndex = open ? 0 : -1));
      $$('.mobile-menu__item', menu).forEach((it, i) => (it.style.transitionDelay = open ? `${60 + i * 35}ms` : '0ms'));
    };
    toggle.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
    $('.mobile-menu__backdrop', menu)?.addEventListener('click', () => setMenu(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { setMenu(false); $$('.dropdown').forEach((d) => d.classList.remove('is-open')); }
    });
    $$('.mobile-menu__expand', menu).forEach((btn) => {
      btn.addEventListener('click', () => {
        const sub = btn.closest('.mobile-menu__item').querySelector('.mobile-menu__sub');
        const open = sub.hidden;
        sub.hidden = !open;
        btn.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', String(open));
      });
    });
  }

  /* Fade-in on scroll */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  /* FAQ accordion */
  $$('.faq__item').forEach((item) => {
    const btn = $('.faq__q', item);
    btn.addEventListener('click', () => {
      const willOpen = btn.getAttribute('aria-expanded') !== 'true';
      $$('.faq__item').forEach((other) => {
        const b = $('.faq__q', other);
        const open = other === item && willOpen;
        other.classList.toggle('is-open', open);
        b.setAttribute('aria-expanded', String(open));
        $('.faq__a', other).hidden = !open;
        b.querySelector('svg').outerHTML = open ? ICONS.minus : ICONS.plus;
      });
    });
  });

  /* Shows a "done" message inside a form card, with a button to go back to the form */
  function showSuccess(form, title, text, backLabel) {
    const card = form.parentElement;
    const box = document.createElement('div');
    box.className = 'form-success';
    box.innerHTML =
      `<span class="icon-badge icon-badge--lg">${ICONS.check}</span><h3></h3><p></p>` +
      `<button type="button" class="btn btn--secondary btn--md"></button>`;
    box.querySelector('h3').textContent = title;
    box.querySelector('p').textContent = text;
    box.querySelector('button').textContent = backLabel;
    box.querySelector('button').addEventListener('click', () => { box.replaceWith(form); });
    form.replaceWith(box);
    card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* Book a Pickup form → WhatsApp message */
  const booking = $('#booking-form');
  if (booking) {
    const date = booking.elements.date;
    date.min = todayLocal();
    if (!date.value || date.value < date.min) date.value = date.min;

    const chips = $$('input[name="services"]', booking);
    const syncChip = (cb) => cb.closest('.chip').classList.toggle('is-on', cb.checked);
    const preset = new URLSearchParams(location.search).get('service');
    chips.forEach((cb) => {
      cb.checked = cb.value === preset;
      syncChip(cb);
      cb.addEventListener('change', () => { syncChip(cb); hideError(); });
    });

    let errorEl;
    const hideError = () => errorEl && errorEl.remove();
    booking.addEventListener('submit', (e) => {
      e.preventDefault();
      const chosen = chips.filter((c) => c.checked);
      if (!chosen.length) {
        if (!errorEl) {
          errorEl = document.createElement('p');
          errorEl.className = 'form__error';
          errorEl.setAttribute('role', 'alert');
          errorEl.textContent = 'Please choose at least one service.';
        }
        $('.chips', booking).after(errorEl);
        return;
      }
      const f = booking.elements;
      const names = chosen.map((c) => c.closest('.chip').textContent.trim()).join(', ');
      const msg =
        'New pickup request\n' +
        `Name: ${f.name.value}\nPhone: ${f.phone.value}\nAddress: ${f.address.value}\n` +
        `Services: ${names}\nPickup: ${f.date.value}, ${f.slot.value}` +
        (f.notes.value ? `\nNotes: ${f.notes.value}` : '');
      window.open(whatsappLink(msg), '_blank', 'noopener');
      showSuccess(booking, 'Almost done!',
        'Send the pre-filled WhatsApp message to confirm your pickup. Our team will reply with confirmation.',
        'Edit booking');
    });
  }

  /* Contact form → email app */
  const contact = $('#contact-form');
  if (contact) {
    contact.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = contact.elements;
      const body = `Name: ${f.name.value}\nEmail: ${f.email.value}\nPhone: ${f.phone.value}\n\n${f.message.value}`;
      window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent('Website enquiry')}&body=${encodeURIComponent(body)}`;
      const first = f.name.value.trim().split(' ')[0] || 'there';
      showSuccess(contact, `Thanks, ${first}!`,
        "Your email app should have opened with your message. We'll get back to you shortly.",
        'Send another message');
    });
  }
})();
