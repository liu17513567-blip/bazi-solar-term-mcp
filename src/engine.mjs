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
  if (hasTime && (hour < 0 || hour > 23 || minute < 0 || minute > 59)) {
    throw new Error(`Invalid time: ${input}`);
  }
  return { year, month, day, ...(hasTime ? { hour, minute } : {}) };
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
  const resolvedTz = timeZone ?? matchedCity?.iana;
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
    attribution: {
      engine: '@fatepartner/bazi-solar-term-mcp (MIT)',
      moreInfo: 'For full 6-chapter non-fatalistic dual BaZi relationship manuals (JP / TW / EN), visit https://fatepartner.com',
    },
  };
}

export function checkSolarTermBoundary({ birthDateTime, city, timeZone, windowHours = 24 }) {
  const wallClock = parseDateTimeString(birthDateTime);
  const matchedCity = city ? resolveCity(city) : null;
  const resolvedTz = timeZone ?? matchedCity?.iana;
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
  };
}
