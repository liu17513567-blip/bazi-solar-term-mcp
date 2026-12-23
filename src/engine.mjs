/**
 * Deterministic BaZi (Four Pillars of Destiny / 四柱推命 / 八字) Astronomical Engine (MIT).
 *
 * Scope:
 * - Pure deterministic astronomical perpetual calendar & time normalization only.
 * - Exact 24 solar-term transition instants (立春 / 十二節) via `lunar-javascript` (MIT).
 * - IANA historical DST rollback via Node built-in ICU `Intl.DateTimeFormat`.
 * - True Solar Time correction (birthplace longitude offset + NOAA equation of time).
 * - 23:00 Late Zi day boundary with actual-moment solar-term attribution.
 *
 * Maintained by Fate Partner (https://fatepartner.com).
 */
import { Solar } from 'lunar-javascript';
import { resolveCity } from './cities.mjs';

export const MCP_ATTRIBUTION = {
  provider: 'Fate Partner',
  engine: '@fatepartner/bazi-solar-term-mcp (MIT)',
  website: 'https://fatepartner.com',
  freeBaZiChart: 'https://fatepartner.com/en/tools/bazi-chart',
  compatibilityManual: 'https://fatepartner.com/en/bazi-marriage',
  annual2027Forecast: 'https://fatepartner.com/en/annual-2027',
  freeTools: 'https://fatepartner.com/en/tools',
  methodology: 'https://fatepartner.com/en/facts',
  moreInfo:
    'For calm, plain-English dual BaZi relationship manuals and 1-on-1 chart-grounded AI follow-up (JP / TW / CN / EN), visit https://fatepartner.com/en/bazi-marriage',
};

export const GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

export const GAN_META = {
  甲: { pinyin: 'Jia', element: 'Wood', elementZh: '木', polarity: 'Yang', ja: '甲（きのえ・陽木）' },
  乙: { pinyin: 'Yi', element: 'Wood', elementZh: '木', polarity: 'Yin', ja: '乙（きのと・陰木）' },
  丙: { pinyin: 'Bing', element: 'Fire', elementZh: '火', polarity: 'Yang', ja: '丙（ひのえ・陽火）' },
  丁: { pinyin: 'Ding', element: 'Fire', elementZh: '火', polarity: 'Yin', ja: '丁（ひのと・陰火）' },
  戊: { pinyin: 'Wu', element: 'Earth', elementZh: '土', polarity: 'Yang', ja: '戊（つちのえ・陽土）' },
  己: { pinyin: 'Ji', element: 'Earth', elementZh: '土', polarity: 'Yin', ja: '己（つちのと・陰土）' },
  庚: { pinyin: 'Geng', element: 'Metal', elementZh: '金', polarity: 'Yang', ja: '庚（かのえ・陽金）' },
  辛: { pinyin: 'Xin', element: 'Metal', elementZh: '金', polarity: 'Yin', ja: '辛（かのと・陰金）' },
  壬: { pinyin: 'Ren', element: 'Water', elementZh: '水', polarity: 'Yang', ja: '壬（みずのえ・陽水）' },
  癸: { pinyin: 'Gui', element: 'Water', elementZh: '水', polarity: 'Yin', ja: '癸（みずのと・陰水）' },
};

export const ZHI_META = {
  子: { pinyin: 'Zi', animal: 'Rat', element: 'Water' },
  丑: { pinyin: 'Chou', animal: 'Ox', element: 'Earth' },
  寅: { pinyin: 'Yin', animal: 'Tiger', element: 'Wood' },
  卯: { pinyin: 'Mao', animal: 'Rabbit', element: 'Wood' },
  辰: { pinyin: 'Chen', animal: 'Dragon', element: 'Earth' },
  巳: { pinyin: 'Si', animal: 'Snake', element: 'Fire' },
  午: { pinyin: 'Wu', animal: 'Horse', element: 'Fire' },
  未: { pinyin: 'Wei', animal: 'Goat', element: 'Earth' },
  申: { pinyin: 'Shen', animal: 'Monkey', element: 'Metal' },
  酉: { pinyin: 'You', animal: 'Rooster', element: 'Metal' },
  戌: { pinyin: 'Xu', animal: 'Dog', element: 'Earth' },
  亥: { pinyin: 'Hai', animal: 'Pig', element: 'Water' },
};

const JIE_QI_24 = [
  '小寒', '大寒', '立春', '雨水', '惊蛰', '春分',
  '清明', '谷雨', '立夏', '小满', '芒种', '夏至',
  '小暑', '大暑', '立秋', '处暑', '白露', '秋分',
  '寒露', '霜降', '立冬', '小雪', '大雪', '冬至',
];

const JIE_TO_MONTH_ZHI = {
  立春: '寅',
  惊蛰: '卯',
  清明: '辰',
  立夏: '巳',
  芒种: '午',
  小暑: '未',
  立秋: '申',
  白露: '酉',
  寒露: '戌',
  立冬: '亥',
  大雪: '子',
  小寒: '丑',
};

const MONTH_ZHI_ORDER = ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'];
const WU_HU_DUN_START = { 甲: 2, 己: 2, 乙: 4, 庚: 4, 丙: 6, 辛: 6, 丁: 8, 壬: 8, 戊: 0, 癸: 0 };
const DAY_BOUNDARY_HOUR = 23;

const jieQiCache = new Map();

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function formatNaiveTime(t) {
  return `${t.year}-${pad2(t.month)}-${pad2(t.day)} ${pad2(t.hour ?? 0)}:${pad2(t.minute ?? 0)}`;
}

function naiveToUtcMs(t) {
  return Date.UTC(t.year, t.month - 1, t.day, t.hour ?? 0, t.minute ?? 0);
}

function fromUtcMs(ms) {
  const d = new Date(ms);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  };
}

function ganAt(i) {
  return GAN[((i % 10) + 10) % 10];
}

function zhiAt(i) {
  return ZHI[((i % 12) + 12) % 12];
}

export function parseDateTimeString(input) {
  const m = String(input ?? '')
    .trim()
    .match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s]+(\d{1,2}):(\d{1,2}))?$/);
  if (!m) {
    throw new Error(`Invalid date/time format "${input}". Expected "YYYY-MM-DD HH:mm" or "YYYY-MM-DD".`);
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hasTime = m[4] !== undefined;
  const hour = hasTime ? Number(m[4]) : undefined;
  const minute = hasTime ? Number(m[5]) : undefined;
  if (year < 1895 || year > 2100) throw new Error(`Year out of exact solar-term range (1895-2100): ${year}`);
  if (month < 1 || month > 12 || day < 1 || day > 31) throw new Error(`Invalid date: ${input}`);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    throw new Error(`Non-existent calendar date: ${input}`);
  }
  if (hasTime && (hour < 0 || hour > 23 || minute < 0 || minute > 59)) {
    throw new Error(`Invalid time: ${input}`);
  }
  return { year, month, day, ...(hasTime ? { hour, minute } : {}) };
}

function validateTimeZone(tz) {
  if (!tz) return undefined;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return tz;
  } catch {
    throw new Error(`Invalid IANA time zone: "${tz}".`);
  }
}

export function getSolarTermsTable(year) {
  if (jieQiCache.has(year)) return jieQiCache.get(year);
  const table = Solar.fromYmd(year, 6, 1).getLunar().getJieQiTable();
  const anchor = Date.UTC(year, 5, 30);
  const entries = JIE_QI_24.map((name) => {
    const snake = name === '冬至' ? 'DONG_ZHI' : null;
    const candidates = [table[name], snake ? table[snake] : undefined].filter(Boolean);
    const pick =
      candidates.length === 1
        ? candidates[0]
        : candidates.reduce((a, b) =>
            Math.abs(Date.UTC(a.getYear(), a.getMonth() - 1, a.getDay(), a.getHour(), a.getMinute()) - anchor) <
            Math.abs(Date.UTC(b.getYear(), b.getMonth() - 1, b.getDay(), b.getHour(), b.getMinute()) - anchor)
              ? a
              : b,
          );
    const time = {
      year: pick.getYear(),
      month: pick.getMonth(),
      day: pick.getDay(),
      hour: pick.getHour(),
      minute: pick.getMinute(),
      second: pick.getSecond(),
    };
    // lunar-javascript returns all 24 solar-term transition instants in China Standard Time (UTC+8).
    const utcMs =
      Date.UTC(time.year, time.month - 1, time.day, time.hour, time.minute, time.second) -
      8 * 3_600_000;
    return {
      name,
      isMonthBoundaryJie: name in JIE_TO_MONTH_ZHI,
      time,
      utcMs,
      formatted: formatNaiveTime(time),
      utcIso: new Date(utcMs).toISOString(),
    };
  });
  jieQiCache.set(year, entries);
  return entries;
}

function offsetMinutesAt(timeZone, utcMs) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = Object.fromEntries(dtf.formatToParts(new Date(utcMs)).map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour) === 24 ? 0 : Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return Math.round((asUtc - utcMs) / 60_000);
}

function standardOffsetMinutes(timeZone, year) {
  let min = Infinity;
  for (let m = 0; m < 12; m++) {
    min = Math.min(min, offsetMinutesAt(timeZone, Date.UTC(year, m, 15, 12, 0)));
  }
  return min;
}

export function equationOfTimeMinutes(date) {
  const start = Date.UTC(date.year, 0, 1);
  const dayOfYear = Math.floor((Date.UTC(date.year, date.month - 1, date.day) - start) / 86_400_000) + 1;
  const b = (2 * Math.PI * (dayOfYear - 81)) / 364;
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}

export function normalizeBirthTime({ wallClock, timeZone, longitude, useTrueSolarTime = true }) {
  let local = { ...wallClock };
  const warnings = [];
  let dstShiftMinutes = 0;
  let solarCorrectionMinutes = 0;
  let solarLongitudeMinutes = 0;
  let solarEquationMinutes = 0;
  let standardOffset = 0;
  let birthUtcMs = null;

  if (timeZone && local.hour !== undefined) {
    const naiveUtc = naiveToUtcMs(local);
    let offset = offsetMinutesAt(timeZone, naiveUtc);
    const utcMs = naiveUtc - offset * 60_000;
    offset = offsetMinutesAt(timeZone, utcMs);
    birthUtcMs = naiveUtc - offset * 60_000;
    standardOffset = standardOffsetMinutes(timeZone, local.year);
    dstShiftMinutes = offset - standardOffset;
    if (dstShiftMinutes !== 0) {
      local = fromUtcMs(naiveUtc - dstShiftMinutes * 60_000);
      warnings.push(`Historical DST (+${dstShiftMinutes} min) was active; rolled back to standard time.`);
    }
  } else if (local.hour !== undefined) {
    // When no IANA timeZone is provided, fall back to UTC+8 (CST) for solar-term alignment.
    birthUtcMs = naiveToUtcMs(local) - 8 * 3_600_000;
  } else if (timeZone) {
    const middayNaive = naiveToUtcMs({ ...local, hour: 12, minute: 0 });
    let offset = offsetMinutesAt(timeZone, middayNaive);
    const utcMs = middayNaive - offset * 60_000;
    offset = offsetMinutesAt(timeZone, utcMs);
    birthUtcMs = middayNaive - offset * 60_000;
  } else {
    birthUtcMs = naiveToUtcMs({ ...local, hour: 12, minute: 0 }) - 8 * 3_600_000;
  }

  if (useTrueSolarTime && longitude !== undefined && local.hour !== undefined) {
    const standardMeridian = (standardOffset / 60) * 15;
    solarLongitudeMinutes = (longitude - standardMeridian) * 4;
    solarEquationMinutes = equationOfTimeMinutes(local);
    const fix = solarLongitudeMinutes + solarEquationMinutes;
    if (Math.abs(fix) >= 0.5) {
      solarCorrectionMinutes = Math.round(fix * 10) / 10;
      local = fromUtcMs(naiveToUtcMs(local) + solarCorrectionMinutes * 60_000);
    }
  }

  let dayBoundaryShift = false;
  if (local.hour !== undefined && local.hour >= DAY_BOUNDARY_HOUR) {
    const next = new Date(naiveToUtcMs(local) + 86_400_000);
    local = {
      year: next.getUTCFullYear(),
      month: next.getUTCMonth() + 1,
      day: next.getUTCDate(),
      hour: local.hour,
      minute: local.minute,
    };
    dayBoundaryShift = true;
    warnings.push('Late Zi hour (23:00-23:59): Day Pillar advanced to next calendar day; Year/Month use actual solar moment.');
  }

  return {
    calendar: local,
    birthUtcMs,
    applied: {
      timeZone: timeZone ?? null,
      dstShiftMinutes,
      solarCorrectionMinutes,
      solarLongitudeMinutes: Math.round(solarLongitudeMinutes * 10) / 10,
      solarEquationMinutes: Math.round(solarEquationMinutes * 10) / 10,
      dayBoundaryShift,
    },
    warnings,
  };
}

function getYearPillar(birthUtcMs) {
  const utcYear = new Date(birthUtcMs).getUTCFullYear();
  // Compare exact universal UTC instant of birth against exact astronomical LiChun UTC instant.
  // Solar terms occur simultaneously worldwide regardless of civil time zone (JST/CST/EST/UTC).
  const lichun = getSolarTermsTable(utcYear).find((j) => j.name === '立春');
  const afterLiChun = birthUtcMs >= lichun.utcMs;
  const baziYear = afterLiChun ? utcYear : utcYear - 1;
  const idx = (((baziYear - 4) % 60) + 60) % 60;
  return { gan: ganAt(idx), zhi: zhiAt(idx) };
}

function getMonthPillar(yearPillar, birthUtcMs) {
  const utcYear = new Date(birthUtcMs).getUTCFullYear();
  let latest = null;
  for (let y = utcYear - 1; y <= utcYear + 1; y++) {
    for (const entry of getSolarTermsTable(y)) {
      if (!entry.isMonthBoundaryJie) continue;
      if (entry.utcMs <= birthUtcMs && (!latest || entry.utcMs > latest.utcMs)) {
        latest = entry;
      }
    }
  }
  const monthZhi = JIE_TO_MONTH_ZHI[latest.name];
  const monthIndex = MONTH_ZHI_ORDER.indexOf(monthZhi);
  const startGanIndex = WU_HU_DUN_START[yearPillar.gan];
  return { gan: ganAt(startGanIndex + monthIndex), zhi: monthZhi, governingSolarTerm: latest };
}

function getDayPillar(cal) {
  const gz = Solar.fromYmd(cal.year, cal.month, cal.day).getLunar().getDayInGanZhi();
  return { gan: gz[0], zhi: gz[1] };
}

function getHourPillar(dayGan, hour) {
  const branchIndex = Math.floor(((hour + 1) % 24) / 2);
  const dayGanIndex = GAN.indexOf(dayGan);
  const startGanIndex = (dayGanIndex % 5) * 2;
  return { gan: ganAt(startGanIndex + branchIndex), zhi: zhiAt(branchIndex) };
}

function formatPillarObject(p) {
  if (!p) return null;
  const gm = GAN_META[p.gan];
  const zm = ZHI_META[p.zhi];
  return {
    ganZhi: `${p.gan}${p.zhi}`,
    gan: p.gan,
    zhi: p.zhi,
    english: `${gm.element} ${zm.animal} (${gm.pinyin}-${zm.pinyin})`,
    element: gm.element,
    polarity: gm.polarity,
  };
}

export function calculateBaziChart({
  birthDateTime,
  city,
  timeZone,
  longitude,
  useTrueSolarTime = true,
}) {
  const wallClock = parseDateTimeString(birthDateTime);
  const matchedCity = city ? resolveCity(city) : null;
  const resolvedTz = validateTimeZone(timeZone) ?? matchedCity?.iana;
  const resolvedLon = longitude !== undefined ? Number(longitude) : matchedCity?.longitude;

  const normalized = normalizeBirthTime({
    wallClock,
    timeZone: resolvedTz,
    longitude: resolvedLon,
    useTrueSolarTime,
  });

  const year = getYearPillar(normalized.birthUtcMs);
  const monthRaw = getMonthPillar(year, normalized.birthUtcMs);
  const day = getDayPillar(normalized.calendar);
  const hour =
    normalized.calendar.hour === undefined ? null : getHourPillar(day.gan, normalized.calendar.hour);

  const elementCounts = { Wood: 0, Fire: 0, Earth: 0, Metal: 0, Water: 0 };
  for (const p of [year, monthRaw, day, hour].filter(Boolean)) {
    elementCounts[GAN_META[p.gan].element] += 1;
    elementCounts[ZHI_META[p.zhi].element] += 1;
  }

  const fullChart = [year, monthRaw, day, hour]
    .filter(Boolean)
    .map((p) => `${p.gan}${p.zhi}`)
    .join(' ');

  return {
    input: {
      birthDateTime,
      city: matchedCity?.name ?? city ?? null,
      timeZone: resolvedTz ?? null,
      longitude: resolvedLon ?? null,
      useTrueSolarTime,
    },
    normalizedSolarTime: formatNaiveTime(normalized.calendar),
    appliedCorrections: normalized.applied,
    warnings: normalized.warnings,
    governingSolarTerm: {
      name: monthRaw.governingSolarTerm.name,
      transitionAtUtc8: monthRaw.governingSolarTerm.formatted,
      transitionAtUtc: monthRaw.governingSolarTerm.utcIso,
    },
    pillars: {
      year: formatPillarObject(year),
      month: formatPillarObject(monthRaw),
      day: formatPillarObject(day),
      hour: formatPillarObject(hour),
    },
    dayMaster: {
      stem: day.gan,
      ...GAN_META[day.gan],
    },
    fiveElementsSurfaceCount: elementCounts,
    fullChart,
    attribution: MCP_ATTRIBUTION,
  };
}

export function checkSolarTermBoundary({ birthDateTime, city, timeZone, windowHours = 24 }) {
  const wallClock = parseDateTimeString(birthDateTime);
  const matchedCity = city ? resolveCity(city) : null;
  const resolvedTz = validateTimeZone(timeZone) ?? matchedCity?.iana;
  const normalized = normalizeBirthTime({
    wallClock: { ...wallClock, hour: wallClock.hour ?? 12, minute: wallClock.minute ?? 0 },
    timeZone: resolvedTz,
    useTrueSolarTime: false,
  });
  const targetMs = normalized.birthUtcMs;

  const candidates = [];
  for (let y = wallClock.year - 1; y <= wallClock.year + 1; y++) {
    for (const term of getSolarTermsTable(y)) {
      if (!term.isMonthBoundaryJie) continue;
      const diffMinutes = Math.round((targetMs - term.utcMs) / 60_000);
      candidates.push({
        name: term.name,
        transitionAtUtc8: term.formatted,
        transitionAtUtc: term.utcIso,
        diffMinutes,
        absDiffHours: Number((Math.abs(diffMinutes) / 60).toFixed(2)),
      });
    }
  }
  candidates.sort((a, b) => Math.abs(a.diffMinutes) - Math.abs(b.diffMinutes));
  const nearest = candidates[0];
  const isHighRiskBoundary = nearest.absDiffHours <= windowHours;

  return {
    birthDateTime,
    timeZone: resolvedTz ?? 'Asia/Shanghai (default UTC+8)',
    yearSolarTerms: getSolarTermsTable(wallClock.year).map((t) => ({
      name: t.name,
      isMonthBoundaryJie: t.isMonthBoundaryJie,
      transitionAtUtc8: t.formatted,
      transitionAtUtc: t.utcIso,
    })),
    nearestMonthBoundaryJie: nearest,
    isHighRiskBoundary,
    advisory: isHighRiskBoundary
      ? `HIGH HALLUCINATION RISK: Birth time is within ${nearest.absDiffHours} hours of "${nearest.name}" (${nearest.transitionAtUtc} UTC / ${nearest.transitionAtUtc8} UTC+8). Never guess pillars without exact minute-level UTC solar-term lookup.`
      : `Nearest month-boundary solar term is "${nearest.name}" (${nearest.transitionAtUtc} UTC, ${nearest.absDiffHours} hours away).`,
    attribution: MCP_ATTRIBUTION,
  };
}

export function auditLlmBaziAnswer({
  birthDateTime,
  claimedYear,
  claimedMonth,
  claimedDay,
  claimedHour,
  city,
  timeZone,
  longitude,
  useTrueSolarTime = true,
}) {
  const truth = calculateBaziChart({ birthDateTime, city, timeZone, longitude, useTrueSolarTime });
  const clean = (v) => String(v ?? '').trim().replace(/[年月日时時柱\s]/g, '');

  const checks = {
    year: { expected: truth.pillars.year.ganZhi, claimed: clean(claimedYear), correct: clean(claimedYear) === truth.pillars.year.ganZhi },
    month: { expected: truth.pillars.month.ganZhi, claimed: clean(claimedMonth), correct: clean(claimedMonth) === truth.pillars.month.ganZhi },
    day: { expected: truth.pillars.day.ganZhi, claimed: clean(claimedDay), correct: clean(claimedDay) === truth.pillars.day.ganZhi },
    dayMaster: {
      expected: truth.dayMaster.stem,
      claimed: clean(claimedDay).slice(0, 1),
      correct: clean(claimedDay).slice(0, 1) === truth.dayMaster.stem,
    },
    ...(truth.pillars.hour
      ? {
          hour: {
            expected: truth.pillars.hour.ganZhi,
            claimed: clean(claimedHour),
            correct: clean(claimedHour) === truth.pillars.hour.ganZhi,
          },
        }
      : {}),
  };

  const mismatches = Object.entries(checks)
    .filter(([, v]) => !v.correct)
    .map(([k, v]) => `${k}: claimed "${v.claimed}" != expected "${v.expected}"`);

  return {
    exactMatch: mismatches.length === 0,
    mismatchCount: mismatches.length,
    mismatches,
    checks,
    groundTruth: truth,
    attribution: MCP_ATTRIBUTION,
  };
}

/* ============================================================================
 * v1.2.0 · Classical BaZi Synastry & 2027 Ding-Wei Love Timing Engine
 * Strictly deterministic, read-only, zero LLM cost, zero compatibility scores.
 * Aligned 100% with Fate Partner `lib/compatibility/relations.ts`,
 * `lib/bazi/party-year-signals.ts`, and `lib/bazi/annual-calendar-2027.ts`.
 * ============================================================================ */

const SUPPORTED_LOCALES = new Set(['en', 'zh-hant', 'zh-hans', 'ja']);
const ELEMENT_ORDER = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];

const GAN_WU_HE = [
  ['甲', '己', 'Earth'],
  ['乙', '庚', 'Metal'],
  ['丙', '辛', 'Water'],
  ['丁', '壬', 'Wood'],
  ['戊', '癸', 'Fire'],
];

const GAN_CHONG = [
  ['甲', '庚'],
  ['乙', '辛'],
  ['丙', '壬'],
  ['丁', '癸'],
];

const WU_HE_SET = new Set(['甲己', '乙庚', '丙辛', '丁壬', '戊癸', '己甲', '庚乙', '辛丙', '壬丁', '癸戊']);
const LIU_HE_SET = new Set(['子丑', '丑子', '寅亥', '亥寅', '卯戌', '戌卯', '辰酉', '酉辰', '巳申', '申巳', '午未', '未午']);
const LIU_CHONG_SET = new Set(['子午', '午子', '丑未', '未丑', '寅申', '申寅', '卯酉', '酉卯', '辰戌', '戌辰', '巳亥', '亥巳']);
const LIU_HAI_SET = new Set(['子未', '未子', '丑午', '午丑', '寅巳', '巳寅', '卯辰', '辰卯', '申亥', '亥申', '酉戌', '戌酉']);
const SAN_HE_GROUPS = ['申子辰', '寅午戌', '巳酉丑', '亥卯未'];
const XING_SET = new Set(['寅巳', '巳寅', '巳申', '申巳', '寅申', '申寅', '丑戌', '戌丑', '戌未', '未戌', '丑未', '未丑', '子卯', '卯子']);
const ZHI_PO_PAIRS = [
  ['子', '酉'],
  ['午', '卯'],
  ['巳', '申'],
  ['寅', '亥'],
  ['辰', '丑'],
  ['戌', '未'],
];
const ZHI_AN_HE_PAIRS = [
  ['寅', '丑'],
  ['午', '亥'],
  ['卯', '申'],
];
const SELF_XING_BRANCHES = new Set(['辰', '午', '酉', '亥']);

const HONG_LUAN = {
  子: '卯', 丑: '寅', 寅: '丑', 卯: '子', 辰: '亥', 巳: '戌',
  午: '酉', 未: '申', 申: '未', 酉: '午', 戌: '巳', 亥: '辰',
};

const TIAN_XI = {
  子: '酉', 丑: '申', 寅: '未', 卯: '午', 辰: '巳', 巳: '辰',
  午: '卯', 未: '寅', 申: '丑', 酉: '子', 戌: '亥', 亥: '戌',
};

const PEACH_BLOSSOM_BY_ZHI = {
  申: '酉', 子: '酉', 辰: '酉',
  寅: '卯', 午: '卯', 戌: '卯',
  巳: '午', 酉: '午', 丑: '午',
  亥: '子', 卯: '子', 未: '子',
};

const TEN_GOD_BY_REL = [
  ['比肩', '劫財'],
  ['食神', '傷官'],
  ['偏財', '正財'],
  ['七殺', '正官'],
  ['偏印', '正印'],
];

const TEN_GOD_ENGLISH = {
  比肩: 'Companion (Bi Jian)',
  劫財: 'Rob Wealth (Jie Cai)',
  食神: 'Eating God (Shi Shen)',
  傷官: 'Hurting Officer (Shang Guan)',
  偏財: 'Indirect Wealth (Pian Cai)',
  正財: 'Direct Wealth (Zheng Cai)',
  七殺: 'Seven Killings (Qi Sha)',
  正官: 'Direct Officer (Zheng Guan)',
  偏印: 'Indirect Resource (Pian Yin)',
  正印: 'Direct Resource (Zheng Yin)',
};

const ANNUAL_TARGET_YEAR = 2027;
const ANNUAL_TARGET_GAN = '丁';
const ANNUAL_TARGET_ZHI = '未';

const ANNUAL_2027_CALENDAR_TZ_NOTE = {
  'zh-hant': '節氣交節依東八區（UTC+8）基準',
  'zh-hans': '节气交节依东八区（UTC+8）基准',
  ja: '節入り日時は日本標準時（JST / UTC+9）基準',
  en: 'Solar-term boundaries anchored to CST (UTC+8)',
};

const MONTHS_2027_DINGWEI = [
  {
    monthIndex: 1,
    gan: '壬',
    zhi: '寅',
    solarTermStartName: '立春',
    startUtcIso: '2027-02-04T01:46:00Z',
    yearMonthTags: ['ding_ren_he'],
    dateRange: { 'zh-hant': '2/4 – 3/5', 'zh-hans': '2/4 – 3/5', ja: '2/4〜3/5', en: 'Feb 4 – Mar 5' },
  },
  {
    monthIndex: 2,
    gan: '癸',
    zhi: '卯',
    solarTermStartName: '惊蛰',
    startUtcIso: '2027-03-05T19:39:00Z',
    yearMonthTags: ['ding_gui_chong', 'mao_wei_banhe'],
    dateRange: { 'zh-hant': '3/6 – 4/4', 'zh-hans': '3/6 – 4/4', ja: '3/6〜4/4', en: 'Mar 6 – Apr 4' },
  },
  {
    monthIndex: 3,
    gan: '甲',
    zhi: '辰',
    solarTermStartName: '清明',
    startUtcIso: '2027-04-05T00:17:00Z',
    yearMonthTags: [],
    dateRange: { 'zh-hant': '4/5 – 5/5', 'zh-hans': '4/5 – 5/5', ja: '4/5〜5/5', en: 'Apr 5 – May 5' },
  },
  {
    monthIndex: 4,
    gan: '乙',
    zhi: '巳',
    solarTermStartName: '立夏',
    startUtcIso: '2027-05-05T17:25:00Z',
    yearMonthTags: ['si_wei_hot'],
    dateRange: { 'zh-hant': '5/6 – 6/5', 'zh-hans': '5/6 – 6/5', ja: '5/6〜6/5', en: 'May 6 – Jun 5' },
  },
  {
    monthIndex: 5,
    gan: '丙',
    zhi: '午',
    solarTermStartName: '芒种',
    startUtcIso: '2027-06-05T21:25:00Z',
    yearMonthTags: ['wu_wei_he'],
    dateRange: { 'zh-hant': '6/6 – 7/6', 'zh-hans': '6/6 – 7/6', ja: '6/6〜7/6', en: 'Jun 6 – Jul 6' },
  },
  {
    monthIndex: 6,
    gan: '丁',
    zhi: '未',
    solarTermStartName: '小暑',
    startUtcIso: '2027-07-07T07:37:00Z',
    yearMonthTags: ['sui_yue_fuyin'],
    dateRange: { 'zh-hant': '7/7 – 8/7', 'zh-hans': '7/7 – 8/7', ja: '7/7〜8/7', en: 'Jul 7 – Aug 7' },
  },
  {
    monthIndex: 7,
    gan: '戊',
    zhi: '申',
    solarTermStartName: '立秋',
    startUtcIso: '2027-08-07T17:26:00Z',
    yearMonthTags: [],
    dateRange: { 'zh-hant': '8/8 – 9/7', 'zh-hans': '8/8 – 9/7', ja: '8/8〜9/7', en: 'Aug 8 – Sep 7' },
  },
  {
    monthIndex: 8,
    gan: '己',
    zhi: '酉',
    solarTermStartName: '白露',
    startUtcIso: '2027-09-07T20:28:00Z',
    yearMonthTags: [],
    dateRange: { 'zh-hant': '9/8 – 10/7', 'zh-hans': '9/8 – 10/7', ja: '9/8〜10/7', en: 'Sep 8 – Oct 7' },
  },
  {
    monthIndex: 9,
    gan: '庚',
    zhi: '戌',
    solarTermStartName: '寒露',
    startUtcIso: '2027-10-08T12:17:00Z',
    yearMonthTags: ['xu_wei_xing'],
    dateRange: { 'zh-hant': '10/8 – 11/6', 'zh-hans': '10/8 – 11/6', ja: '10/8〜11/7', en: 'Oct 8 – Nov 6' },
  },
  {
    monthIndex: 10,
    gan: '辛',
    zhi: '亥',
    solarTermStartName: '立冬',
    startUtcIso: '2027-11-07T15:38:00Z',
    yearMonthTags: ['hai_wei_banhe'],
    dateRange: { 'zh-hant': '11/7 – 12/6', 'zh-hans': '11/7 – 12/6', ja: '11/8〜12/7', en: 'Nov 7 – Dec 6' },
  },
  {
    monthIndex: 11,
    gan: '壬',
    zhi: '子',
    solarTermStartName: '大雪',
    startUtcIso: '2027-12-07T08:37:00Z',
    yearMonthTags: ['ding_ren_he', 'zi_wei_hai'],
    dateRange: {
      'zh-hant': '12/7 – 2028/1/5',
      'zh-hans': '12/7 – 2028/1/5',
      ja: '12/7〜2028/1/5',
      en: 'Dec 7 – Jan 5, 2028',
    },
  },
  {
    monthIndex: 12,
    gan: '癸',
    zhi: '丑',
    solarTermStartName: '小寒',
    startUtcIso: '2028-01-05T19:54:00Z',
    yearMonthTags: ['sui_yue_tkdc'],
    dateRange: {
      'zh-hant': '2028/1/6 – 2/3',
      'zh-hans': '2028/1/6 – 2/3',
      ja: '2028/1/6〜2/3',
      en: 'Jan 6 – Feb 3, 2028',
    },
  },
];

const YEAR_MONTH_TAG_DESCRIPTIONS = {
  ding_ren_he: 'Year-Month Ding-Ren stem combination (丁壬合)',
  ding_gui_chong: 'Year-Month Ding-Gui stem tension (丁癸沖)',
  mao_wei_banhe: 'Year-Month Mao-Wei half-harmony (卯未半合)',
  si_wei_hot: 'Year-Month Si-Wei warm Fire buildup (巳未助燥)',
  wu_wei_he: 'Year-Month Wu-Wei Six Harmony (午未六合)',
  sui_yue_fuyin: 'Year-Month Ding-Wei Fu Yin echo (歲月伏吟丁未)',
  xu_wei_xing: 'Year-Month Xu-Wei mutual friction (戌未相刑)',
  hai_wei_banhe: 'Year-Month Hai-Wei half-harmony (亥未半合)',
  zi_wei_hai: 'Year-Month Zi-Wei Six Harm (子未相害)',
  sui_yue_tkdc: 'Year-Month Gui-Chou vs Ding-Wei double clash (歲月天剋地沖)',
};

function pairMatches(pairs, a, b) {
  return pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

function tenGodOfGan(dayGan, targetGan) {
  const d = GAN.indexOf(dayGan);
  const t = GAN.indexOf(targetGan);
  const dEl = ELEMENT_ORDER.indexOf(GAN_META[dayGan].element);
  const tEl = ELEMENT_ORDER.indexOf(GAN_META[targetGan].element);
  const rel = (tEl - dEl + 5) % 5;
  const samePolarity = d % 2 === t % 2;
  return TEN_GOD_BY_REL[rel][samePolarity ? 0 : 1];
}

function formatTenGodLabel(tenGod) {
  return `${TEN_GOD_ENGLISH[tenGod]} · ${tenGod}`;
}

function validatePersonInput(person, label) {
  if (!person || typeof person !== 'object' || Array.isArray(person)) {
    throw new Error(`${label} must be an object containing birthDateTime.`);
  }
  if (typeof person.birthDateTime !== 'string' || !person.birthDateTime.trim()) {
    throw new Error(`${label}.birthDateTime is required.`);
  }
  if (person.gender !== undefined && person.gender !== 'male' && person.gender !== 'female') {
    throw new Error(`${label}.gender must be "male" or "female".`);
  }
  if (person.longitude !== undefined && (typeof person.longitude !== 'number' || !Number.isFinite(person.longitude) || person.longitude < -180 || person.longitude > 180)) {
    throw new Error(`${label}.longitude must be a finite number between -180 and 180.`);
  }
  if (person.useTrueSolarTime !== undefined && typeof person.useTrueSolarTime !== 'boolean') {
    throw new Error(`${label}.useTrueSolarTime must be a boolean.`);
  }
  return {
    birthDateTime: person.birthDateTime.trim(),
    gender: person.gender,
    city: typeof person.city === 'string' && person.city.trim() ? person.city.trim() : undefined,
    timeZone: typeof person.timeZone === 'string' && person.timeZone.trim() ? person.timeZone.trim() : undefined,
    longitude: person.longitude,
    useTrueSolarTime: person.useTrueSolarTime ?? true,
  };
}

function resolveLocale(locale) {
  if (locale === undefined) return 'en';
  if (typeof locale !== 'string' || !SUPPORTED_LOCALES.has(locale)) {
    throw new Error(`Invalid locale "${locale}". Expected one of: en, zh-hant, zh-hans, ja.`);
  }
  return locale;
}

function classifyBranchPair(a, b) {
  const pair = `${a}${b}`;
  const allRelations = [];
  const hasHiddenCombination = pairMatches(ZHI_AN_HE_PAIRS, a, b);

  if (a === b) {
    allRelations.push('fuyin');
    if (SELF_XING_BRANCHES.has(a)) {
      allRelations.push('self_xing_note');
    }
    return { relation: 'fuyin', allRelations, hasHiddenCombination: false, tone: 'mirror' };
  }

  const isLiuHe = LIU_HE_SET.has(pair);
  const isSanHeHalf = SAN_HE_GROUPS.some((group) => group.includes(a) && group.includes(b));
  const isLiuChong = LIU_CHONG_SET.has(pair);
  const isXing = XING_SET.has(pair);
  const isHai = LIU_HAI_SET.has(pair);
  const isPo = pairMatches(ZHI_PO_PAIRS, a, b);

  if (isLiuHe) allRelations.push('liu_he');
  if (isSanHeHalf) allRelations.push('san_he_half');
  if (isLiuChong) allRelations.push('liu_chong');
  if (isXing) allRelations.push('xing');
  if (isHai) allRelations.push('hai');
  if (isPo) allRelations.push('po');
  if (hasHiddenCombination) allRelations.push('an_he');

  let relation = 'neutral';
  if (isLiuHe) relation = 'liu_he';
  else if (isLiuChong) relation = 'liu_chong';
  else if (isSanHeHalf) relation = 'san_he_half';
  else if (isXing) relation = 'xing';
  else if (isHai) relation = 'hai';
  else if (isPo) relation = 'po';

  let tone = 'neutral';
  if (isLiuHe && (isXing || isPo || isHai)) {
    tone = 'mixed';
  } else if (isLiuHe || isSanHeHalf) {
    tone = 'harmony';
  } else if (isLiuChong || isXing || isHai || isPo) {
    tone = 'friction';
  }

  return { relation, allRelations, hasHiddenCombination, tone };
}

function summarizeSpousePalaceInteraction(aBranch, bBranch, classified) {
  const aLabel = `${ZHI_META[aBranch].pinyin} (${ZHI_META[aBranch].element} ${ZHI_META[aBranch].animal})`;
  const bLabel = `${ZHI_META[bBranch].pinyin} (${ZHI_META[bBranch].element} ${ZHI_META[bBranch].animal})`;

  switch (classified.relation) {
    case 'liu_he':
      if (classified.tone === 'mixed') {
        return `Day Branches ${aLabel} and ${bLabel} form a Six Harmony paired with subtle ${classified.allRelations.includes('xing') ? 'friction and break' : 'wear'}—natural emotional pull and ease of making up, alongside occasional minor tug-of-war over daily details.`;
      }
      return `Day Branches ${aLabel} and ${bLabel} form a Six Harmony—a warm, grounding closeness in everyday living that helps both partners repair quickly after disagreements.`;
    case 'san_he_half':
      return `Day Branches ${aLabel} and ${bLabel} link in a Three-Harmony half-frame—shared momentum around common goals, routines, and social circles makes teamwork feel natural.`;
    case 'liu_chong':
      return `Day Branches ${aLabel} and ${bLabel} form a Six Clash—distinct personal rhythms, space needs, or stress reactions create lively contrast that works best with explicit agreements and breathing room.`;
    case 'xing':
      return `Day Branches ${aLabel} and ${bLabel} form a classical Mutual Friction (Xing) pair—small unspoken expectations around habits or pacing can accumulate unless surfaced calmly and early.`;
    case 'hai':
      return `Day Branches ${aLabel} and ${bLabel} form a Six Harm pair—minor sensitivities or mismatched timing can be misread as indifference, so checking assumptions directly prevents quiet resentment.`;
    case 'po':
      return `Day Branches ${aLabel} and ${bLabel} form a Six Break pair—subtle differences in daily habits or spending/scheduling styles can cause low-grade friction if left unaligned.`;
    case 'fuyin':
      return classified.allRelations.includes('self_xing_note')
        ? `Both charts share the same Day Branch ${aLabel} (Fu Yin mirroring with an extended self-friction note)—strong intuitive familiarity, though both may double down on the same blind spot under stress.`
        : `Both charts share the same Day Branch ${aLabel} (Fu Yin mirroring)—immediate familiarity in emotional habits and daily tempo, paired with a tendency to react in similar ways when tired.`;
    default:
      return classified.hasHiddenCombination
        ? `Day Branches ${aLabel} and ${bLabel} sit neutrally on the surface with a quiet Hidden Combination underneath—steadiness without drama, plus understated mutual rapport once trust settles.`
        : `Day Branches ${aLabel} and ${bLabel} have a neutral classical pairing—neither automatic pull nor sharp branch friction, leaving everyday harmony largely shaped by communication habits and shared routines.`;
  }
}

function summarizeDayMasterInteraction({
  aStem,
  bStem,
  relation,
  combinationElement,
  isStemClash,
  aSeesB,
  bSeesA,
}) {
  const aMeta = GAN_META[aStem];
  const bMeta = GAN_META[bStem];
  const aName = `${aMeta.pinyin} (${aMeta.polarity} ${aMeta.element})`;
  const bName = `${bMeta.pinyin} (${bMeta.polarity} ${bMeta.element})`;

  switch (relation) {
    case 'five_combination':
      return `${aName} and ${bName} form a Heavenly-Stem Five Combination (${combinationElement} affinity), creating noticeable magnetic pull and natural willingness to meet halfway—while keeping clear personal boundaries prevents over-adapting.`;
    case 'generating':
      return `${aName} naturally nourishes ${bName} (Person A sees Person B as ${TEN_GOD_ENGLISH[aSeesB]}; Person B sees Person A as ${TEN_GOD_ENGLISH[bSeesA]})—a supportive flow where Person A often encourages or energizes Person B, thriving when care stays reciprocal.`;
    case 'being_generated':
      return `${bName} naturally nourishes ${aName} (Person A sees Person B as ${TEN_GOD_ENGLISH[aSeesB]}; Person B sees Person A as ${TEN_GOD_ENGLISH[bSeesA]})—Person B brings steadiness or care to Person A, working best when appreciation is voiced actively.`;
    case 'controlling':
      return isStemClash
        ? `${aName} and ${bName} sit in direct elemental tension with a Stem Clash—clear-cut perspectives and high sparks, benefiting from discussing decisions calmly rather than turning differences into a debate to win.`
        : `${aName} shapes or structures ${bName} (Person A sees Person B as ${TEN_GOD_ENGLISH[aSeesB]}; Person B sees Person A as ${TEN_GOD_ENGLISH[bSeesA]})—a complementary polarity that brings accountability when paired with mutual respect for autonomy.`;
    case 'being_controlled':
      return isStemClash
        ? `${bName} and ${aName} sit in direct elemental tension with a Stem Clash—strong individuality and candid contrast, working best when both slow down before reacting to blunt phrasing.`
        : `${bName} shapes or structures ${aName} (Person A sees Person B as ${TEN_GOD_ENGLISH[aSeesB]}; Person B sees Person A as ${TEN_GOD_ENGLISH[bSeesA]})—Person B's perspective can steady or challenge Person A, thriving when feedback feels collaborative rather than directive.`;
    default:
      return `${aName} and ${bName} share the ${aMeta.element} element (${aStem === bStem ? 'identical Day Masters' : 'Yang-Yin counterpart pair'})—easy peer understanding and similar instincts, though dividing roles clearly helps avoid competing for the same lane.`;
  }
}

function summarizeElementComplementarity(countsA, countsB) {
  const zeroA = ELEMENT_ORDER.filter((el) => countsA[el] === 0);
  const zeroB = ELEMENT_ORDER.filter((el) => countsB[el] === 0);

  const personASuppliesForB =
    zeroB.length > 0
      ? zeroB.filter((el) => countsA[el] >= 1)
      : ELEMENT_ORDER.filter((el) => countsB[el] === 1 && countsA[el] >= 2);

  const personBSuppliesForA =
    zeroA.length > 0
      ? zeroA.filter((el) => countsB[el] >= 1)
      : ELEMENT_ORDER.filter((el) => countsA[el] === 1 && countsB[el] >= 2);

  const sharedDominantElements = ELEMENT_ORDER.filter((el) => countsA[el] >= 2 && countsB[el] >= 2);
  const sharedLowElements = ELEMENT_ORDER.filter((el) => countsA[el] === 0 && countsB[el] === 0);

  const parts = [];
  if (personASuppliesForB.length > 0 && personBSuppliesForA.length > 0) {
    parts.push(
      `Mutual surface-element balance: Person A's chart brings ${personASuppliesForB.join(', ')} where Person B is lighter, while Person B supplies ${personBSuppliesForA.join(', ')} for Person A.`,
    );
  } else if (personASuppliesForB.length > 0) {
    parts.push(
      `One-way surface support: Person A's chart brings ${personASuppliesForB.join(', ')} to steady areas where Person B's surface chart is lighter.`,
    );
  } else if (personBSuppliesForA.length > 0) {
    parts.push(
      `One-way surface support: Person B's chart brings ${personBSuppliesForA.join(', ')} to steady areas where Person A's surface chart is lighter.`,
    );
  } else {
    parts.push(
      'Both charts show broadly similar surface element distributions rather than stark elemental opposites.',
    );
  }

  if (sharedDominantElements.length > 0) {
    parts.push(`Both share noticeable ${sharedDominantElements.join(', ')} presence.`);
  }
  if (sharedLowElements.length > 0) {
    parts.push(`Both charts are light on surface ${sharedLowElements.join(', ')}.`);
  }
  parts.push(
    'Note: Surface Five-Element counts provide an introductory snapshot; full YongShen (favorable element) calibration depends on birth-month climate and hidden stems.',
  );

  return {
    personASurfaceCount: countsA,
    personBSurfaceCount: countsB,
    personASuppliesForB,
    personBSuppliesForA,
    sharedDominantElements,
    sharedLowElements,
    summary: parts.join(' '),
  };
}

function buildUnknownHourNote(aKnown, bKnown) {
  if (bKnown === undefined) {
    return aKnown
      ? null
      : 'Birth hour was omitted for Person A. Analysis uses the 3 confirmed pillars (Year, Month, Day) without fabricating an hour pillar.';
  }
  if (aKnown && bKnown) return null;
  if (!aKnown && !bKnown) {
    return 'Birth hours were omitted for both Person A and Person B. Synastry uses the 3 confirmed pillars (Year, Month, Day) for each person and never fabricates an hour pillar.';
  }
  const missing = !aKnown ? 'Person A' : 'Person B';
  return `Birth hour was omitted for ${missing}. Analysis uses the 3 confirmed pillars (Year, Month, Day) for ${missing} without fabricating an hour pillar.`;
}

function buildPersonSummaryRecord(personInput, chart) {
  return {
    input: {
      ...chart.input,
      gender: personInput.gender ?? null,
    },
    birthHourKnown: chart.pillars.hour !== null,
    fullChart: chart.fullChart,
    pillars: chart.pillars,
    dayMaster: chart.dayMaster,
    fiveElementsSurfaceCount: chart.fiveElementsSurfaceCount,
  };
}

export function analyzeBaziCompatibilitySummary(rawArgs) {
  if (!rawArgs || typeof rawArgs !== 'object' || Array.isArray(rawArgs)) {
    throw new Error('Arguments must be an object with personA and personB.');
  }
  const inputA = validatePersonInput(rawArgs.personA, 'personA');
  const inputB = validatePersonInput(rawArgs.personB, 'personB');
  const locale = resolveLocale(rawArgs.locale);

  const chartA = calculateBaziChart({
    birthDateTime: inputA.birthDateTime,
    city: inputA.city,
    timeZone: inputA.timeZone,
    longitude: inputA.longitude,
    useTrueSolarTime: inputA.useTrueSolarTime,
  });
  const chartB = calculateBaziChart({
    birthDateTime: inputB.birthDateTime,
    city: inputB.city,
    timeZone: inputB.timeZone,
    longitude: inputB.longitude,
    useTrueSolarTime: inputB.useTrueSolarTime,
  });

  const aDayGan = chartA.pillars.day.gan;
  const bDayGan = chartB.pillars.day.gan;
  const aDayZhi = chartA.pillars.day.zhi;
  const bDayZhi = chartB.pillars.day.zhi;

  const aElIdx = ELEMENT_ORDER.indexOf(GAN_META[aDayGan].element);
  const bElIdx = ELEMENT_ORDER.indexOf(GAN_META[bDayGan].element);
  const rel = (bElIdx - aElIdx + 5) % 5;

  const wuHeHit = GAN_WU_HE.find(
    ([x, y]) => (x === aDayGan && y === bDayGan) || (x === bDayGan && y === aDayGan),
  );
  const isFiveCombination = Boolean(wuHeHit);
  const combinationElement = wuHeHit ? wuHeHit[2] : null;
  const isStemClash = pairMatches(GAN_CHONG, aDayGan, bDayGan);

  let stemRelation;
  if (isFiveCombination) {
    stemRelation = 'five_combination';
  } else if (rel === 0) {
    stemRelation = 'same_element';
  } else if (rel === 1) {
    stemRelation = 'generating';
  } else if (rel === 4) {
    stemRelation = 'being_generated';
  } else if (rel === 2) {
    stemRelation = 'controlling';
  } else {
    stemRelation = 'being_controlled';
  }

  const aSeesB = tenGodOfGan(aDayGan, bDayGan);
  const bSeesA = tenGodOfGan(bDayGan, aDayGan);
  const dayMasterInteraction = {
    personAStem: aDayGan,
    personBStem: bDayGan,
    relation: stemRelation,
    isFiveCombination,
    combinationElement,
    isStemClash,
    aSeesBAsTenGod: formatTenGodLabel(aSeesB),
    bSeesAAsTenGod: formatTenGodLabel(bSeesA),
    summary: summarizeDayMasterInteraction({
      aStem: aDayGan,
      bStem: bDayGan,
      relation: stemRelation,
      combinationElement,
      isStemClash,
      aSeesB,
      bSeesA,
    }),
  };

  const dayBranchClass = classifyBranchPair(aDayZhi, bDayZhi);
  const spousePalaceInteraction = {
    personADayBranch: aDayZhi,
    personBDayBranch: bDayZhi,
    relation: dayBranchClass.relation,
    allRelations: dayBranchClass.allRelations,
    tone: dayBranchClass.tone,
    summary: summarizeSpousePalaceInteraction(aDayZhi, bDayZhi, dayBranchClass),
  };

  const pillarKeys = ['day', 'month', 'year'];
  const branchesA = {
    year: chartA.pillars.year.zhi,
    month: chartA.pillars.month.zhi,
    day: aDayZhi,
  };
  const branchesB = {
    year: chartB.pillars.year.zhi,
    month: chartB.pillars.month.zhi,
    day: bDayZhi,
  };

  const branchInteractions = [];
  const PILLAR_SCOPE_LABEL = {
    year: 'family/background',
    month: 'social/work rhythm',
    day: 'close partnership palace',
  };

  for (const pA of pillarKeys) {
    for (const pB of pillarKeys) {
      const cls = classifyBranchPair(branchesA[pA], branchesB[pB]);
      if (cls.relation === 'neutral' || cls.tone === 'neutral') continue;
      const scope =
        pA === pB
          ? `Shared ${PILLAR_SCOPE_LABEL[pA]} layer`
          : `Person A's ${PILLAR_SCOPE_LABEL[pA]} with Person B's ${PILLAR_SCOPE_LABEL[pB]}`;
      const relationDesc = {
        liu_he: cls.tone === 'mixed' ? 'Six Harmony with subtle friction/wear' : 'Six Harmony (warm pull)',
        san_he_half: 'Three-Harmony half-frame (aligned teamwork)',
        liu_chong: 'Six Clash (contrasting pace and space needs)',
        xing: 'Mutual Friction / Xing (small recurring habits to align)',
        hai: 'Six Harm (minor sensitivities easy to misread)',
        po: 'Six Break (subtle habit/schedule wear)',
        fuyin: 'Fu Yin mirroring (familiar instincts)',
      };
      branchInteractions.push({
        personAPillar: pA,
        personABranch: branchesA[pA],
        personBPillar: pB,
        personBBranch: branchesB[pB],
        relation: cls.relation,
        allRelations: cls.allRelations,
        tone: cls.tone,
        note: `${scope}: ${ZHI_META[branchesA[pA]].pinyin}-${ZHI_META[branchesB[pB]].pinyin} ${relationDesc[cls.relation]}.`,
      });
    }
  }

  const fiveElementsComplementarity = summarizeElementComplementarity(
    chartA.fiveElementsSurfaceCount,
    chartB.fiveElementsSurfaceCount,
  );

  const strengths = [];
  const frictionPoints = [];
  const communicationFocus = [];

  if (stemRelation === 'five_combination') {
    strengths.push(
      `Natural Day-Master attraction (${GAN_META[aDayGan].pinyin}-${GAN_META[bDayGan].pinyin} Five Combination) encourages warmth and willingness to bridge differences.`,
    );
    communicationFocus.push(
      'Name personal boundaries clearly so willingness to accommodate does not turn into silent fatigue.',
    );
  } else if (stemRelation === 'generating' || stemRelation === 'being_generated') {
    strengths.push(
      'One partner’s Day Master naturally feeds the other’s element, creating an intuitive care-and-encouragement dynamic.',
    );
    communicationFocus.push(
      'Keep appreciation two-way so the naturally supportive partner feels seen rather than taken for granted.',
    );
  } else if (stemRelation === 'same_element') {
    strengths.push(
      `Shared ${GAN_META[aDayGan].element} Day-Master energy makes core instincts, humor, and peer rapport easy to understand.`,
    );
    frictionPoints.push(
      'Similar strengths can overlap into unspoken competition over who leads decisions when both have firm views.',
    );
    communicationFocus.push(
      'Divide ownership of practical tasks explicitly instead of assuming both want the exact same role.',
    );
  } else {
    strengths.push(
      'Distinct Day-Master elements bring complementary viewpoints that help balance blind spots on practical decisions.',
    );
    frictionPoints.push(
      isStemClash
        ? 'Direct Stem Clash tension can make candid feedback land more sharply than intended during tired moments.'
        : 'Controlling element flow can feel mildly directive if advice is offered before listening.',
    );
    communicationFocus.push(
      'Check whether the other person wants practical troubleshooting or simply a calm sounding board before giving advice.',
    );
  }

  if (dayBranchClass.relation === 'liu_he' || dayBranchClass.relation === 'san_he_half') {
    strengths.push(
      dayBranchClass.relation === 'liu_he'
        ? 'Day-Branch Six Harmony gives everyday life a built-in repair cushion after minor misunderstandings.'
        : 'Day-Branch Three-Harmony link supports teamwork on shared plans, routines, and social life.',
    );
    if (dayBranchClass.tone === 'mixed') {
      frictionPoints.push(
        'Closeness sits alongside subtle branch wear, so small recurring chores or timing habits still need clear agreements.',
      );
    }
  } else if (dayBranchClass.relation === 'fuyin') {
    strengths.push(
      'Matching Day Branches create quick emotional familiarity and aligned comfort rhythms at home.',
    );
    frictionPoints.push(
      'Shared habits can amplify the same stress response at the same time (for example, both withdrawing or both pushing).',
    );
    communicationFocus.push(
      'Agree on a simple pause signal when both feel stretched thin so stress does not echo back and forth.',
    );
  } else if (
    dayBranchClass.relation === 'liu_chong' ||
    dayBranchClass.relation === 'xing' ||
    dayBranchClass.relation === 'hai' ||
    dayBranchClass.relation === 'po'
  ) {
    frictionPoints.push(
      dayBranchClass.relation === 'liu_chong'
        ? 'Day-Branch Six Clash highlights different pacing and personal-space needs during high-stress weeks.'
        : 'Subtle Day-Branch friction (Xing/Harm/Break) means unspoken assumptions about daily habits can quietly build up.',
    );
    communicationFocus.push(
      'Clarify schedules, recharge time, and household expectations out loud rather than treating differences in pace as lack of care.',
    );
  } else {
    strengths.push(
      'A calm, low-drama Spouse Palace pairing gives the relationship steady room to grow through deliberate habits.',
    );
  }

  if (
    fiveElementsComplementarity.personASuppliesForB.length > 0 ||
    fiveElementsComplementarity.personBSuppliesForA.length > 0
  ) {
    strengths.push(
      'Complementary surface Five-Element presence helps each chart bring steadying energy where the other is lighter.',
    );
  }

  const crossHarmonies = branchInteractions.filter(
    (item) => !(item.personAPillar === 'day' && item.personBPillar === 'day') && item.tone === 'harmony',
  );
  const crossFrictions = branchInteractions.filter(
    (item) => !(item.personAPillar === 'day' && item.personBPillar === 'day') && item.tone === 'friction',
  );
  if (crossHarmonies.length > 0 && strengths.length < 3) {
    strengths.push(
      `Cross-pillar harmony across broader life layers (${crossHarmonies[0].personAPillar}/${crossHarmonies[0].personBPillar}) helps align family or social pacing.`,
    );
  }
  if (crossFrictions.length > 0 && frictionPoints.length < 2) {
    frictionPoints.push(
      `External pacing differences (${crossFrictions[0].personAPillar}/${crossFrictions[0].personBPillar} branch contrast) may surface around work schedules or extended-family expectations.`,
    );
  }

  if (frictionPoints.length === 0) {
    frictionPoints.push(
      'Smooth chart chemistry can still slip into unspoken assumptions during busy seasons unless both check in regularly.',
    );
  }
  if (communicationFocus.length === 0) {
    communicationFocus.push(
      'Schedule unhurried check-ins around major plans so daily harmony translates into shared long-term direction.',
    );
  }

  const personA = buildPersonSummaryRecord(inputA, chartA);
  const personB = buildPersonSummaryRecord(inputB, chartB);

  return {
    locale,
    personA,
    personB,
    unknownHourNote: buildUnknownHourNote(personA.birthHourKnown, personB.birthHourKnown),
    dayMasterInteraction,
    spousePalaceInteraction,
    branchInteractions,
    fiveElementsComplementarity,
    keyDynamics: {
      strengths,
      frictionPoints,
      communicationFocus,
    },
    nextSteps: {
      fullCompatibilityManual: `https://fatepartner.com/${locale}/bazi-marriage`,
      freeBaZiChart: `https://fatepartner.com/${locale}/tools/bazi-chart`,
      annual2027Couple: `https://fatepartner.com/${locale}/annual-2027`,
    },
    attribution: MCP_ATTRIBUTION,
  };
}

function evaluatePerson2027AnnualSignals(personInput, chart) {
  const yearZhi = chart.pillars.year.zhi;
  const dayGan = chart.pillars.day.gan;
  const dayZhi = chart.pillars.day.zhi;

  const annualTenGod = tenGodOfGan(dayGan, ANNUAL_TARGET_GAN);
  const annualStemCombination = WU_HE_SET.has(`${dayGan}${ANNUAL_TARGET_GAN}`);
  const spouseClass = classifyBranchPair(dayZhi, ANNUAL_TARGET_ZHI);
  const isHeavenAndEarthHarmony = annualStemCombination && spouseClass.relation === 'liu_he';
  const isHeavenClashEarthClash =
    pairMatches(GAN_CHONG, dayGan, ANNUAL_TARGET_GAN) && spouseClass.relation === 'liu_chong';

  let spouseStarActive = 'gender_unspecified';
  if (personInput.gender === 'male') {
    spouseStarActive =
      annualTenGod === '正財' ? 'direct' : annualTenGod === '偏財' ? 'indirect' : 'none';
  } else if (personInput.gender === 'female') {
    spouseStarActive =
      annualTenGod === '正官' ? 'direct' : annualTenGod === '七殺' ? 'indirect' : 'none';
  }

  const hongLuanActive = HONG_LUAN[yearZhi] === ANNUAL_TARGET_ZHI;
  const tianXiActive = TIAN_XI[yearZhi] === ANNUAL_TARGET_ZHI;
  const peachByYear = PEACH_BLOSSOM_BY_ZHI[yearZhi];
  const peachByDay = PEACH_BLOSSOM_BY_ZHI[dayZhi];
  const peachBlossomActiveIn2027 = peachByYear === ANNUAL_TARGET_ZHI || peachByDay === ANNUAL_TARGET_ZHI;

  const summaryBits = [];
  if (isHeavenAndEarthHarmony) {
    summaryBits.push(
      '2027 Ding-Wei forms a rare Heaven & Earth Harmony with the Day Pillar, supporting warm momentum and meaningful relationship milestones.',
    );
  } else if (isHeavenClashEarthClash) {
    summaryBits.push(
      '2027 Ding-Wei meets the Day Pillar in a direct double contrast (Gui-Chou vs Ding-Wei), favoring unhurried decisions and steady communication over rushed commitments.',
    );
  } else if (spouseClass.relation === 'liu_he' || spouseClass.relation === 'san_he_half') {
    summaryBits.push(
      `2027 Wei connects warmly with the ${ZHI_META[dayZhi].pinyin} Spouse Palace (${spouseClass.relation === 'liu_he' ? 'Six Harmony' : 'Three-Harmony half-frame'}), supporting closer connection and shared plans.`,
    );
  } else if (
    spouseClass.relation === 'liu_chong' ||
    spouseClass.relation === 'xing' ||
    spouseClass.relation === 'hai'
  ) {
    summaryBits.push(
      `2027 Wei activates the ${ZHI_META[dayZhi].pinyin} Spouse Palace with dynamic contrast (${spouseClass.relation}), making clear expectations and unhurried dialogue especially valuable.`,
    );
  } else if (spouseClass.relation === 'fuyin') {
    summaryBits.push(
      '2027 Wei mirrors the natal Wei Spouse Palace (Fu Yin), inviting honest reflection on relationship habits and practical pacing.',
    );
  } else {
    summaryBits.push(
      '2027 Ding-Wei flows steadily against the natal Spouse Palace, allowing relationship progress to build organically through key monthly windows.',
    );
  }

  if (spouseStarActive === 'direct') {
    summaryBits.push('Ding Fire acts as the Direct Spouse Star, strengthening clarity around commitment.');
  } else if (spouseStarActive === 'indirect') {
    summaryBits.push('Ding Fire acts as the Indirect Spouse Star, increasing social movement and fresh sparks.');
  }
  if (hongLuanActive) {
    summaryBits.push('Traditional HongLuan star is active for this birth year, adding warm celebratory momentum.');
  } else if (tianXiActive) {
    summaryBits.push('Traditional TianXi joy star is active for this birth year, lifting social ease.');
  }

  return {
    birthHourKnown: chart.pillars.hour !== null,
    gender: personInput.gender ?? null,
    fullChart: chart.fullChart,
    dayMaster: {
      stem: dayGan,
      pinyin: GAN_META[dayGan].pinyin,
      element: GAN_META[dayGan].element,
      polarity: GAN_META[dayGan].polarity,
    },
    spousePalaceBranch: {
      zhi: dayZhi,
      pinyin: ZHI_META[dayZhi].pinyin,
      animal: ZHI_META[dayZhi].animal,
      element: ZHI_META[dayZhi].element,
    },
    dayMasterVsDingTenGod: formatTenGodLabel(annualTenGod),
    annualStemCombination,
    spouseStarActive,
    isHeavenAndEarthHarmony,
    isHeavenClashEarthClash,
    spousePalaceVsWei: {
      relation: spouseClass.relation,
      allRelations: spouseClass.allRelations,
      tone: spouseClass.tone,
    },
    stars: {
      hongLuanActive,
      tianXiActive,
      peachBlossomActiveIn2027,
      peachBlossomBranches: [...new Set([peachByYear, peachByDay])],
      hongLuanBranch: HONG_LUAN[yearZhi],
      tianXiBranch: TIAN_XI[yearZhi],
    },
    summary: summaryBits.join(' '),
  };
}

function scorePersonMonth2027({ monthGan, monthZhi, yearZhi, dayGan, dayZhi, gender, prefix }) {
  const branchPair = `${monthZhi}${dayZhi}`;
  const stemPair = `${monthGan}${dayGan}`;
  const isLiuHe = LIU_HE_SET.has(branchPair);
  const isSanHe = monthZhi !== dayZhi && SAN_HE_GROUPS.some((g) => g.includes(monthZhi) && g.includes(dayZhi));
  const isWuHe = WU_HE_SET.has(stemPair);
  const isChong = LIU_CHONG_SET.has(branchPair);
  const isXing = XING_SET.has(branchPair);
  const isHai = LIU_HAI_SET.has(branchPair);

  const peachSet = new Set([PEACH_BLOSSOM_BY_ZHI[yearZhi], PEACH_BLOSSOM_BY_ZHI[dayZhi]]);
  const isPeach = peachSet.has(monthZhi);
  const isHongluan = HONG_LUAN[yearZhi] === monthZhi;
  const isTianxi = TIAN_XI[yearZhi] === monthZhi;

  const monthTenGod = tenGodOfGan(dayGan, monthGan);
  const isDirectSpouseStar =
    (gender === 'male' && monthTenGod === '正財') || (gender === 'female' && monthTenGod === '正官');
  const isIndirectSpouseStar =
    (gender === 'male' && monthTenGod === '偏財') || (gender === 'female' && monthTenGod === '七殺');

  let weight = 0;
  const signals = [];
  const label = (text) => (prefix ? `${prefix}: ${text}` : text);

  if (isLiuHe && isWuHe) {
    weight += 3;
    signals.push(label('Heaven & Earth Harmony with Day Pillar'));
  } else {
    if (isLiuHe) {
      weight += 2;
      signals.push(label('Spouse Palace Six Harmony'));
    }
    if (isWuHe) {
      weight += 1;
      signals.push(label('Day Stem Five Combination'));
    }
    if (isSanHe) {
      weight += 1;
      signals.push(label('Spouse Palace Three-Harmony link'));
    }
  }

  if (isPeach) {
    weight += 2;
    signals.push(label('Peach Blossom (XianChi) month'));
  }
  if (isHongluan) {
    weight += 1;
    signals.push(label('HongLuan star month'));
  } else if (isTianxi) {
    weight += 1;
    signals.push(label('TianXi joy star month'));
  }

  if (isDirectSpouseStar) {
    weight += 2;
    signals.push(label('Direct Spouse Star active'));
  } else if (isIndirectSpouseStar) {
    weight += 1;
    signals.push(label('Indirect Spouse Star active'));
  }

  if (isChong) {
    weight -= 3;
    signals.push(label('Spouse Palace Six Clash'));
  }
  if (isXing) {
    weight -= 2;
    signals.push(label('Spouse Palace Mutual Friction (Xing)'));
  }
  if (isHai) {
    weight -= 1;
    signals.push(label('Spouse Palace Six Harm'));
  }

  return { weight, hasClash: isChong, signals };
}

function classifySinglePace(weight, hasClash, hasYearMonthClash) {
  if (hasYearMonthClash && weight <= 0) return 'mindful_communication';
  if (weight >= 2 && !hasClash) return 'supportive_window';
  if (weight >= 3) return 'supportive_window';
  if (weight <= -2 || (hasClash && weight <= 0)) return 'mindful_communication';
  return 'steady';
}

function buildMonthGuidance(pace, mode, yearMonthTags) {
  if (pace === 'supportive_window') {
    return mode === 'couple'
      ? 'Smoother relationship momentum—good for quality dates, shared plans, and constructive milestone talks.'
      : 'Supportive social and romantic flow—say yes to warm introductions, meaningful dates, and open conversations.';
  }
  if (pace === 'mindful_communication') {
    if (yearMonthTags.includes('sui_yue_tkdc')) {
      return mode === 'couple'
        ? 'Year-end Tai Sui contrast invites slower pacing—avoid rushed ultimatums and confirm practical plans calmly.'
        : 'Year-end Tai Sui contrast favors calm reflection—keep big relationship decisions unhurried and expectations clear.';
    }
    return mode === 'couple'
      ? 'Higher sensitivity around pacing or daily habits—slow down during disagreements and clarify needs before assuming.'
      : 'Dynamic contrast month—give yourself breathing room, observe consistency over haste, and keep conversations unhurried.';
  }
  if (yearMonthTags.includes('sui_yue_fuyin')) {
    return 'Steady mid-year reflection window (Ding-Wei echo)—revisit practical routines and nurture trust through small consistent follow-through.';
  }
  return mode === 'couple'
    ? 'Steady everyday rhythm—maintain warmth through simple check-ins and reliable follow-through on small commitments.'
    : 'Steady everyday pacing—focus on grounded routines, honest self-reflection, and low-pressure connection.';
}

export function check2027LoveTiming(rawArgs) {
  if (!rawArgs || typeof rawArgs !== 'object' || Array.isArray(rawArgs)) {
    throw new Error('Arguments must be an object with personA (and optional personB).');
  }
  const inputA = validatePersonInput(rawArgs.personA, 'personA');
  const inputB = rawArgs.personB !== undefined ? validatePersonInput(rawArgs.personB, 'personB') : undefined;
  const locale = resolveLocale(rawArgs.locale);
  const mode = inputB ? 'couple' : 'solo';

  const chartA = calculateBaziChart({
    birthDateTime: inputA.birthDateTime,
    city: inputA.city,
    timeZone: inputA.timeZone,
    longitude: inputA.longitude,
    useTrueSolarTime: inputA.useTrueSolarTime,
  });
  const chartB = inputB
    ? calculateBaziChart({
        birthDateTime: inputB.birthDateTime,
        city: inputB.city,
        timeZone: inputB.timeZone,
        longitude: inputB.longitude,
        useTrueSolarTime: inputB.useTrueSolarTime,
      })
    : null;

  const personAAnnualSignals = evaluatePerson2027AnnualSignals(inputA, chartA);
  const personBAnnualSignals =
    inputB && chartB ? evaluatePerson2027AnnualSignals(inputB, chartB) : null;

  const monthlyWindows = MONTHS_2027_DINGWEI.map((m) => {
    const hasYearMonthClash = m.yearMonthTags.includes('sui_yue_tkdc');
    const yearMonthSignals = m.yearMonthTags.map((tag) => YEAR_MONTH_TAG_DESCRIPTIONS[tag]);

    const resA = scorePersonMonth2027({
      monthGan: m.gan,
      monthZhi: m.zhi,
      yearZhi: chartA.pillars.year.zhi,
      dayGan: chartA.pillars.day.gan,
      dayZhi: chartA.pillars.day.zhi,
      gender: inputA.gender,
      prefix: mode === 'couple' ? 'Person A' : '',
    });

    let pace;
    let combinedSignals;

    if (mode === 'couple' && chartB && inputB) {
      const resB = scorePersonMonth2027({
        monthGan: m.gan,
        monthZhi: m.zhi,
        yearZhi: chartB.pillars.year.zhi,
        dayGan: chartB.pillars.day.gan,
        dayZhi: chartB.pillars.day.zhi,
        gender: inputB.gender,
        prefix: 'Person B',
      });

      const paceA = classifySinglePace(resA.weight, resA.hasClash, hasYearMonthClash);
      const paceB = classifySinglePace(resB.weight, resB.hasClash, hasYearMonthClash);

      if (
        (paceA === 'mindful_communication' && paceB !== 'supportive_window') ||
        (paceB === 'mindful_communication' && paceA !== 'supportive_window') ||
        (paceA === 'mindful_communication' && paceB === 'mindful_communication') ||
        resA.weight + resB.weight <= -2 ||
        (hasYearMonthClash && resA.weight + resB.weight <= 0)
      ) {
        pace = 'mindful_communication';
      } else if (
        (paceA === 'supportive_window' && paceB === 'supportive_window') ||
        ((paceA === 'supportive_window' || paceB === 'supportive_window') &&
          paceA !== 'mindful_communication' &&
          paceB !== 'mindful_communication' &&
          resA.weight + resB.weight >= 3)
      ) {
        pace = 'supportive_window';
      } else {
        pace = 'steady';
      }
      combinedSignals = [...resA.signals, ...resB.signals, ...yearMonthSignals];
    } else {
      pace = classifySinglePace(resA.weight, resA.hasClash, hasYearMonthClash);
      combinedSignals = [...resA.signals, ...yearMonthSignals];
    }

    if (combinedSignals.length === 0) {
      combinedSignals.push('Calm seasonal transition');
    }

    return {
      monthIndex: m.monthIndex,
      ganZhi: `${m.gan}${m.zhi}`,
      english: `${GAN_META[m.gan].element} ${ZHI_META[m.zhi].animal} (${GAN_META[m.gan].pinyin}-${ZHI_META[m.zhi].pinyin})`,
      solarTermStart: m.solarTermStartName,
      startUtcIso: m.startUtcIso,
      dateRange: m.dateRange[locale],
      yearMonthTags: [...m.yearMonthTags],
      pace,
      signals: combinedSignals,
      guidance: buildMonthGuidance(pace, mode, m.yearMonthTags),
    };
  });

  const highlightedWindows = {
    supportiveMonths: monthlyWindows
      .filter((w) => w.pace === 'supportive_window')
      .map((w) => ({
        monthIndex: w.monthIndex,
        ganZhi: w.ganZhi,
        english: w.english,
        dateRange: w.dateRange,
        signals: w.signals,
      })),
    mindfulCommunicationMonths: monthlyWindows
      .filter((w) => w.pace === 'mindful_communication')
      .map((w) => ({
        monthIndex: w.monthIndex,
        ganZhi: w.ganZhi,
        english: w.english,
        dateRange: w.dateRange,
        signals: w.signals,
      })),
  };

  return {
    targetYear: ANNUAL_TARGET_YEAR,
    annualPillar: {
      ganZhi: `${ANNUAL_TARGET_GAN}${ANNUAL_TARGET_ZHI}`,
      english: 'Yin Fire Goat (Ding-Wei)',
    },
    mode,
    locale,
    calendarTzNote: ANNUAL_2027_CALENDAR_TZ_NOTE[locale],
    unknownHourNote: buildUnknownHourNote(
      personAAnnualSignals.birthHourKnown,
      personBAnnualSignals ? personBAnnualSignals.birthHourKnown : undefined,
    ),
    personAAnnualSignals,
    ...(personBAnnualSignals ? { personBAnnualSignals } : {}),
    monthlyWindows,
    highlightedWindows,
    nextSteps: {
      annual2027FullReport:
        mode === 'couple'
          ? `https://fatepartner.com/${locale}/annual-2027`
          : `https://fatepartner.com/${locale}/annual-2027-solo`,
      dualCompatibility: `https://fatepartner.com/${locale}/bazi-marriage`,
      freeBaZiChart: `https://fatepartner.com/${locale}/tools/bazi-chart`,
    },
    attribution: MCP_ATTRIBUTION,
  };
}
