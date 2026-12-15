// Source-line IDs are shared by the manuscript, English translation and saves.
// Each still holds through the General's reaction or the following silent beat.
const memories = [
  {name: 'levy', lines: [1669, 1672]},
  {name: 'headman', lines: [1675, 1678]},
  {name: 'elder', lines: [1681, 1683]},
  {name: 'fire', lines: [1686, 1688]},
  {name: 'petition', lines: [1691, 1693]},
];

export function createTestimonyMemory(layer) {
  const frames = new Map();

  function requestFrame(name) {
    if (frames.has(name)) return;
    const image = new Image();
    image.alt = '';
    image.decoding = 'async';
    image.draggable = false;
    image.dataset.memory = name;
    image.addEventListener('load', () => {
      // Late loads must not resurrect an earlier line after a skip or restore.
      if (layer.dataset.memory === name) image.setAttribute('data-current', '');
    }, {once: true});
    frames.set(name, image);
    layer.append(image);
    image.src = new URL('./memory-art/' + name + '.webp', import.meta.url).href;
  }

  return (chapter, event) => {
    const inTestimony = chapter === 8 && event?.kind === 'line' && event.section === '墨麟' &&
      event.line >= 1656 && event.line <= 1696;
    if (!inTestimony) {
      if (!layer.hidden) {
        layer.hidden = true;
        delete layer.dataset.memory;
        for (const image of frames.values()) image.removeAttribute('data-current');
      }
      return;
    }
    layer.hidden = false;
    const name = memories.find(beat => beat.lines.includes(event.line))?.name;
    // A mid-testimony save gives its own still first place in the request queue.
    if (name) requestFrame(name);
    if (frames.size < memories.length) {
      for (const beat of memories) requestFrame(beat.name);
    }
    if (layer.dataset.memory === name) return;
    if (name) layer.dataset.memory = name;
    else delete layer.dataset.memory;
    for (const [key, image] of frames) {
      image.toggleAttribute('data-current', key === name && image.complete && image.naturalWidth > 0);
    }
  };
}
