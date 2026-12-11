/**
 * © 2026 ПравоДіагностика 9: Екстернат (dvdaydenko@gmail.com). Усі права захищено.
 *
 * Детермінований PRNG (FNV-1a + Mulberry32) для індивідуального перемішування
 * варіантів відповідей та генерації коду варіанта V-XXXXXXXX.
 */

import type { McqLetter, VariantId } from '../types/diagnostic';

const CANONICAL_LETTERS: McqLetter[] = ['А', 'Б', 'В', 'Г'];

export function fnv1aHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function computeVariantCode(seedUid: string, variantId: VariantId): string {
  const hash = fnv1aHash(`pravo9|${seedUid}|v${variantId}`);
  return `V-${hash.toString(16).toUpperCase().padStart(8, '0')}`;
}

export interface ShuffledMcqOption {
  canonicalKey: McqLetter; // Stored in answers & graded against official key
  displayLetter: McqLetter; // Shown cleanly as А), Б), В), Г)
  text: string;
}

/**
 * Deterministically shuffles the 4 MCQ options for a student's UID + task number.
 * Preserves canonical keys (А/Б/В/Г) so grading always matches the official variant key.
 */
export function getShuffledMcqOptions(
  seedUid: string,
  variantId: VariantId,
  questionNumber: number,
  options: [string, string, string, string]
): ShuffledMcqOption[] {
  const pairs = CANONICAL_LETTERS.map((canonicalKey, idx) => ({
    canonicalKey,
    text: options[idx],
  }));

  const rand = mulberry32(fnv1aHash(`${seedUid}|v${variantId}|q${questionNumber}`));
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }

  return pairs.map((item, idx) => ({
    canonicalKey: item.canonicalKey,
    displayLetter: CANONICAL_LETTERS[idx],
    text: item.text,
  }));
}

export function pickDeterministicVariant(seedUid: string): VariantId {
  const idx = fnv1aHash(`variant-assign|${seedUid}`) % 5;
  return (idx + 1) as VariantId;
}

/**
 * Picks a uniform random variant (1..5) at the start of an exam attempt.
 * Uses Web Crypto API when available for unbiased distribution.
 */
export function pickRandomVariant(): VariantId {
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    const limit = Math.floor(0xffffffff / 5) * 5;
    let val = 0xffffffff;
    while (val >= limit) {
      globalThis.crypto.getRandomValues(buf);
      val = buf[0];
    }
    return ((val % 5) + 1) as VariantId;
  }
  return (Math.floor(Math.random() * 5) + 1) as VariantId;
}
