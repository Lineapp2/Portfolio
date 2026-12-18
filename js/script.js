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

// Knapper supplerer almindelig scrolling med finger og tastatur.
function addPanButton(parent, area, direction, icon, label, dx, dy) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pan-control pan-' + direction;
  button.textContent = icon;
  button.setAttribute('aria-label', label);
  if (direction === 'left') parent.prepend(button);
  else parent.append(button);
  button.onclick = () => area.scrollBy({
    left: dx * area.clientWidth * .75, top: dy * area.clientHeight * .75,
    behavior: reduceMotion ? 'instant' : 'smooth'
  });
  function update() {
    const pos = dx ? area.scrollLeft : area.scrollTop;
    const max = dx ? area.scrollWidth - area.clientWidth : area.scrollHeight - area.clientHeight;
    button.disabled = dx + dy < 0 ? pos <= 1 : pos >= max - 1;
  }
  area.addEventListener('scroll', update, {passive:true});
  new ResizeObserver(update).observe(area);
  document.fonts.ready.then(update);
  window.addEventListener('load', update);
}
document.querySelectorAll('.case-tabs').forEach(area => {
  const strip = document.createElement('div');
  strip.className = 'tab-strip';
  area.before(strip);
  strip.append(area);
  addPanButton(strip, area, 'left', '←', 'Vis tidligere kategorier', -1, 0);
  addPanButton(strip, area, 'right', '→', 'Vis flere kategorier', 1, 0);
});
document.querySelectorAll('.limitless').forEach(board => {
  const area = board.querySelector('.limitless-viewport');
  const back = document.createElement('a');
  back.href = '../index.html?skipIntro#projekter';
  back.textContent = '← Tilbage';
  back.className = 'board-back';
  board.append(back);
  function centerBoard() {
    if (desktopLayout.matches) return;
    area.scrollLeft = (area.scrollWidth - area.clientWidth) / 2;
    area.scrollTop = (area.scrollHeight - area.clientHeight) / 2;
  }
  const image = area.querySelector('img');
  if (image.complete) centerBoard();
  else image.addEventListener('load', centerBoard);
  desktopLayout.addEventListener('change', centerBoard);
  addPanButton(board, area, 'left', '←', 'Rul til venstre', -1, 0);
  addPanButton(board, area, 'right', '→', 'Rul til højre', 1, 0);
  addPanButton(board, area, 'up', '↑', 'Rul op', 0, -1);
  addPanButton(board, area, 'down', '↓', 'Rul ned', 0, 1);
});
