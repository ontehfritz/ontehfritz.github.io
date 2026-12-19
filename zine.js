'use strict';

// Each section has a permanent URL. The navigation also works without scripts.
const menu = document.querySelector('#menu');
const nav = document.querySelector('#nav');
const compact = matchMedia('(max-width: 800px)');
function setMenu(open) {
  menu.hidden = !compact.matches;
  nav.hidden = compact.matches && !open;
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
setMenu(false);
compact.addEventListener('change', () => setMenu(false));
menu.addEventListener('click', () => setMenu(nav.hidden));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('focusin', e => {
  if (!e.target.closest('header')) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

// Preserve links to the previous edition without recreating its pop-ups.
const oldSections = new Map([['#deck','#skate'], ['#arcade','#about'], ['#issues','#about'], ['#terminal','#code']]);
function resolveSection() {
  const destination = oldSections.get(location.hash);
  if (destination) {
    history.replaceState(null, '', destination);
    document.querySelector(destination).scrollIntoView({behavior:'instant'});
  }
}
resolveSection();
window.addEventListener('hashchange', resolveSection);

const album = document.querySelector('.photos');
const strip = album.querySelector('.prints');
const prints = Array.from(strip.children);
const twoDigits = n => String(n).padStart(2, '0');
let current = 0;
function showPhoto(index) {
  current = (index + prints.length) % prints.length;
  prints.forEach((photo, i) => { photo.hidden = current !== i; });
  album.querySelector('#count').textContent = twoDigits(current + 1) + ' / ' + twoDigits(prints.length);
  album.querySelector('#caption').textContent = prints[current].dataset.caption;
}
showPhoto(0);
album.querySelector('figcaption').hidden = false;
strip.setAttribute('role', 'button');
strip.setAttribute('aria-label', 'Next photo in the family album');
strip.tabIndex = 0;
album.querySelector('#previous').addEventListener('click', () => showPhoto(current - 1));
album.querySelector('#next').addEventListener('click', () => showPhoto(current + 1));
strip.addEventListener('click', () => showPhoto(current + 1));
album.addEventListener('keydown', e => {
  if (e.target === strip && ['Enter',' '].includes(e.key)) {
    e.preventDefault();
    showPhoto(current + 1);
  }
  if (['ArrowLeft','ArrowRight'].includes(e.key)) {
    e.preventDefault();
    showPhoto(current + (e.key === 'ArrowLeft' ? -1 : 1));
  }
});

// One turn on entry. With reduced motion, only a deliberate press changes faces.
const tofu = document.querySelector('.spin-tofu');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let angle = 0;
function turnTofu() {
  angle += reducedMotion.matches ? 180 : 360;
  tofu.style.setProperty('--turn', angle + 'deg');
}
tofu.disabled = false;
tofu.addEventListener('click', turnTofu);
function onFirstView(element, play) {
  if (!('IntersectionObserver' in window) || reducedMotion.matches) return;
  const reveal = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.intersectionRatio >= .75)) return;
    reveal.disconnect();
    if (!reducedMotion.matches) play();
  }, {threshold: .75});
  reveal.observe(element);
}
onFirstView(tofu, () => { if (!angle) turnTofu(); });

// A single round trip between people and agents, with the same paths visible at rest.
const graph = document.querySelector('.knowledge');
const signals = graph.querySelectorAll('.signals g');
const replay = graph.querySelector('button');
if (replay.animate) {
  let flow = [];
  function showFlow() {
    flow.forEach(animation => animation.cancel());
    flow = Array.from(signals, (signal, i) => signal.animate({strokeDashoffset: [1, -101]}, {
      delay: i * 450, duration: 2000, iterations: 2, direction: 'alternate', easing: 'ease-in-out'
    }));
  }
  replay.hidden = false;
  replay.addEventListener('click', showFlow);
  onFirstView(graph, () => { if (!flow.length) showFlow(); });
}

// Only a deliberate track choice asks SoundCloud to start playback.
// The player stays mounted when readers move to another section.
let player = document.querySelector('#player');
const tracks = Array.from(document.querySelectorAll('[data-track]'));
const direct = document.querySelector('#track-link');
tracks[0].setAttribute('aria-current','true');
for (const track of tracks) {
  track.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    const url = new URL(player.src);
    url.searchParams.set('url', 'https://api.soundcloud.com/tracks/' + track.dataset.track);
    url.searchParams.set('auto_play', 'true');
    for (const item of tracks) item.removeAttribute('aria-current');
    track.setAttribute('aria-current', 'true');
    const title = track.querySelector('strong').textContent;
    direct.href = track.href;
    // A fresh frame stops the old song without adding it to the Back history.
    const next = player.cloneNode(false);
    next.title = 'SoundCloud player for ' + title;
    next.loading = 'eager';
    next.src = url.href;
    player.replaceWith(next);
    player = next;
  });
}
