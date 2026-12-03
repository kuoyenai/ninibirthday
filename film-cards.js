(() => {
  const byId = id => document.getElementById(id);
  const scenes = window.NINI_FILM_SCENES;
  const grid = byId('film-card-grid');
  const chapter = byId('film-card-chapter');
  const dialog = byId('film-card-dialog');
  const front = byId('film-card-front');
  const back = byId('film-card-back');
  const flip = byId('film-card-flip');
  const player = byId('birthday-mv-video');
  const status = byId('birthday-mv-status');
  let visible = [];
  let selectedIndex = 0;

  const twoDigits = number => String(number).padStart(2, '0');
  const time = second => `${twoDigits(Math.floor(second / 60))}:${twoDigits(Math.floor(second % 60))}`;

  function showFront(show) {
    front.hidden = !show;
    back.hidden = show;
    flip.textContent = show ? '翻看祝福' : '翻回分鏡';
  }

  function openCard(index) {
    selectedIndex = index;
    const scene = visible[index];
    byId('film-card-title').textContent = scene.title;
    byId('film-card-time').textContent = `第 ${scene.id} 幕 · ${time(scene.start)}`;
    byId('film-card-image').src = scene.image;
    byId('film-card-image').alt = `合成分鏡，${scene.title}`;
    showFront(false);
    byId('film-card-blessing').textContent = scene.blessing;
    if (!dialog.open) dialog.showModal();
  }

  function renderCards() {
    visible = scenes.filter(scene => chapter.value === 'all' || String(scene.chapter) === chapter.value);
    byId('film-card-count').textContent = `${visible.length} 張卡片`;
    const cards = visible.map((scene, index) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'film-card';
      card.setAttribute('aria-haspopup', 'dialog');
      card.setAttribute('aria-label', `打開第 ${scene.id} 幕卡片，${scene.title}`);
      const image = document.createElement('img');
      image.src = scene.image;
      image.alt = '';
      image.width = 1280;
      image.height = 720;
      image.loading = 'lazy';
      const caption = document.createElement('span');
      caption.className = 'film-card-caption';
      const number = document.createElement('small');
      number.textContent = twoDigits(scene.id);
      caption.append(number, document.createTextNode(scene.title));
      card.append(image, caption);
      card.addEventListener('click', () => openCard(index));
      return card;
    });
    grid.replaceChildren(...cards);
  }

  function moveCard(direction) {
    openCard((selectedIndex + direction + visible.length) % visible.length);
  }

  chapter.addEventListener('change', renderCards);
  flip.addEventListener('click', () => showFront(front.hidden));
  byId('film-card-close').addEventListener('click', () => dialog.close());
  byId('film-card-prev').addEventListener('click', () => moveCard(-1));
  byId('film-card-next').addEventListener('click', () => moveCard(1));
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      moveCard(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  byId('film-card-play').addEventListener('click', () => {
    const scene = visible[selectedIndex];
    dialog.close();
    byId('birthday-mv').scrollIntoView();
    player.focus({ preventScroll: true });
    player.currentTime = scene.start;
    player.play().catch(() => {
      status.textContent = '請按播放器的播放鍵，從這一幕開始。';
    });
  });
  player.addEventListener('playing', () => { status.textContent = ''; });
  player.querySelector('source').addEventListener('error', () => {
    status.textContent = '影片暫時無法播放，可以使用下載影片連結。';
  });
  renderCards();
})();
