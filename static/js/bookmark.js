(() => {
  const key = 'learn-you-the-web.bookmark.v1';
  let storage;
  try {
    storage = window.localStorage;
    storage.getItem(key);
  } catch {
    return;
  }

  const chapters = [...document.querySelectorAll('.toc-overlay__link[href]')]
    .filter(link => link.querySelector('.toc-overlay__page-title'));
  const coverLink = document.querySelector('.cover__actions .book-button');
  const startUrl = coverLink?.href;
  const coverNote = document.getElementById('cover-bookmark');
  const menuItem = document.getElementById('toc-bookmark');
  const status = document.getElementById('bookmark-status');
  const template = document.getElementById('bookmark-control');
  const controls = new Map();

  function read() {
    try {
      const mark = JSON.parse(storage.getItem(key));
      if (mark && typeof mark.path === 'string' && typeof mark.section === 'string' &&
          typeof mark.label === 'string') return mark;
    } catch { /* Ignore an unavailable or unreadable bookmark. */ }
    return null;
  }

  function refresh() {
    const mark = read();
    const chapter = chapters.find(link => link.pathname === mark?.path);
    let destination;
    let description;
    if (chapter) {
      destination = new URL(chapter.href);
      destination.hash = mark.section;
      const chapterNumber = chapter.querySelector('.toc-overlay__chapter')?.textContent.trim();
      const name = chapter.querySelector('.toc-overlay__page-title').textContent.trim();
      description = [chapterNumber || (mark.section && name), mark.section ? mark.label : name]
        .filter(Boolean).join(' · ');
    }
    if (coverLink) {
      coverLink.href = destination?.href || startUrl;
      coverLink.querySelector('[data-reading-label]').textContent = destination ? 'Return to bookmark' : 'Start reading';
      coverNote.textContent = description || '';
      coverNote.hidden = !destination;
      if (destination) coverLink.setAttribute('aria-describedby', coverNote.id);
      else coverLink.removeAttribute('aria-describedby');
    }
    if (menuItem) {
      const link = menuItem.querySelector('a');
      if (destination) link.href = destination.href;
      else link.removeAttribute('href');
      link.querySelector('.toc-overlay__page-title').textContent = description || '';
      menuItem.hidden = !destination;
    }
    for (const [section, button] of controls) {
      const selected = mark?.path === location.pathname && mark.section === section;
      button.setAttribute('aria-pressed', String(selected));
      button.title = selected ? 'Remove bookmark' : 'Bookmark this place';
    }
  }

  let noticeTimer;
  function announce(message) {
    clearTimeout(noticeTimer);
    status.textContent = message;
    noticeTimer = setTimeout(() => { status.textContent = ''; }, 3500);
  }

  if (template) {
    const headings = document.querySelectorAll('.chapter-header h1, .article__content h2[id], .article__content h3[id]');
    for (const heading of headings) {
      const section = heading.tagName === 'H1' ? '' : heading.id;
      const label = heading.textContent.trim();
      const button = template.content.querySelector('button').cloneNode(true);
      button.setAttribute('aria-label', 'Bookmark ' + label);
      const wrapper = document.createElement('div');
      wrapper.className = 'bookmark-heading';
      heading.before(wrapper);
      wrapper.append(heading, button);
      controls.set(section, button);

      button.addEventListener('click', () => {
        const current = read();
        const removing = current?.path === location.pathname && current.section === section;
        try {
          if (removing) storage.removeItem(key);
          else storage.setItem(key, JSON.stringify({path: location.pathname, section, label}));
          announce(removing ? 'Bookmark removed.' : 'Bookmarked ' + label + '.');
        } catch {
          announce('This browser could not save the bookmark.');
        }
        refresh();
      });
    }
  }
  // If a section was renamed in a later edition, keep the bookmark at its chapter opening.
  const saved = read();
  if (template && saved?.path === location.pathname && saved.section && !controls.has(saved.section)) {
    const chapter = document.querySelector('.chapter-header h1');
    try {
      storage.setItem(key, JSON.stringify({path: saved.path, section: '', label: chapter.textContent.trim()}));
      if (location.hash === '#' + saved.section) {
        history.replaceState(history.state, '', location.pathname + location.search);
      }
    } catch { /* Reading still works when storage is read-only. */ }
  }
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) refresh();
  });
  window.addEventListener('pageshow', refresh);
  refresh();
})();
