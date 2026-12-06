export interface KaraokeWord {
  text: string;
  startNorm: number; // 0..1 within chapter
  endNorm: number;   // 0..1 within chapter
  chunkIndex: number;
}

export interface KaraokeChunk {
  words: KaraokeWord[];
  startNorm: number;
  endNorm: number;
}

export function buildKaraokeChunks(text: string, maxWordsPerChunk = 3): KaraokeChunk[] {
  const rawWords = text
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (rawWords.length === 0) return [];

  // Group into 2-4 word chunks, breaking early on punctuation
  const grouped: string[][] = [];
  let current: string[] = [];
  for (const w of rawWords) {
    current.push(w);
    const endsPhrase = /[.,!?—:;-]$/.test(w);
    if (current.length >= maxWordsPerChunk || (endsPhrase && current.length >= 2)) {
      grouped.push(current);
      current = [];
    }
  }
  if (current.length > 0) {
    if (current.length === 1 && grouped.length > 0 && grouped[grouped.length - 1].length < 4) {
      grouped[grouped.length - 1].push(current[0]);
    } else {
      grouped.push(current);
    }
  }

  // Weight duration per word by character length + small pause weight on punctuation
  const weights: number[] = [];
  for (const group of grouped) {
    for (const w of group) {
      const cleanLen = Math.max(2, w.replace(/[^a-zA-Z0-9]/g, '').length);
      const pauseBonus = /[.,!?—]$/.test(w) ? 2.5 : 0;
      weights.push(cleanLen + 2 + pauseBonus);
    }
  }
  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;

  const chunks: KaraokeChunk[] = [];
  let cursor = 0;
  let wordIdx = 0;

  for (let ci = 0; ci < grouped.length; ci++) {
    const group = grouped[ci];
    const chunkWords: KaraokeWord[] = [];
    const chunkStart = cursor;

    for (const w of group) {
      const wNorm = weights[wordIdx] / totalWeight;
      const startNorm = cursor;
      const endNorm = cursor + wNorm;
      chunkWords.push({
        text: w,
        startNorm,
        endNorm,
        chunkIndex: ci,
      });
      cursor = endNorm;
      wordIdx++;
    }

    chunks.push({
      words: chunkWords,
      startNorm: chunkStart,
      endNorm: cursor,
    });
  }

  return chunks;
}

export function getActiveKaraokeState(
  chunks: KaraokeChunk[],
  chapterProgress: number
): { chunk: KaraokeChunk; activeWordIdxInChunk: number } | null {
  if (chunks.length === 0) return null;
  const p = Math.max(0, Math.min(0.9999, chapterProgress));

  for (const chunk of chunks) {
    if (p >= chunk.startNorm && p <= chunk.endNorm) {
      let activeIdx = chunk.words.length - 1;
      for (let i = 0; i < chunk.words.length; i++) {
        if (p >= chunk.words[i].startNorm && p <= chunk.words[i].endNorm) {
          activeIdx = i;
          break;
        }
      }
      return { chunk, activeWordIdxInChunk: activeIdx };
    }
  }

  const last = chunks[chunks.length - 1];
  return { chunk: last, activeWordIdxInChunk: last.words.length - 1 };
}
