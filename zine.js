'use strict';

// Chapters are ordinary anchors without JavaScript. The reader moves each original
// article into a native dialog so pads, recipes and game state survive navigation.
(() => {
  const $ = selector => document.querySelector(selector);
  const articles = $('#articles');
  const chapters = [...articles.querySelectorAll('article')];
  const reader = $('#reader');
  const shell = $('#shell');
  const deck = $('#deck');
  const menu = $('.menu-btn');
  const nav = $('#nav');
  const title = document.title;
  const root = location.pathname + location.search;
  const isPanel = hash => hash === '#terminal' || hash === '#deck' || chapters.some(chapter => '#' + chapter.id === hash);
  let active = null;
  let launchElement;
  let noticeTimer;

  const prints = [...document.querySelectorAll('#prints img')];
  let photo = 0;
  $('#turn-photo').addEventListener('click', () => {
    prints[photo].hidden = true;
    photo = (photo + 1) % prints.length;
    prints[photo].hidden = false;
    $('#turn-photo span').textContent = [photo + 1, prints.length]
      .map(n => String(n).padStart(2, '0')).join(' / ');
  });

  window.showNotice = (message) => {
    const notice = $('.notice');
    (document.querySelector('dialog[open]') || document.body).append(notice);
    notice.hidden = false;
    notice.textContent = message;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.hidden = true; }, 4000);
  };

  function setMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
  }
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('focusin', event => {
    if (!event.target.closest('.topbar')) setMenu(false);
  });
  window.matchMedia('(max-width:920px)').addEventListener('change', () => setMenu(false));

  function updateNav(hash) {
    for (const link of nav.querySelectorAll('a')) {
      if (link.hash === (hash || '#home')) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  }

  function render() {
    const hash = location.hash;
    const index = chapters.findIndex(article => '#' + article.id === hash);
    const next = index === -1 ? null : chapters[index];
    const terminal = hash === '#terminal';
    setMenu(false);
    updateNav(hash);
    if (active && active !== next) {
      if (active.id === 'arcade') window.NightShift?.pause();
      articles.append(active);
      active = null;
    }
    if (!terminal && shell.open) shell.close();
    if (!next && reader.open) reader.close();
    if (hash !== '#deck' && deck.open) deck.close();
    if (hash === '#deck') {
      document.title = 'Deck lab — Fritz Seitz';
      if (!deck.open) deck.showModal();
      window.DeckLab.show();
      return;
    }
    if (terminal) {
      document.title = 'Terminal — Fritz Seitz';
      if (!shell.open) shell.showModal();
      $('#command').focus({ preventScroll: true });
      return;
    }
    if (!next) {
      document.title = title;
      if (launchElement?.isConnected) launchElement.focus({ preventScroll: true });
      launchElement = null;
      return;
    }
    active = next;
    document.title = active.dataset.title + ' — Fritz Seitz';
    reader.dataset.article = active.id;
    $('#feature').replaceChildren(active);
    $('#chapter-name').textContent = active.dataset.title;
    $('#chapter-no').textContent = String(index + 1).padStart(2, '0');
    $('#feature-photo').src = $('.story[href="' + hash + '"] img').src;
    if (active.id !== 'skate') $('#feature-detail').src = 'assets/' + active.id + '.webp';
    for (const [direction, offset] of [['prev', -1], ['next', 1]]) {
      const chapter = chapters[(index + offset + chapters.length) % chapters.length];
      const link = $('#' + direction);
      link.href = '#' + chapter.id;
      link.querySelector('span').textContent = chapter.dataset.title;
    }
    $('#pages').replaceChildren(...chapters.map(chapter => {
      const mark = document.createElement('i');
      mark.classList.toggle('active', chapter === active);
      return mark;
    }));
    if (!reader.open) reader.showModal();
    $('#feature').scrollTop = 0;
    $('.spread').scrollTop = 0;
    $('#feature').focus({ preventScroll: true });
    if (active.id === 'arcade') window.NightShift?.draw();
  }

  function open(hash, source) {
    if (isPanel(location.hash)) {
      history.replaceState(history.state, '', hash);
    } else {
      launchElement = nav.classList.contains('open') ? menu : source;
      history.pushState({ zine: true }, '', hash);
    }
    render();
  }

  function closePanel() {
    if (history.state?.zine) history.back();
    else {
      history.replaceState(null, '', root);
      render();
    }
  }

  for (const dialog of [shell, reader, deck]) {
    dialog.querySelector('.close').addEventListener('click', closePanel);
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      closePanel();
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) closePanel();
    });
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.shiftKey || event.metaKey ||
        event.ctrlKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (link && isPanel(link.hash)) {
      event.preventDefault();
      open(link.hash, link);
    } else if (link || !event.target.closest('.topbar')) setMenu(false);
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
        event.target.closest('input,select,textarea,[contenteditable]')) return;
    if (event.key === '`' && !shell.open) {
      event.preventDefault();
      open('#terminal', document.activeElement);
    }
    if (reader.open && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      open($(event.key === 'ArrowLeft' ? '#prev' : '#next').hash);
    }
  });
  window.addEventListener('hashchange', render);

  // Each spot has its own order of approaches, tricks and roll-aways.
  const lines = [
    [['Ollie','Kickflip','Heelflip','Pop shove-it'], ['Manual','Nose manual','No comply','Boneless'], ['Frontside 180','Tre flip','Backside 180','Hardflip']],
    [['Ollie up','Kickflip up','Shove-it up'], ['50-50 grind','Boardslide','Nosegrind','5-0 grind'], ['Kickflip','Backside 180','Pop shove-it','Heelflip']],
    [['Drop in','Tail drop','Roll in'], ['Frontside carve','Backside carve','Slappy grind'], ['Rock to fakie','Axle stall','Tail stall','Frontside air']]
  ];
  const spot = $('#spot');
  function newLine() {
    const items = lines[spot.selectedIndex].map((choices, index) => {
      const last = $('#tricks').children[index]?.textContent;
      const pool = choices.filter(name => name !== last);
      const li = document.createElement('li');
      li.textContent = pool[Math.floor(Math.random() * pool.length)];
      return li;
    });
    $('#tricks').replaceChildren(...items);
  }
  spot.addEventListener('change', newLine);
  $('#roll').addEventListener('click', newLine);
  newLine();

  const glazes = [
    $('#glaze').textContent,
    'Mix 1 tbsp maple syrup, 1 tbsp soy sauce and 1 tsp grated ginger. Turn the heat to low, add the glaze and toss for 30 seconds. Finish with sesame.',
    'Take off the heat. Toss with 1 tbsp lime juice, 1 tbsp soy sauce, 1 tsp maple syrup and a grated garlic clove. Finish with cilantro and lime zest.'
  ];
  $('#flavour').addEventListener('change', event => {
    $('#glaze').textContent = glazes[event.target.selectedIndex];
  });

  // This is a command palette. Input is always treated as text.
  const commands = {
    help: 'whoami · ls · deck · skate · code · music · arcade · tofu · github · sound · clear · exit\nTip: try “hackers” or “tron”.',
    whoami: 'Fritz Seitz (@ontehfritz)\nStaff software engineer. Four skate days a week. Heavy guitar, grooveboxes, SNES and tofu.',
    ls: '01  skate/     02  code/     03  music/\n04  arcade/    05  tofu/\nType a section name to open it.',
    hackers: 'HACKERS   [1995]\nOne of my favourite films. Put on headphones and type “sound”.',
    tron: 'GRID ONLINE   //   Type “arcade” for a night ride.',
    pwd: '/home/fritz/zine',
    'cat readme': 'A personal zine by Fritz Seitz. No ads, trackers or autoplay. Type “ls” to look around.'
  };
  const field = $('#command');
  const log = $('#log');
  const historyList = [];
  let cursor = 0;
  function write(line, type) {
    const row = document.createElement('div');
    if (type) row.className = type;
    row.textContent = line;
    log.append(row);
    while (log.childElementCount > 100) log.firstChild.remove();
    return row;
  }
  function run(input) {
    field.value = '';
    const value = input.trim().slice(0, 120);
    if (!value) return;
    historyList.push(value);
    if (historyList.length > 50) historyList.shift();
    cursor = historyList.length;
    const key = value.toLowerCase().replace(/^cd\s+/, '').replace(/\/$/, '');
    write('fritz:~$ ' + value, 'typed');
    if (key === 'clear') log.replaceChildren();
    else if (key === 'exit' || key === '..' || key === 'home') return closePanel();
    else if (key === 'deck' || chapters.some(article => article.id === key)) return open('#' + key);
    else if (key === 'github') {
      const link = document.createElement('a');
      link.href = 'https://github.com/ontehfritz';
      link.textContent = 'github.com/ontehfritz ↗';
      write('').append(link);
    } else if (key === 'sound') {
      $('.sound-btn').click();
      write('Sound ' + $('.sound-btn [data-status]').textContent + '.');
    } else if (Object.hasOwn(commands, key)) {
      write(commands[key]);
    } else {
      write('Unknown command. Type “help” to see what works.');
    }
    field.focus({ preventScroll: true });
    $('.screen').scrollTop = $('.screen').scrollHeight;
  }
  $('#prompt').addEventListener('submit', event => {
    event.preventDefault();
    run(field.value);
  });
  $('.quick-commands').addEventListener('click', event => {
    if (event.target.matches('button')) run(event.target.textContent);
  });
  field.addEventListener('keydown', event => {
    if (!['ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    cursor = Math.min(historyList.length, Math.max(0, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
    field.value = historyList[cursor] ?? '';
  });
  render();
})();
