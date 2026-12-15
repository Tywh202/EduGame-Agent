import {bodyFontPx, titleFontPx, slates} from './stage-art/slates/manifest.js';

const asset = file => new URL('./stage-art/slates/'+file+'.webp', import.meta.url).href;

// The browser chooses a line composition before downloading the narration.
// Each picture is sized in font-relative units and includes its own edge padding.
export function chapterSlate(n) {
  const entry=slates[n-1];
  if(!entry) throw new RangeError('Unknown chapter '+n);

  const container=document.createElement('div');
  container.className='chapter-slate';
  container.lang='zh-CN';

  const heading=document.createElement('div');
  heading.className='chapter-slate-heading';
  heading.setAttribute('role','heading');
  heading.setAttribute('aria-level','2');
  heading.style.setProperty('--heading-width',(entry.titleSize[0]/titleFontPx)+'em');
  const title=document.createElement('img');
  title.alt=entry.heading;
  title.fetchPriority='high';
  [title.width,title.height]=entry.titleSize;
  title.src=asset(n+'-title');
  heading.append(title);

  const picture=document.createElement('picture');
  picture.className='chapter-slate-note';
  picture.style.setProperty('--wide-width',(entry.wideSize[0]/bodyFontPx)+'em');
  picture.style.setProperty('--narrow-width',(entry.narrowSize[0]/bodyFontPx)+'em');
  const narrow=document.createElement('source');
  narrow.media='(max-width: 640px)';
  narrow.srcset=asset(n+'-note-narrow');
  [narrow.width,narrow.height]=entry.narrowSize;
  const note=document.createElement('img');
  note.alt=entry.note;
  note.fetchPriority='high';
  [note.width,note.height]=entry.wideSize;
  note.src=asset(n+'-note');
  picture.append(narrow,note);
  container.append(heading,picture);
  return container;
}
