(() => {
  const menu = document.getElementById('teahouse-menu');
  if (!menu) return;

  const live = menu.querySelector('.cache-menu__live');
  const exchange = menu.querySelector('.cache-menu__exchange');
  const teas = ['Yuzu tea', 'Barley tea', 'Roasted green tea', 'Plum tea'];
  const lifetime = 30;
  let clock = 0;
  let revision = 0;
  let cached = null;

  const tea = version => teas[version % teas.length];
  const tag = version => '"tea-' + (version + 1) + '"';

  function render(message) {
    menu.querySelector('[data-clock]').textContent = 'Clock · ' + clock + ' s';
    menu.querySelector('[data-origin]').textContent = tea(revision);
    menu.querySelector('[data-origin-tag]').textContent = 'ETag: ' + tag(revision);
    menu.querySelector('[data-copy]').textContent = cached ? tea(cached.revision) : 'Empty';
    const remaining = cached ? cached.validUntil - clock : 0;
    menu.querySelector('[data-freshness]').textContent = cached
      ? tag(cached.revision) + ' · ' + (remaining > 0 ? 'Fresh for ' + remaining + ' s' : 'Stale')
      : 'Awaiting a first request';
    menu.querySelector('.cache-menu__message').textContent = message;
    menu.querySelector('[data-action=reset]').disabled = !cached && revision === 0 && clock === 0;
  }

  function requestMenu() {
    exchange.hidden = false;
    menu.querySelector('[data-lookup-time]').textContent = '· ' + clock + ' s';
    const transcript = menu.querySelector('[data-exchange]');
    if (cached && clock < cached.validUntil) {
      transcript.textContent = 'From the browser cache: ' + tea(cached.revision);
      render('The browser serves its fresh copy. The teapot hears nothing.');
      return;
    }

    const lines = ['GET /menu'];
    if (cached) lines.push('If-None-Match: ' + tag(cached.revision));
    const same = cached?.revision === revision;
    lines.push('', same ? '304 Not Modified' : '200 OK', 'Cache-Control: max-age=' + lifetime, 'ETag: ' + tag(revision));
    if (!same) lines.push('', tea(revision));
    transcript.textContent = lines.join('\n');
    cached = {revision, validUntil: clock + lifetime};
    render(same ? 'The tag still matches. The browser keeps its copy for another 30 seconds.'
                : 'The teapot sends the menu. The browser keeps a fresh copy.');
  }

  menu.querySelector('[data-action=get]').addEventListener('click', requestMenu);
  menu.querySelector('[data-action=edit]').addEventListener('click', () => {
    revision++;
    render('The teapot changes the menu to ' + tea(revision).toLowerCase() + '.');
  });
  menu.querySelector('[data-action=wait]').addEventListener('click', () => {
    clock += lifetime;
    render(cached ? 'Thirty seconds pass. The browser’s copy is stale.' : 'Thirty seconds pass. The browser’s cache is still empty.');
  });
  menu.querySelector('[data-action=reset]').addEventListener('click', () => {
    clock = 0;
    revision = 0;
    cached = null;
    exchange.hidden = true;
    render('Back to the first pot of yuzu tea.');
    menu.querySelector('[data-action=get]').focus();
  });

  render('');
  live.hidden = false;
  menu.classList.add('cache-menu--interactive');
})();
