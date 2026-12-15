// Production cues are attached to the author's section headings, never embedded in dialogue.
const trials = {
  '剑灵三问': ['sword', 3], '海妖群战': ['reef', 3], '山精遭遇战': ['ridge', 3],
  '矿道妖物战': ['mine', 2], '田埂盘问': ['bracelet', 1], '山妖群战': ['grove', 2],
  '解锁边关': ['archive', 1], '冰蝎子': ['snow', 2], '猜灯谜': ['riddle', 1],
  '龙警察盘问战': ['patrol', 3], '黑龙王灰冠': ['dragon', 20],
};

export function parseStory(markdown) {
  const chapters = [], lines = markdown.replace(/\r/g, '').split('\n');
  let chapter, speaker = '', branch = '', section = '', skipDirections = false, epilogue = false;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index].trim();
    const chapterTitle = line.match(/^# 第\s*(\d+)\s*章[：:](.*)$/);
    if (chapterTitle) {
      chapter = {number: Number(chapterTitle[1]), title: chapterTitle[2], events: []};
      chapters.push(chapter);
      speaker = branch = section = '';
      skipDirections = false;
      epilogue = false;
      continue;
    }
    if (!chapter || !line) continue;
    const add = (kind, extra = {}) => chapter.events.push({kind, line: index + 1, branch, ...extra});
    if (line.startsWith('---')) { skipDirections = false; speaker = ''; continue; }
    if (line.startsWith('#')) {
      epilogue = false;
      speaker = '';
      skipDirections = false;
      const title = line.replace(/^#+\s*(?:🎮)?【?/, '').replace(/】$/, '');
      if (title.includes('答题触发点')) {
        const entry = Object.entries(trials).find(([name]) => title.includes(name));
        if (!entry) throw Error('Unknown encounter ' + title);
        add('trial', {key:entry[1][0], count:entry[1][1]});
        if (entry[1][0] === 'mine') add('ride');
        skipDirections = true;
      } else if (title.startsWith('分支选择') || title === '最终选择') {
        branch = '';
        add('choice', {key: title === '最终选择' ? 'ending' : 'route'});
        skipDirections = true;
      } else if (title.includes('结尾旁白') || title === '开场旁白') {
        section = title === '开场旁白' ? 'opening' : 'closing';
        branch = '';
      } else {
        branch = title.startsWith('分支 A') ? 'sea' : title.startsWith('分支 B') ? 'land' :
          title.startsWith('结局一') ? 'home' : title.startsWith('结局二') ? 'stay' : '';
        section = title.replace(/^(?:场景[一二三四五六七八九十]+|分支 [AB]|终局|结局[一二])：/, '');
        add('scene', {title: section});
      }
      continue;
    }
    if (line.includes('【系统提示')) { add('gift'); continue; }
    if (/^(?:>\s*)?\*\*【/.test(line)) {
      if (branch && line.includes('尾声旁白')) epilogue = true;
      continue;
    }
    if (line.startsWith('>') && skipDirections) continue;
    if (skipDirections && !line.startsWith('>')) skipDirections = false;
    const who = line.match(/^\*\*(.+?)[：:]\*\*$/);
    if (who) { speaker = who[1]; continue; }
    if (line === '>') continue;
    const text = line.replace(/^>\s?/, '').replace(/^\*(.+)\*$/, '$1');
    if (!text) continue;
    // The physical lines in a speech paragraph (including stage directions) belong to one speaker.
    let body = text;
    if (speaker) {
      let j = index + 1;
      while (j < lines.length && lines[j].trim() && !/^(?:\*|#|>|---)/.test(lines[j].trim())) {
        body += '\n' + lines[j].trim(); j++;
      }
      add('line', {speaker, text:body, section});
      index = j - 1;
    } else {
      if (text.startsWith('不论走哪条路')) branch = '';
      add('line', {speaker:'', text:body, section, ...(epilogue ? {epilogue:true} : {})});
    }
    speaker = '';
  }
  for (const ch of chapters) {
    for (let i = 0; i < ch.events.length; i++) {
      const event = ch.events[i];
      if (event.kind !== 'scene') continue;
      const cast = new Set();
      for (let j = i + 1; j < ch.events.length && ch.events[j].kind !== 'scene'; j++) {
        const who = ch.events[j].speaker;
        if (who) for (const name of who.split(' & ')) cast.add(name);
      }
      event.characters = [...cast];
    }
  }
  return chapters;
}

export function eligible(event, choices) {
  return !event.branch || event.branch === choices.route || event.branch === choices.ending;
}

// First-edition saves stored an event index. Chiling's case used to sit inside
// the stay branch. Resume at the same speech, even if it is now a shared line.
export function restoreStoryOrder(save, chapter) {
  if (save.storyOrder === 2) return save;
  const old = save.at;
  if (save.chapter === 8 && old > 150) {
    const events = chapter.events;
    const home = events.findIndex(e => e.kind === 'scene' && e.branch === 'home');
    const stay = events.findIndex(e => e.kind === 'scene' && e.branch === 'stay');
    const choice = events.findIndex(e => e.key === 'ending');
    if (old === 151) save.at = home;
    else if (old <= 170) save.at = home + 2 + (old - 152);
    else if (old === 171) save.at = stay;
    else if (old <= 190) save.at = choice - (191 - old);
    else save.at = stay + 1 + (old - 191);
  }
  // Old index 150 opened the choice; it now starts Chiling's request.
  save.storyOrder = 2;
  return save;
}

export function displayTitle(text) { return text.replaceAll('\u00b7', '　'); }
