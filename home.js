(() => {
  const $ = s => document.querySelector(s);
  const all = s => document.querySelectorAll(s);
  const store = 'learning2game.locale';
  const url = new URL(location.href);
  let lang = url.searchParams.get('lang');
  if (!['en', 'zh'].includes(lang)) {
    try { lang = localStorage.getItem(store); } catch {}
    lang = lang === 'en' ? 'en' : 'zh';
  }
  const t = (zh, en) => lang === 'zh' ? zh : en;
  const films = {
    class: ['AIE1903 课堂演示', 'AIE1903 classroom demo'],
    chronicle: ['灯路远征 重制版', 'The Lantern Road Chronicle'],
    court: ['投篮配对', 'Basketball Matching'],
    matrix: ['智域矩阵', 'Noesis Matrix'],
    original: ['灯路远征 原版', 'The Lantern Road Original'],
    tools: ['从课件到游戏', 'From course to game'],
  };
  const scenes = {
    story: [
      ['重制版', 'Chronicle Edition'], ['灯路远征', 'The Lantern Road'],
      ['沿途收集知识手记，闯过龙王的试炼。', 'Collect field notes on your journey to challenge the Dragon King.'],
      ['开始试玩', 'Play now'], ''
    ],
    mine: [
      ['灯路远征 第三章', 'The Lantern Road, Chapter 3'], ['赤铆车场', 'The Rail Yard'],
      ['黑龙来袭，十秒答题，三秒变轨。', 'Ten seconds to answer. Three to switch tracks before the dragon strikes.'],
      ['跳上矿车', 'Ride the rails'], '&preview=mine'
    ],
    boss: [
      ['灯路远征 终章', 'The Lantern Road, Finale'], ['龙王决战', 'The Dragon King'],
      ['查手记，躲龙息，找准时机反击。', 'Consult your handbook and counter between bursts of dragon fire.'],
      ['迎战龙王', 'Start duel'], '&preview=dragon'
    ]
  };
  const sceneButtons = [...all('.switcher button')];
  function selectScene(key) {
    $('#chronicle').dataset.scene = key;
    sceneButtons.forEach(button => button.setAttribute('aria-pressed', button.dataset.scene === key));
    all('.scene').forEach(layer => layer.classList.toggle('active', layer.classList.contains(key)));
    const [label, title, desc, play, query] = scenes[key];
    $('#edition').textContent = t(...label);
    $('#feature-title').textContent = t(...title);
    $('#feature-desc').textContent = t(...desc);
    $('#start').textContent = t(...play);
    $('#start').href = './rpg/chronicle.html?lang=' + lang + query;
  }
  sceneButtons.forEach((button, index) => {
    button.onclick = () => selectScene(button.dataset.scene);
    button.onkeydown = e => {
      if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const next = sceneButtons[(index + (e.key === 'ArrowLeft' ? -1 : 1) + sceneButtons.length) % sceneButtons.length];
      next.focus();
      next.click();
    };
  });
  function localize() {
    document.documentElement.lang = t('zh-CN','en');
    document.title = 'EduGame Agent | AIE1903 ' + t('学习游戏','Learning Games');
    try { localStorage.setItem(store, lang); } catch {}
    all('[data-en]').forEach(node => {
      node.dataset.zh ??= node.textContent;
      node.textContent = t(node.dataset.zh, node.dataset.en);
    });
    all('[data-label]').forEach(node => {
      node.dataset.labelZh ??= node.getAttribute('aria-label');
      node.setAttribute('aria-label', t(node.dataset.labelZh, node.dataset.label));
    });
    $('#lang span').textContent = t('English', '简体中文');
    $('#lang').lang = t('en','zh-CN');
    all('[data-local]').forEach(link => {
      const target = new URL(link.href);
      target.searchParams.set('lang',lang);
      link.href = target.href;
    });
    $('#warmup').href = './studio/?court=' + t('5ed88636781351b0923441dd9b857879','56d56587fca15d99b01cc948c2071e2c') + '#play';
    $('#manual').href = 'https://github.com/rat-prince318/learning2game' + t('#readme', '/blob/main/README.en.md');
    selectScene($('#chronicle').dataset.scene);
  }
  localize();
  $('#lang').onclick = () => {
    lang = t('en', 'zh');
    const current = new URL(location.href);
    if (current.searchParams.has('lang')) {
      current.searchParams.set('lang', lang);
      history.replaceState(null,'',current);
    }
    localize();
  };
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    try { lang = localStorage.getItem(store) === 'en' ? 'en' : 'zh'; } catch {}
    localize();
  });
  function menu(open) {
    $('#toggle').setAttribute('aria-expanded', open);
    $('#links').classList.toggle('expanded', open);
  }
  $('#toggle').onclick = () => menu(!$('#links').classList.contains('expanded'));
  document.addEventListener('click', e => { if (!e.target.closest('#toggle')) menu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('#links').classList.contains('expanded')) {
      menu(false);
      $('#toggle').focus();
    }
  });
  $('.nav').addEventListener('focusout', e => { if (!e.currentTarget.contains(e.relatedTarget)) menu(false); });
  $('#links a[href="#chronicle"]').onclick = () => selectScene('story');
  const cinema = $('#cinema');
  const video = $('video');
  all('[data-video]').forEach(button => {
    button.onclick = () => {
      const id = button.dataset.video;
      $('#film-name').textContent = t(...films[id]);
      $('#media-error').hidden = true;
      video.src = './media/' + id + '.mp4';
      cinema.showModal();
      video.play().catch(() => { /* Native controls remain available. */ });
    };
  });
  video.onerror = () => { if (cinema.open) $('#media-error').hidden = false; };
  $('#close').onclick = () => cinema.close();
  cinema.onclick = e => { if (e.target === cinema) cinema.close(); };
  cinema.onclose = () => { video.pause(); video.removeAttribute('src'); video.load(); };
  function specks(selector, count) {
    const layer = $(selector);
    const fragment = document.createDocumentFragment();
    for (let i=0;i<count;i++) {
      const dot = document.createElement('i');
      const size = .7 + Math.random() ** 3 * 2;
      dot.style.left = Math.random()*100 + '%';
      dot.style.top = (selector === '.sparks' ? 55 + Math.random()*62 : Math.random()*100) + '%';
      dot.style.width = dot.style.height = size + 'px';
      dot.style.opacity = selector === '.sparks' ? 0 : .25 + Math.random()*.75;
      dot.style.animationDelay = -Math.random()*15 + 's';
      dot.style.animationDuration = 6 + 9*Math.random() + 's';
      fragment.append(dot);
    }
    layer.append(fragment);
  }
  specks('.sparks', 33);
  specks('.stars', 175);
})();
