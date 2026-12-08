// Data layer for Dashboard and Analytics. Uses only the existing API:
//   GET /surveys?type=survey|question -> list with _count.responses
//   GET /surveys/:id/responses        -> response timestamps (for trends)
// Results are cached briefly (per type) so moving between pages does not hit the rate limit.
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api';

const MAX_SURVEYS = 20; // most recent surveys that have responses
const BATCH = 5;
const TTL = 30000;
const DAY = 86400000;

const cache = {}; // type -> { at, data }
const inflight = {}; // type -> promise

const isFresh = (t) => !!cache[t] && Date.now() - cache[t].at < TTL;

export function invalidateOverview() {
  Object.keys(cache).forEach((k) => delete cache[k]);
  Object.keys(inflight).forEach((k) => delete inflight[k]);
}

async function fetchOverview(type) {
  const surveys = await api.get(`/surveys?type=${type}`);
  const withResponses = surveys.filter((s) => s._count.responses > 0);
  const targets = withResponses.slice(0, MAX_SURVEYS);
  const times = {}; // surveyId -> [ms, ms, ...]
  for (let i = 0; i < targets.length; i += BATCH) {
    const chunk = targets.slice(i, i + BATCH);
    const results = await Promise.all(
      chunk.map((s) => api.get(`/surveys/${s.id}/responses`).then((r) => [s.id, r.responses]))
    );
    results.forEach(([id, list]) => {
      times[id] = list.map((x) => new Date(x.submittedAt).getTime());
    });
  }
  return { surveys, times, capped: withResponses.length > MAX_SURVEYS };
}

export function useOverview(type = 'survey') {
  const cur = useRef(type);
  cur.current = type;

  const [state, setState] = useState(() => ({
    loading: !isFresh(type),
    error: '',
    data: cache[type]?.data ?? null,
  }));

  const load = useCallback(
    async (force = false) => {
      if (!force && isFresh(type)) {
        setState({ loading: false, error: '', data: cache[type].data });
        return;
      }
      // type change: drop the other type's data so it never flashes
      setState((s) => ({ loading: true, error: '', data: force ? s.data : null }));
      try {
        inflight[type] = inflight[type] || fetchOverview(type);
        const data = await inflight[type];
        cache[type] = { at: Date.now(), data };
        if (cur.current === type) setState({ loading: false, error: '', data });
      } catch (e) {
        if (cur.current === type) setState((s) => ({ ...s, loading: false, error: e.message }));
      } finally {
        inflight[type] = null;
      }
    },
    [type]
  );

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: () => load(true) };
}

// ---------------------------------------------------------------- helpers
export const startOfDay = (ms) => {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

const fmtDay = (ms) => new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
export const fmtDate = (value) =>
  new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

/** Flatten timestamps of the chosen survey (or all of them when surveyId is empty). */
export function collectTimes(data, surveyId = '') {
  if (!data) return [];
  if (surveyId) return data.times[surveyId] || [];
  return Object.values(data.times).flat();
}

/** One bucket per day for the last `days` days, ending today. */
export function dailySeries(times, days, now = Date.now()) {
  const today = startOfDay(now);
  const first = today - (days - 1) * DAY;
  const buckets = Array.from({ length: days }, (_, i) => {
    const ms = first + i * DAY;
    return { ms, label: fmtDay(ms), value: 0 };
  });
  times.forEach((t) => {
    const idx = Math.round((startOfDay(t) - first) / DAY);
    if (idx >= 0 && idx < days) buckets[idx].value += 1;
  });
  return buckets;
}

/** Responses inside the last `days` days, and inside the `days` before that. */
export function periodCounts(times, days, now = Date.now()) {
  const today = startOfDay(now);
  const mid = today - (days - 1) * DAY;
  const start = mid - days * DAY;
  const end = today + DAY;
  let current = 0;
  let previous = 0;
  times.forEach((t) => {
    if (t >= mid && t < end) current += 1;
    else if (t >= start && t < mid) previous += 1;
  });
  return { current, previous };
}

/** { pct, dir } where pct is null when there is nothing earlier to compare with. */
export function trend(current, previous) {
  if (previous === 0) return { pct: null, dir: current > 0 ? 'up' : 'flat' };
  const pct = Math.round(((current - previous) / previous) * 100);
  return { pct, dir: pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat' };
}

export function trendLabel(t, current) {
  if (t.pct === null) return t.dir === 'up' ? `+${current} new` : 'No change';
  return `${t.pct > 0 ? '+' : ''}${t.pct}%`;
}

/** Cumulative number of surveys created, one point per day. */
export function surveysGrowth(surveys, days, now = Date.now()) {
  const today = startOfDay(now);
  return Array.from({ length: days }, (_, i) => {
    const end = today - (days - 1 - i) * DAY + DAY;
    return surveys.filter((s) => new Date(s.createdAt).getTime() < end).length;
  });
}

export function weeklySeries(times, weeks, now = Date.now()) {
  const end = startOfDay(now) + DAY;
  return Array.from({ length: weeks }, (_, i) => {
    const to = end - (weeks - 1 - i) * 7 * DAY;
    const from = to - 7 * DAY;
    return times.filter((t) => t >= from && t < to).length;
  });
}

export function weekdaySeries(times) {
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const rows = names.map((name) => ({ name, value: 0 }));
  times.forEach((t) => {
    rows[new Date(t).getDay()].value += 1;
  });
  return rows;
}

export const sum = (list) => list.reduce((n, v) => n + v, 0);