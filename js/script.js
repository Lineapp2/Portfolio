const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.main-navigation');

menuButton?.addEventListener('click', () => {
  const isOpen = navigation.classList.toggle('is-open');
  menuButton.setAttribute('aria-expanded', String(isOpen));
  menuButton.querySelector('span:last-child').textContent = isOpen ? '×' : '☰';
});

navigation?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    navigation.classList.remove('is-open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.querySelector('span:last-child').textContent = '☰';
  });
});

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const skipIntro = window.location.search.includes('skipIntro') || window.location.hash.length > 0;
if (document.body.classList.contains('intro-active') && !reduceMotion && !skipIntro) {
  window.setTimeout(() => document.body.classList.remove('intro-active'), 3900);
} else {
  document.body.classList.remove('intro-active');
}

function updateDesktopSectionLinks() {
  const isDesktop = window.matchMedia('(min-width: 701px)').matches;
  document.querySelectorAll('.main-navigation a').forEach((link) => {
    if (!link.dataset.mobileHref) link.dataset.mobileHref = link.getAttribute('href');
    const label = link.textContent.trim().toLowerCase();
    const target = { projekter: 'projekter', 'om mig': 'om-mig', kompetencer: 'kompetencer', 'kontakt mig': 'kontakt' }[label];
    const onHome = window.location.pathname.endsWith('/index.html') || window.location.pathname.endsWith('/');
    if (isDesktop && target && onHome) {
      link.setAttribute('href', `#${target}`);
    } else if (isDesktop && target && !window.location.pathname.endsWith('/index.html') && !window.location.pathname.endsWith('/')) {
      link.setAttribute('href', `../index.html#${target}`);
    } else if (link.dataset.mobileHref) {
      link.setAttribute('href', link.dataset.mobileHref);
    }
  });
}
updateDesktopSectionLinks();
window.addEventListener('resize', updateDesktopSectionLinks);

const desktopLayout = window.matchMedia('(min-width: 701px)');
function updateFooterLinks() {
  document.querySelectorAll('.site-footer a[data-mobile-href]').forEach((link) => {
    link.dataset.desktopHref ||= link.getAttribute('href');
    link.href = desktopLayout.matches ? link.dataset.desktopHref : link.dataset.mobileHref;
  });
}
updateFooterLinks();
desktopLayout.addEventListener('change', updateFooterLinks);

document.querySelectorAll('.case-tabs').forEach((tabList) => {
  const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
  function selectTab(selected) {
    tabs.forEach((tab) => {
      const active = tab === selected;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    });
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (event) => {
      const next = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      selectTab(tabs[next]);
      tabs[next].focus();
    });
  });
});

document.querySelectorAll('[data-contact-form]').forEach((form) => {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const status = form.querySelector('.form-note');
    button.disabled = true;
    status.hidden = false;
    status.textContent = 'Sender din besked…';
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new URLSearchParams(new FormData(form))
      });
      const result = await response.json();
      status.textContent = result.message;
      if (response.ok && result.sent === true) form.reset();
    } catch {
      status.textContent = 'Kunne ikke bekræfte afsendelsen. Din besked står stadig i formularen.';
    } finally {
      button.disabled = false;
    }
  });
});

document.querySelectorAll('.limitless').forEach((board) => {
  const panel = board.querySelector('.limitless-reveal');
  if (reduceMotion) {
    panel.hidden = false;
  } else {
    window.setTimeout(() => {
      panel.hidden = false;
      panel.classList.add('is-revealed');
    }, 3500);
  }
});
