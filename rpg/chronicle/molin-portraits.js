// The same plate and the same manuscript cue serve both dialogue languages.
const plate = [
  'startled', 'uneasy', 'steady',
  'pleading', 'farewell', 'joy',
  'shielding', 'weeping', 'shaken',
];

const performances = {
  7: {
    '墨麟': {
      initial: 'startled',
      changes: {1332:'uneasy',1377:'steady'},
    },
  },
  8: {
    '宫道\u00b7龙警察盘问': {initial:'uneasy'},
    '宫殿门前': {
      initial:'steady',
      changes:{1543:'pleading'},
    },
    '墨麟': {
      initial:'shielding',
      changes:{1637:'weeping'},
    },
    '救治': {initial:'shaken'},
    '带妹妹回家': {initial:'farewell'},
    '允许妹妹留下': {initial:'joy'},
  },
};

const byChapter = new WeakMap();

export function molinExpression(chapter, event) {
  if (event.speaker !== '墨麟') return null;
  if (!byChapter.has(chapter)) {
    const cues = new Map();
    let scene, pose;
    for (const beat of chapter.events) {
      if (beat.kind === 'scene') {
        scene = performances[chapter.number]?.[beat.title];
        pose = scene?.initial ?? 'steady';
      } else if (beat.kind === 'line' && (!beat.speaker || beat.speaker === '墨麟')) {
        pose = scene?.changes?.[beat.line] ?? pose;
        if (beat.speaker === '墨麟') cues.set(beat.line, pose);
      }
    }
    byChapter.set(chapter, cues);
  }
  return byChapter.get(chapter).get(event.line) ?? 'steady';
}

export function showMolinPortrait(node, pose) {
  const index = plate.indexOf(pose);
  node.dataset.expression = pose;
  node.style.backgroundImage = 'url("' + new URL('./stage-art/molin-portraits.webp', import.meta.url).href + '")';
  node.style.backgroundSize = '300% 300%';
  node.style.backgroundPosition = (index % 3) * 50 + '% ' + Math.floor(index / 3) * 50 + '%';
}
