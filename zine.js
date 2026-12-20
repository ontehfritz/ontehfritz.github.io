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

// Knowledge and metadata each make one round trip through demarkus.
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

// The prints and contact strip link to the full photos even without the viewer.
const viewer = document.querySelector('#skate-view');
const shots = Array.from(document.querySelectorAll('#skate .shot'));
function plainClick(event) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
if (viewer.showModal) {
  const enlarged = viewer.querySelector('img');
  document.querySelector('.skate-print figcaption').hidden = false;
  let index = 0;
  function viewShot(number) {
    index = (number + shots.length) % shots.length;
    const shot = shots[index];
    enlarged.alt = shot.querySelector('img').alt;
    enlarged.src = shot.href;
    viewer.querySelector('.photo-bar span').textContent =
      twoDigits(index + 1) + ' / ' + twoDigits(shots.length) + ' · ' + shot.dataset.caption;
  }
  for (const link of [...shots, document.querySelector('.skate-print figcaption a')]) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (!plainClick(event)) return;
      event.preventDefault();
      viewShot(shots.findIndex(shot => shot.href === link.href));
      viewer.showModal();
    });
  }
  viewer.querySelector('.close-photo').addEventListener('click', () => viewer.close());
  viewer.querySelector('.prev-photo').addEventListener('click', () => viewShot(index - 1));
  viewer.querySelector('.next-photo').addEventListener('click', () => viewShot(index + 1));
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') viewShot(index - 1);
    if (event.key === 'ArrowRight') viewShot(index + 1);
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  let touch;
  enlarged.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  });
  enlarged.addEventListener('touchend', event => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy))) viewShot(index + (dx < 0 ? 1 : -1));
  });
}

// Each tape has its own jump points and playback indicator.
const videos = document.querySelectorAll('.session video');
for (const video of videos) {
  const session = video.closest('.session');
  const play = document.querySelector('a[href="#' + session.id + '"]');
  const runs = Array.from(session.querySelectorAll('.runs a'), link => ({
    link, start: Number(link.hash.slice(3)), end: Number(link.dataset.end)
  }));
  for (const {link, start} of [{link:play, start:0}, ...runs]) {
    link.addEventListener('click', event => {
      if (!plainClick(event) || video.error) return;
      event.preventDefault();
      if (link === play) {
        if (location.hash !== play.hash) history.pushState(null, '', play.hash);
        video.focus({preventScroll:true});
      }
      video.scrollIntoView({block:link === play ? 'center' : 'nearest', behavior:'instant'});
      video.currentTime = start;
      video.play().catch(error => {
        if (error.name !== 'AbortError') video.focus();
      });
    });
  }
  video.addEventListener('play', () => {
    for (const other of videos) if (other !== video) other.pause();
  });
  video.addEventListener('timeupdate', () => {
    for (const {link, start, end} of runs) {
      if (video.currentTime >= start && video.currentTime < end) link.setAttribute('aria-current', 'time');
      else link.removeAttribute('aria-current');
    }
  });
}

// A little printed message in the margin of the software column.
const ascii = document.querySelector('.ascii');
const message = ascii.querySelector('span');
const hex = message.textContent;
const phrase = String.fromCharCode(...hex.split(' ').map(byte => parseInt(byte, 16)));
ascii.hidden = false;
ascii.addEventListener('click', () => {
  const reveal = ascii.getAttribute('aria-pressed') === 'false';
  ascii.setAttribute('aria-pressed', String(reveal));
  ascii.setAttribute('aria-label', reveal ? phrase + ' Show hexadecimal' : 'Show the hidden message in plain text');
  ascii.querySelector('b').textContent = reveal ? 'ASCII' : 'HEX';
  message.textContent = reveal ? phrase : hex;
});

// Only a deliberate track choice asks SoundCloud to start playback.
// The player stays mounted when readers move to another section.
let player = document.querySelector('#player');
const tracks = Array.from(document.querySelectorAll('[data-track]'));
const direct = document.querySelector('#track-link');
const screenArt = document.querySelector('.screen img');
const readout = document.querySelector('.readout');
function selectTrack(track) {
  for (const item of tracks) item.removeAttribute('aria-current');
  track.setAttribute('aria-current', 'true');
  direct.href = track.href;
  const number = track.querySelector('span').textContent;
  screenArt.dataset.channel = number;
  readout.querySelector('#track-number').textContent = 'TRK ' + number;
  readout.querySelector('#track-length').textContent = track.querySelector('time').textContent;
  readout.hidden = false;
}
selectTrack(tracks[0]);
for (const track of tracks) {
  track.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    const url = new URL(player.src);
    url.searchParams.set('url', 'https://api.soundcloud.com/tracks/' + track.dataset.track);
    url.searchParams.set('auto_play', 'true');
    selectTrack(track);
    if (!reducedMotion.matches && screenArt.animate) {
      screenArt.animate([
        {transform:'translateY(-9%) skewX(-6deg) scale(1.25)'},
        {transform:'translateY(5%) skewX(3deg) scale(1.18)'},
        {transform:'none'}
      ], {duration:280, easing:'steps(6)'});
    }
    const title = track.querySelector('strong').textContent;
    // A fresh frame stops the old song without adding it to the Back history.
    const next = player.cloneNode(false);
    next.title = 'SoundCloud player for ' + title;
    next.loading = 'eager';
    next.src = url.href;
    player.replaceWith(next);
    player = next;
  });
}
