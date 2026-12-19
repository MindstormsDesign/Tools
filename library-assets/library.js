(() => {
  'use strict';

  const root = document.documentElement;
  const get = id => document.getElementById(id);
  const cards = [...document.querySelectorAll('.card')];
  const filters = [...document.querySelectorAll('[data-filter]')];
  const views = [...document.querySelectorAll('[data-view]')];
  const search = get('query');
  const select = get('category');
  const collection = get('results');
  const empty = get('empty');
  const key = 'ideas.tools.';
  let savedOnly = false;
  let category = 'all';

  function read(name) {
    try { return localStorage.getItem(key + name); }
    catch { return null; }
  }

  function write(name, value) {
    try { localStorage.setItem(key + name, value); }
    catch {
      get('notice').hidden = false;
      get('notice').textContent = 'Browser storage is unavailable. Your preferences and saved resources will last until you leave this page.';
    }
  }

  function bookmarks() {
    const ids = new Set(cards.map(card => card.dataset.id));
    try {
      const saved = JSON.parse(read('saved'));
      if (Array.isArray(saved)) return new Set(saved.filter(id => ids.has(id)));
    } catch {}
    return new Set();
  }

  const saved = bookmarks();
  const normalize = text => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const catalog = cards.map(card => ({
    card,
    categories: card.dataset.category.split(' '),
    text: normalize([card.querySelector('.copy').textContent, card.dataset.search,
      ...filters.filter(btn => card.dataset.category.split(' ').includes(btn.dataset.filter))
        .map(btn => btn.textContent)].join(' '))
  }));

  function render() {
    const words = normalize(search.value).split(' ').filter(Boolean);
    let count = 0;
    for (const { card, categories, text } of catalog) {
      const match = (!savedOnly || saved.has(card.dataset.id)) &&
        (category === 'all' || categories.includes(category)) &&
        words.every(word => word === 'ai' ? categories.includes('ai') || text.includes('ai policy') : text.includes(word));
      card.hidden = !match;
      if (match) count++;
    }

    get('library').setAttribute('aria-pressed', String(!savedOnly));
    get('saved').setAttribute('aria-pressed', String(savedOnly));
    get('total').textContent = saved.size;
    get('total').hidden = saved.size === 0;
    get('resource-heading').textContent = savedOnly ? 'Saved resources' : 'Teaching resources';
    get('count').textContent = count + (savedOnly ? ' saved' : '') + (count === 1 ? ' resource' : ' resources');
    get('shortcut').hidden = !!search.value;
    get('clear').hidden = !search.value;
    select.value = category;
    for (const button of filters) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === category));
    }

    collection.hidden = count === 0;
    empty.hidden = count > 0;
    if (!count) {
      const firstSave = savedOnly && !saved.size;
      empty.classList.toggle('unsaved', firstSave);
      get('empty-title').textContent = firstSave ? 'No saved resources yet' : 'No matching resources';
      get('empty-detail').textContent = firstSave
        ? 'Select the bookmark on a resource to save it in this browser.'
        : 'Try a different search or clear the filters to see ' + (savedOnly ? 'your saved resources.' : 'the full library.');
      get('reset').textContent = firstSave ? 'Browse the library' : 'Clear filters';
    }
  }

  function changeCollection(showSaved) {
    savedOnly = showSaved;
    category = 'all';
    search.value = '';
    search.placeholder = savedOnly ? 'Search saved resources…' : 'Search resources…';
    search.setAttribute('aria-label', savedOnly ? 'Search saved resources' : 'Search resources');
    render();
  }

  function setView(view) {
    collection.classList.toggle('list', view === 'list');
    for (const button of views) {
      button.setAttribute('aria-pressed', String(button.dataset.view === view));
    }
  }

  function setTheme(theme) {
    root.dataset.theme = theme;
    const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    get('theme').title = label;
    get('theme').setAttribute('aria-label', label);
  }

  for (const [index, card] of cards.entries()) {
    const id = card.dataset.id;
    const button = card.querySelector('.save');
    const title = card.querySelector('h3').textContent;
    const update = () => {
      button.setAttribute('aria-pressed', String(saved.has(id)));
      button.title = saved.has(id) ? 'Remove from saved' : 'Save in this browser';
    };
    update();
    button.addEventListener('click', () => {
      const remove = saved.has(id);
      if (remove) saved.delete(id);
      else saved.add(id);
      write('saved', JSON.stringify([...saved]));
      update();
      render();
      get('announcement').textContent = remove ? title + ' removed from saved.' : title + ' saved in this browser.';
      if (card.hidden) {
        const other = cards.slice(index + 1).find(item => !item.hidden) ||
          cards.slice(0, index).reverse().find(item => !item.hidden);
        (other ? other.querySelector('.save') : get('reset')).focus();
      }
    });
  }

  get('library').addEventListener('click', () => changeCollection(false));
  get('saved').addEventListener('click', () => changeCollection(true));
  get('reset').addEventListener('click', () => {
    changeCollection(savedOnly && saved.size > 0);
    search.focus();
  });
  for (const button of filters) {
    button.addEventListener('click', () => { category = button.dataset.filter; render(); });
  }
  select.addEventListener('change', () => { category = select.value; render(); });
  for (const button of views) {
    button.addEventListener('click', () => {
      setView(button.dataset.view);
      write('view', button.dataset.view);
    });
  }
  get('theme').addEventListener('click', () => {
    setTheme(root.dataset.theme === 'light' ? 'dark' : 'light');
    write('theme', root.dataset.theme);
  });

  search.addEventListener('input', render);
  get('clear').addEventListener('click', () => {
    search.value = '';
    render();
    search.focus();
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform)) get('shortcut').textContent = '⌘ K';
  document.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      search.focus();
      search.select();
    }
  });

  setView(read('view') === 'list' ? 'list' : 'grid');
  setTheme(root.dataset.theme === 'light' ? 'light' : 'dark');
  render();
  root.classList.add('ready');
})();
