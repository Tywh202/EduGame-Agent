/* Local developer UI; simulation and save mutations remain in the backend. */
const ROOT = '/EduGame-Agent/rpg/noesis/dev';
const SAVE_KEY = 'noesis_dev_campaign_id';
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function mountDeveloperPanel(bridge) {
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('./dev-panel.css', import.meta.url).href;
  document.head.append(css);
  const toggle = document.createElement('button');
  toggle.id = 'noesis-dev-toggle';
  toggle.type = 'button';
  toggle.setAttribute('aria-controls', 'noesis-dev-panel');
  const panel = document.createElement('aside');
  panel.id = 'noesis-dev-panel';
  panel.setAttribute('aria-label', 'NOESIS Developer');
  panel.dataset.noesisDev = '';
  document.body.append(toggle, panel);

  let tab = 'saves';
  let open = true;
  let busy = false;
  let data = null;
  let sources = [];
  let saves = [];
  let chapterId = null;
  let nodeId = null;
  let questionId = null;
  let message = '';
  let refreshTimer;
  let refreshEpoch = 0;
  let initialized = false;
  const t = bridge.msg;
  const ctx = bridge.getContext;
  const button = (label, action, attrs = '') => `<button type="button" data-dev-action="${action}" ${attrs}>${label}</button>`;
  const number = (id, label, value, max = '', min = 0) => `<label>${label}<input id="${id}" type="number" step="1" min="${min}" ${max !== '' ? `max="${max}"` : ''} value="${escape(value)}"></label>`;
  const integer = id => {
    const value = Number(panel.querySelector(`#${id}`).value);
    if (!Number.isSafeInteger(value) || value < 0) throw new Error(t('请输入非负整数。', 'Enter a nonnegative integer.'));
    return value;
  };
  const selection = () => ({ chapter_id: chapterId, node_id: nodeId, question_id: questionId });

  function setOpen(value) {
    open = value;
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? t('收起 DEV', 'Close DEV') : t('开发 DEV', 'Open DEV');
  }
  toggle.addEventListener('click', () => setOpen(!open));
  panel.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key === 'Escape') { setOpen(false); toggle.focus(); }
  });

  function normalizeSelection() {
    const chapters = data?.campaign.chapters || [];
    let chapter = chapters.find(c => c.id === chapterId);
    if (!chapter) chapter = chapters[0];
    chapterId = chapter?.id || null;
    let node = chapter?.nodes.find(n => n.id === nodeId);
    if (!node) node = chapter?.nodes[0];
    nodeId = node?.id || null;
    if (!node?.questions.some(q => q.id === questionId)) questionId = node?.questions[0]?.id || null;
    return { chapters, chapter, node };
  }

  function selector() {
    const { chapters, chapter } = normalizeSelection();
    return `<div class="dev-selectors">
      <label>${t('章节', 'Sector')}<select id="dev-chapter">${chapters.map(c => `<option value="${escape(c.id)}" ${c.id === chapterId ? 'selected' : ''}>${escape(c.code)} ${escape(c.name)}</option>`).join('')}</select></label>
      <label>${t('节点', 'Node')}<select id="dev-node">${(chapter?.nodes || []).map(n => `<option value="${escape(n.id)}" ${n.id === nodeId ? 'selected' : ''}>${escape(n.code)} ${escape(n.name)}</option>`).join('')}</select></label>
    </div>`;
  }

  function render() {
    setOpen(open);
    const campaign = data?.campaign;
    const battle = campaign?.active_battle;
    const ongoing = battle?.status === 'ongoing';
    const titles = { saves: t('存档', 'Saves'), scenes: t('场景', 'Scenes'), growth: t('成长', 'Growth'),
      battle: t('战斗', 'Battle'), inspect: t('检查', 'Inspect') };
    let content = '';
    if (tab === 'saves') {
      content = `<p>${t('所有操作写入独立开发库。课程来源只读。', 'All edits use the separate test database. Course sources are read-only.')}</p>
        <label>${t('新测试阵营', 'New test faction')}<select id="dev-new-faction">${(ctx().campaign?.faction_id ? [ctx().campaign.faction_id, ...['lumina', 'axiom', 'arbiter'].filter(id => id !== ctx().campaign.faction_id)] : ['lumina', 'axiom', 'arbiter']).map(id => `<option value="${id}">${escape((data?.campaign.faction_id === id ? data.campaign.faction : null)?.name || id)}</option>`).join('')}</select></label>
        ${button(t('新建内置课程测试', 'New built-in test'), 'create')}
        <label>${t('普通存档中的课程', 'Courses in normal saves')}<select id="dev-source"><option value="">${t('选择课程来源', 'Select a course source')}</option>${sources.map(s => `<option value="${escape(s.campaign_id)}">${s.course_source === 'uploaded' ? t('[已导入] ', '[Imported] ') : t('[内置] ', '[Built-in] ')}${escape(s.course_title)}</option>`).join('')}</select></label>
        <div class="dev-buttons">${button(t('复制为测试存档', 'Copy to test save'), 'clone', !sources.length ? 'disabled' : '')}${button(t('刷新来源', 'Refresh sources'), 'sources')}</div>
        ${!sources.length ? `<p class="dev-hint">${t('暂无来源课程。可先在普通模式导入，或用 --source-data-dir 指定普通数据目录。', 'No source courses yet. Import in normal mode or select its data directory with --source-data-dir.')}</p>` : ''}
        <label>${t('已有测试存档', 'Existing test saves')}<select id="dev-save">${saves.map(s => `<option value="${escape(s.campaign_id)}" ${s.campaign_id === campaign?.campaign_id ? 'selected' : ''}>${escape(s.course_title)} // ${escape(s.campaign_id)}</option>`).join('')}</select></label>
        <div class="dev-buttons">${button(t('载入所选', 'Load selected'), 'load', !saves.length ? 'disabled' : '')}${button(t('恢复最近测试', 'Resume latest'), 'latest', !saves.length ? 'disabled' : '')}</div>
        <div class="dev-buttons">${button(t('恢复创建时快照', 'Reset to baseline'), 'reset', !campaign ? 'disabled' : '')}${button(t('删除当前测试', 'Delete this test'), 'delete', !campaign ? 'disabled' : '')}</div>`;
    } else if (!campaign) {
      content = `<p>${t('请先新建或载入测试存档。', 'Create or load a test save first.')}</p>`;
    } else if (tab === 'scenes') {
      content = selector() + `<p>${t('自动准备所需解锁；切换场景会撤退当前战斗。', 'Prepares required unlocks. Changing scenes retreats from the current battle.')}</p>
        <div class="dev-buttons dev-scene-grid">${[
          ['macro', t('战略总图', 'Sector map')], ['meso', t('进入章节', 'Enter sector')],
          ['node', t('节点详情', 'Node details')], ['codex', t('智库研读', 'Study notes')],
          ['roster', t('学士编队', 'Ally roster')], ['rifts', t('生成裂隙', 'Seed a rift')],
          ['standard', t('普通战斗', 'Standard battle')], ['boss', t('首领战', 'Boss battle')],
          ['invasion', t('反扑战', 'Invasion')],
        ].map(([id, title]) => button(title, 'scene', `data-scene="${id}"`)).join('')}</div>`;
    } else if (tab === 'growth') {
      const { node } = normalizeSelection();
      content = `<form id="dev-resources" class="dev-form"><div class="dev-numbers">
        ${number('dev-credits', t('算力', 'Credits'), campaign.credits)}
        ${number('dev-reputation', t('声望', 'Reputation'), campaign.reputation)}
        </div><button>${t('应用资源', 'Apply resources')}</button></form>
        <p>${t(`攻击 ${campaign.stats.atk} / 生命上限 ${campaign.stats.max_hp}（由成长规则计算）`, `ATK ${campaign.stats.atk} / max HP ${campaign.stats.max_hp} (computed by game rules)`)}</p>
        ${selector()}
        <form id="dev-mastery" class="dev-form">${number('dev-mastery-value', t('所选节点熟练度', 'Selected node mastery'), node?.mastery || 0, 3)}<button>${t('应用熟练度', 'Apply mastery')}</button></form>
        <div class="dev-buttons">${button(t('解锁全部章节与节点', 'Unlock all sectors and nodes'), 'unlock')}${button(t('解锁全部学士', 'Unlock all allies'), 'allies')}</div>
        <label>${t('装备学士', 'Equip ally')}<select id="dev-ally"><option value="">${t('不装备', 'Unequip')}</option>${campaign.allies.filter(a => !a.is_active_commander).map(a => `<option value="${escape(a.id)}" ${a.id === campaign.equipped_ally ? 'selected' : ''}>${escape(a.name)}</option>`).join('')}</select></label>
        ${button(t('解锁并装备所选学士', 'Unlock and equip selected ally'), 'equip')}
        <label>${t('切换阵营', 'Switch faction')}<select id="dev-faction">${['lumina', 'axiom', 'arbiter'].map(id => `<option value="${id}" ${id === campaign.faction_id ? 'selected' : ''}>${id}</option>`).join('')}</select></label>
        ${button(t('应用阵营（先撤退当前战斗）', 'Switch faction (retreat first)'), 'faction')}`;
    } else if (tab === 'battle') {
      content = ongoing ? `<p>${escape(battle.enemy.name)} // ${t('回合', 'Turn')} ${battle.turn}</p>
        <form id="dev-battle-values" class="dev-form"><div class="dev-numbers">
          ${number('dev-player-hp', t('己方生命', 'Player HP'), battle.player_hp, battle.player_max_hp, 1)}
          ${number('dev-enemy-hp', t('敌方生命', 'Enemy HP'), battle.enemy_hp, battle.enemy_max_hp, 1)}
          ${number('dev-player-shield', t('己方护盾', 'Player shield'), battle.player_shield)}
          ${number('dev-enemy-shield', t('敌方护盾', 'Enemy shield'), battle.enemy_shield)}
          ${number('dev-energy', t('能量', 'Energy'), battle.energy, battle.max_energy)}
          ${number('dev-phase', t('敌方阶段', 'Enemy phase'), battle.enemy_phase, 2, 1)}
        </div><button>${t('应用战斗数值', 'Apply combat values')}</button></form>
        <label>${t('答题指令', 'Answer action')}<select id="dev-action">
          ${['standard', 'defend', 'ultimate', 'ally_assist'].map(id => `<option value="${id}" ${id === ctx().action ? 'selected' : ''}>${id}</option>`).join('')}
        </select></label>
        <div class="dev-buttons">${button(t('答对一次', 'Answer correctly'), 'correct')}${button(t('答错一次', 'Answer incorrectly'), 'wrong')}</div>
        <div class="dev-buttons">${button(t('一键胜利', 'Force victory'), 'victory')}${button(t('一键失败', 'Force defeat'), 'defeat')}${button(t('撤退', 'Retreat'), 'retreat')}</div>
        <p class="dev-hint">${t('答题执行真实回合。强制胜败按正式规则结算，不增加答题次数。', 'Answer controls execute real turns. Forced outcomes use the settlement rules without adding answers.')}</p>` :
        `<p>${t('当前没有进行中的战斗。请在“场景”页开始战斗。', 'No ongoing battle. Start one from Scenes.')}</p>`;
    } else if (tab === 'inspect') {
      const { node } = normalizeSelection();
      const inspection = data.inspection;
      const q = inspection?.question;
      content = selector() +
        `<label>${t('题目', 'Question')}<select id="dev-question">${(node?.questions || []).map(q => `<option value="${escape(q.id)}" ${q.id === questionId ? 'selected' : ''}>${escape(q.id)}</option>`).join('')}</select></label>
        <p class="dev-hint">${t('答案仅通过开发接口读取。', 'Answer keys are read only through developer APIs.')}</p>
        ${q ? `<div class="dev-question"><strong>${escape(q.prompt)}</strong>
          <ol>${q.options.map((option, index) => `<li ${index === inspection.correct_index ? 'class="dev-answer"' : ''}>${escape(option)} ${index === inspection.correct_index ? t('✓ 正确', '✓ Correct') : ''}</li>`).join('')}</ol>
          <p>${escape(q.explanation)}</p><h4>${t('原文溯源', 'Source reference')}</h4><p>${escape(inspection.source || t('未提供溯源', 'No source reference supplied'))}</p></div>` : ''}
        <label>${t('完整测试状态 JSON', 'Full test state JSON')}<textarea id="dev-state-json" readonly spellcheck="false" rows="9"></textarea></label>
        <div class="dev-buttons">${button(t('复制 JSON', 'Copy JSON'), 'copy')}${button(t('下载 JSON', 'Download JSON'), 'download')}</div>`;
    }
    const scroll = panel.querySelector('.dev-body')?.scrollTop || 0;
    panel.innerHTML = `<header><div><strong>NOESIS // DEV</strong><small>${t('独立测试环境', 'Isolated test environment')}</small></div>${button('×', 'close', `aria-label="${t('收起面板', 'Close panel')}"`)}</header>
      <div class="dev-save-label">${campaign ? `${escape(campaign.course_title)}<small>${escape(campaign.campaign_id)}</small>` : t('尚未载入测试存档', 'No test save loaded')}</div>
      <nav>${Object.entries(titles).map(([id, title]) => `<button type="button" data-dev-tab="${id}" class="${tab === id ? 'active' : ''}" aria-pressed="${tab === id}">${title}</button>`).join('')}</nav>
      <div class="dev-body">${content}</div><div class="dev-status" role="status">${escape(busy ? t('处理中…', 'Working…') : message)}</div>`;
    panel.querySelector('.dev-body').scrollTop = scroll;
    const json = panel.querySelector('#dev-state-json');
    if (json) json.value = JSON.stringify(data.state, null, 2);
    panel.querySelectorAll('button,input,select').forEach(el => { if (busy) el.disabled = true; });
    bind();
  }

  async function lists() {
    const [sourceList, saveList] = await Promise.all([bridge.api(`${ROOT}/sources`), bridge.api(`${ROOT}/saves`)]);
    sources = sourceList.sources;
    saves = saveList.saves;
  }

  async function refresh() {
    const id = ctx().campaign?.campaign_id;
    if (!id || busy) return;
    const epoch = ++refreshEpoch;
    let query = '';
    if (tab === 'inspect' && nodeId) {
      const params = new URLSearchParams({ node_id: nodeId });
      if (questionId) params.set('question_id', questionId);
      query = '?' + params;
    }
    try {
      const result = await bridge.api(`${ROOT}/saves/${encodeURIComponent(id)}${query}`);
      if (epoch !== refreshEpoch || ctx().campaign?.campaign_id !== id) return;
      data = result;
      // Do not overwrite edits while a form field is being typed.
      if (!editing()) render();
    } catch (error) {
      if (epoch === refreshEpoch) { message = error.message; render(); }
    }
  }

  async function load(id) {
    data = await bridge.api(`${ROOT}/saves/${encodeURIComponent(id)}`);
    if (data.campaign.lang !== bridge.getLocale()) {
      await bridge.api(`/EduGame-Agent/rpg/noesis/campaigns/${encodeURIComponent(id)}/language`, {
        method: 'POST', body: { lang: bridge.getLocale() },
      });
      data = await bridge.api(`${ROOT}/saves/${encodeURIComponent(id)}`);
    }
    chapterId = data.campaign.active_battle?.chapter_id || null;
    nodeId = data.inspection?.node_id || null;
    questionId = data.inspection?.question.id || null;
    bridge.applySnapshot(data, true);
  }

  async function command(body) {
    const campaign = ctx().campaign;
    if (!campaign) throw new Error(t('请先载入测试存档。', 'Load a test save first.'));
    const battleId = data?.campaign.active_battle?.battle_id;
    data = await bridge.api(`${ROOT}/saves/${encodeURIComponent(campaign.campaign_id)}/commands`, {
      method: 'POST', body: { ...body, ...(battleId ? { battle_id: battleId } : {}) },
    });
    if (data.battle) {
      chapterId = data.battle.chapter_id;
      nodeId = data.inspection?.node_id || nodeId;
      questionId = data.inspection?.question.id || null;
    }
    bridge.applySnapshot(data);
  }

  async function work(fn) {
    if (busy) return;
    busy = true;
    ++refreshEpoch;
    render();
    try {
      while (ctx().busy) await new Promise(resolve => setTimeout(resolve, 25));
      await fn();
      message = t('已完成', 'Done');
    } catch (error) {
      message = error.message;
      bridge.toast(error.message);
    } finally {
      busy = false;
      render();
    }
  }

  function editing() {
    return panel.contains(document.activeElement)
      && document.activeElement.matches('input:not([readonly]),textarea:not([readonly])');
  }

  function submit(event, read, operation) {
    event.preventDefault();
    try {
      const values = read();
      work(() => command({ ...operation, values }));
    } catch (error) {
      message = error.message;
      bridge.toast(error.message);
      render();
    }
  }

  function bind() {
    panel.querySelectorAll('[data-dev-tab]').forEach(el => el.addEventListener('click', () => {
      tab = el.dataset.devTab;
      message = '';
      render();
      if (tab === 'inspect') refresh();
    }));
    panel.querySelector('#dev-chapter')?.addEventListener('change', event => {
      chapterId = event.target.value;
      nodeId = questionId = null;
      render();
      if (tab === 'inspect') refresh();
    });
    panel.querySelector('#dev-node')?.addEventListener('change', event => {
      nodeId = event.target.value;
      questionId = null;
      render();
      if (tab === 'inspect') refresh();
    });
    panel.querySelector('#dev-question')?.addEventListener('change', event => {
      questionId = event.target.value;
      refresh();
    });
    panel.querySelector('#dev-resources')?.addEventListener('submit', event => {
      submit(event, () => ({ credits: integer('dev-credits'), reputation: integer('dev-reputation') }),
        { command: 'resources' });
    });
    panel.querySelector('#dev-mastery')?.addEventListener('submit', event => {
      submit(event, () => ({ mastery: integer('dev-mastery-value') }),
        { command: 'node_progress', node_id: nodeId });
    });
    panel.querySelector('#dev-battle-values')?.addEventListener('submit', event => {
      submit(event, () => Object.fromEntries([['player_hp', 'dev-player-hp'], ['enemy_hp', 'dev-enemy-hp'],
        ['player_shield', 'dev-player-shield'], ['enemy_shield', 'dev-enemy-shield'],
        ['energy', 'dev-energy'], ['enemy_phase', 'dev-phase']].map(([key, id]) => [key, integer(id)])),
      { command: 'battle_patch' });
    });
    panel.querySelectorAll('[data-dev-action]').forEach(el => el.addEventListener('click', async () => {
      const action = el.dataset.devAction;
      if (action === 'close') { setOpen(false); toggle.focus(); return; }
      // Read draft values before work() rerenders the form.
      const source = panel.querySelector('#dev-source')?.value;
      const save = panel.querySelector('#dev-save')?.value;
      const faction = panel.querySelector('#dev-new-faction')?.value;
      const ally = panel.querySelector('#dev-ally')?.value;
      const nextFaction = panel.querySelector('#dev-faction')?.value;
      const answerAction = panel.querySelector('#dev-action')?.value || 'standard';
      await work(async () => {
        if (action === 'create' || action === 'clone') {
          if (action === 'clone' && !source) throw new Error(t('请选择来源课程。', 'Select a source course.'));
          data = await bridge.api(`${ROOT}/saves`, { method: 'POST', body: {
            lang: bridge.getLocale(), faction_id: faction || 'lumina',
            ...(action === 'clone' ? { source_campaign_id: source } : {}),
          } });
          chapterId = nodeId = questionId = null;
          bridge.applySnapshot(data, true);
          await lists();
          tab = 'scenes';
        } else if (action === 'sources') {
          await lists();
        } else if (action === 'load' || action === 'latest') {
          await load(action === 'latest' ? saves[0].campaign_id : save);
          tab = data.campaign.active_battle ? 'battle' : 'scenes';
        } else if (action === 'reset') {
          data = await bridge.api(`${ROOT}/saves/${ctx().campaign.campaign_id}/reset`, { method: 'POST' });
          chapterId = nodeId = questionId = null;
          bridge.applySnapshot(data, true);
          await lists();
        } else if (action === 'delete') {
          await bridge.api(`${ROOT}/saves/${ctx().campaign.campaign_id}`, { method: 'DELETE' });
          data = null;
          bridge.clearSave();
          await lists();
        } else if (action === 'scene') {
          await command({ command: 'scene', scene: el.dataset.scene, ...selection() });
          if (['standard', 'boss', 'invasion'].includes(el.dataset.scene)) tab = 'battle';
          setOpen(false);
        } else if (action === 'unlock') {
          await command({ command: 'unlock_all' });
        } else if (action === 'allies') {
          await command({ command: 'unlock_allies' });
        } else if (action === 'equip') {
          await command({ command: 'equip_ally', ally_id: ally || null });
        } else if (action === 'faction') {
          await command({ command: 'switch_faction', faction_id: nextFaction });
        } else if (['correct', 'wrong', 'victory', 'defeat', 'retreat'].includes(action)) {
          await command({ command: { correct: 'answer_correct', wrong: 'answer_wrong' }[action] || action, action: answerAction });
          if (['victory', 'defeat', 'retreat'].includes(action)) setOpen(false);
        } else if (action === 'copy') {
          const text = JSON.stringify(data.state, null, 2);
          try { await navigator.clipboard.writeText(text); }
          catch { panel.querySelector('#dev-state-json').select(); document.execCommand('copy'); }
        } else if (action === 'download') {
          const url = URL.createObjectURL(new Blob([JSON.stringify(data.state, null, 2)], { type: 'application/json' }));
          const link = document.createElement('a');
          link.href = url;
          link.download = `${data.campaign.campaign_id}.json`;
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
      });
    }));
  }

  render();
  try {
    await lists();
    let remembered;
    try { remembered = localStorage.getItem(SAVE_KEY); } catch {}
    const urlSave = new URLSearchParams(location.search).get('campaign');
    const id = [urlSave, remembered].find(id => saves.some(s => s.campaign_id === id)) || saves[0]?.campaign_id;
    if (id) await load(id);
  } catch (error) { message = error.message; }
  initialized = true;
  render();
  return {
    contextChanged() {
      if (!initialized || busy) return;
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => { if (!editing()) render(); refresh(); }, 80);
    },
  };
}
