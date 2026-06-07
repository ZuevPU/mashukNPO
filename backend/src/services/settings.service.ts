import { db } from '../db/db.js';
import { systemSettings } from '../db/schema.js';
import { eq } from 'drizzle-orm';

const DEFAULT_THRESHOLDS = [0, 50, 100, 150, 200];
const DEFAULT_EXCHANGE_POINTS = 10;

let thresholdsCache: { level: number; minPoints: number }[] | null = null;
let exchangePointsCache: number | null = null;
let cacheTime = 0;
const CACHE_TTL_MS = 60_000;

export async function getReflectionLevelThresholds(): Promise<{ level: number; minPoints: number }[]> {
  if (thresholdsCache && Date.now() - cacheTime < CACHE_TTL_MS) {
    return thresholdsCache;
  }

  const setting = await db.query.systemSettings.findFirst({
    where: eq(systemSettings.key, 'reflection_level_thresholds'),
  });

  if (setting?.value && Array.isArray(setting.value)) {
    const arr = setting.value as number[];
    thresholdsCache = arr.map((minPoints, i) => ({ level: i + 1, minPoints }));
  } else {
    thresholdsCache = DEFAULT_THRESHOLDS.map((minPoints, i) => ({ level: i + 1, minPoints }));
  }

  cacheTime = Date.now();
  return thresholdsCache;
}

export async function getExchangeAnswerPoints(): Promise<number> {
  if (exchangePointsCache !== null && Date.now() - cacheTime < CACHE_TTL_MS) {
    return exchangePointsCache;
  }

  const setting = await db.query.systemSettings.findFirst({
    where: eq(systemSettings.key, 'exchange_answer_points'),
  });

  exchangePointsCache = setting?.value ? Number(setting.value) : DEFAULT_EXCHANGE_POINTS;
  cacheTime = Date.now();
  return exchangePointsCache;
}

export function calculateLevelFromThresholds(
  reflectionPoints: number,
  thresholds: { level: number; minPoints: number }[],
): number {
  let level = 1;
  for (const t of thresholds) {
    if (reflectionPoints >= t.minPoints) level = t.level;
  }
  return level;
}

export function invalidateSettingsCache() {
  thresholdsCache = null;
  exchangePointsCache = null;
  cacheTime = 0;
}
