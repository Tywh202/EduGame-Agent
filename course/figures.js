// Extract figures on this device. File names stay in local references, outside model input.
const pdfRoot = new URL('../runtime/pdf/', import.meta.url).href;
const empty = () => ({figures: [], detected: 0, filtered: 0, skipped: 0});
const maxFigures = 32;
const maxPages = 80; // Match the text worker's evenly sampled page numbers.
const maxSide = 1280;
const maxUrl = 240_000;

function classify(ops, codes, area, hasText) {
  let paths = 0, raster = 0, coverage = 0, scale = 1;
  const stack = [];
  const images = new Set([codes.paintImageXObject, codes.paintImageXObjectRepeat,
    codes.paintInlineImageXObject, codes.paintInlineImageXObjectGroup,
    codes.paintImageMaskXObject, codes.paintImageMaskXObjectGroup, codes.paintImageMaskXObjectRepeat]);
  const factor = m => m?.length === 6 ? Math.abs(m[0] * m[3] - m[1] * m[2]) : 1;
  for (let i = 0; i < ops.fnArray.length; ++i) {
    const fn = ops.fnArray[i], args = ops.argsArray[i];
    if (fn === codes.save || fn === codes.paintFormXObjectBegin) {
      stack.push(scale);
      if (fn === codes.paintFormXObjectBegin) scale *= factor(args?.[0]);
    } else if (fn === codes.restore || fn === codes.paintFormXObjectEnd) {
      scale = stack.pop() ?? 1;
    } else if (fn === codes.transform) {
      scale *= factor(args);
    } else if (fn === codes.constructPath || fn === codes.rawFillPath) {
      // A chart exported as one compound path can contain dozens of segments.
      paths += args?.[1]?.[0]?.length >= 25 ? 3 : 1;
    } else if (images.has(fn)) {
      raster++;
      coverage += Math.min(1, scale / area);
    }
  }
  if (!hasText) return 2100; // Scans and pages without a usable text layer.
  if (paths >= 3) return 1400 + Math.min(500, paths * 5);
  if (!raster) return null;
  // Ignore small logos on otherwise text-only pages. Evaluate displayed area,
  // since a high-resolution logo can cover a very small part of a slide.
  return coverage < .006 ? 0 : 1000 + Math.round(Math.min(1, coverage * 2) * 900);
}

function thumbnail(canvas) {
  const thumb = document.createElement('canvas');
  thumb.width = thumb.height = 112;
  const ctx = thumb.getContext('2d', {willReadFrequently: true});
  ctx.drawImage(canvas, 0, 0, 112, 112);
  const {data} = ctx.getImageData(0, 0, 112, 112);
  let hash = 2166136261, variation = 0, left = 112, top = 112, right = 0, bottom = 0;
  for (let i = 0; i < data.length; i += 4) {
    for (let channel = 0; channel < 3; ++channel) {
      const color = data[i + channel];
      if (color < 235) {
        const x = i / 4 % 112, y = Math.floor(i / 448);
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
      variation = Math.max(variation, Math.abs(color - data[channel]));
      hash = Math.imul(hash ^ color, 16777619);
    }
  }
  const pad = 5;
  return {
    digest: variation < 5 ? null : hash,
    left: Math.max(0, left - pad) / 112, top: Math.max(0, top - pad) / 112,
    right: Math.min(112, right + pad + 1) / 112, bottom: Math.min(112, bottom + pad + 1) / 112,
  };
}

function encode(canvas) {
  let current = canvas;
  for (const quality of [.89, .75, .64, .56, .5]) {
    if (quality < .7) {
      const next = document.createElement('canvas');
      next.width = Math.max(1, Math.round(current.width * .78));
      next.height = Math.max(1, Math.round(current.height * .78));
      next.getContext('2d').drawImage(current, 0, 0, next.width, next.height);
      current = next;
    }
    const data = current.toDataURL('image/jpeg', quality);
    if (data.length <= maxUrl && data.startsWith('data:image/jpeg;base64,')) return data;
  }
  throw Error('Image too large');
}

async function pdfFigures(file, parsed, en, onProgress) {
  const pdf = await import(pdfRoot + 'pdf.mjs');
  pdf.GlobalWorkerOptions.workerSrc = pdfRoot + 'pdf.worker.mjs';
  const task = pdf.getDocument({
    data: new Uint8Array(await file.arrayBuffer()), maxImageSize: 16_000_000,
    canvasMaxAreaInBytes: 20_000_000, isEvalSupported: false,
    cMapUrl: pdfRoot + 'cmaps/', cMapPacked: true, standardFontDataUrl: pdfRoot + 'standard_fonts/',
    wasmUrl: pdfRoot + 'wasm/', iccUrl: pdfRoot + 'iccs/',
  });
  const result = empty(), seen = new Set();
  const canvas = document.createElement('canvas');
  try {
    const doc = await task.promise;
    const count = Math.min(doc.numPages, maxPages);
    const options = {annotationMode: pdf.AnnotationMode.DISABLE};
    for (let i = 0; i < count; ++i) {
      const number = 1 + Math.round(i * (doc.numPages - 1) / Math.max(1, count - 1));
      const label = en ? 'Page ' + number : '第 ' + number + ' 页';
      const context = parsed.sections.filter(s => s.ref.endsWith(' / ' + label))
        .map(s => s.text).join(' ').slice(0, 400);
      let page, counted = false;
      try {
        page = await doc.getPage(number);
        const {width, height} = page.getViewport({scale: 1});
        const side = Math.max(width, height);
        if (!Number.isFinite(side) || Math.min(width, height) < 1 || side > 1e6) throw Error('Invalid PDF page');
        const ops = await page.getOperatorList(options);
        const score = classify(ops, pdf.OPS, width * height, !!context);
        if (score === null) continue;
        result.detected++;
        counted = true;
        if (!score) { result.filtered++; continue; }
        const viewport = page.getViewport({scale: maxSide / side});
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        await page.render({...options, canvas, canvasContext: canvas.getContext('2d'), viewport}).promise;
        const {digest, left, top, right, bottom} = thumbnail(canvas);
        if (digest === null || seen.has(digest)) { result.filtered++; continue; }
        // Scanned figures are often surrounded by paper margins. Re-render
        // the visible region from the PDF so small labels retain their detail.
        const w = viewport.width * (right - left), h = viewport.height * (bottom - top);
        if (w > 0 && h > 0 && Math.max(w, h) < maxSide * .81) {
          const zoom = Math.min(3, maxSide / Math.max(w, h));
          const crop = page.getViewport({scale: maxSide / side * zoom});
          canvas.width = Math.round(w * zoom);
          canvas.height = Math.round(h * zoom);
          const transform = [1, 0, 0, 1, -crop.width * left, -crop.height * top];
          await page.render({...options, canvas, canvasContext: canvas.getContext('2d'),
            viewport: crop, transform}).promise;
        }
        seen.add(digest);
        result.figures.push({ref: file.name + ' / ' + label, data: encode(canvas), context, score});
      } catch {
        if (!counted) result.detected++;
        result.skipped++;
      } finally {
        page?.cleanup();
        canvas.width = canvas.height = 0;
        onProgress?.(i + 1, count);
      }
    }
  } finally {
    await task.destroy();
  }
  const total = result.figures.length;
  if (total > maxFigures) {
    result.skipped += total - maxFigures;
    result.figures = Array.from({length: maxFigures}, (_, i) =>
      result.figures.slice(Math.floor(i * total / maxFigures), Math.floor((i + 1) * total / maxFigures))
        .reduce((best, item) => item.score > best.score ? item : best));
  }
  return result;
}

export async function extractFigures(file, parsed, lang, onProgress) {
  if (/\.pdf$/i.test(file.name)) return pdfFigures(file, parsed, lang === 'en', onProgress);
  if (!parsed.visuals?.figures) return empty();
  const {figures, detected, filtered, skipped} = parsed.visuals;
  return {detected, filtered, skipped, figures: figures.map(item => ({
    ...item, ref: file.name + ' / ' + item.ref, context: item.context.slice(0, 400),
  }))};
}
