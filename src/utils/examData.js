import { useCallback, useEffect, useState } from 'react';
import { api, getToken } from '../api';
import { deadlineState } from './deadline';

const MAX_EXAMS = 15; // published exams loaded in detail (keeps API calls low)
const BATCH = 5;
const TTL = 20000;
let cache = null; // { at, token, data }
let inflight = null;

const round2 = (n) => Math.round(n * 100) / 100;

// same rules as backend totals()
export function score(marks, questions, late = {}) {
  const skip = new Set(questions.filter((q) => q.notQuestion).map((q) => q.id));
  const t = { right: 0, partial: 0, wrong: 0, got: 0, deducted: 0, final: 0, total: 0 };
  Object.entries(marks || {}).forEach(([id, m]) => {
    if (skip.has(id)) return;
    t.total += m.max;
    t.got += m.got ?? 0;
    if (m.max > 0 && m.got !== null) {
      if (m.got >= m.max) t.right++;
      else if (m.got > 0) t.partial++;
      else t.wrong++;
    }
  });
  const mins = late.lateSeconds ? Math.ceil(late.lateSeconds / 60) : late.lateMinutes ?? 0;
  t.deducted = round2(Math.min(t.got, (t.got * (late.lateDeductPct ?? 0) * mins) / 100));
  t.final = round2(t.got - t.deducted);
  return t;
}

// Not checked yet (no backend change):
// - any mark is null (tracked exam, text answer waiting for teacher), or
// - manual marking and no question has marks set yet (submit saves {got:0,max:0})
export function isPending(r, marking) {
  const m = Object.values(r.marks || {});
  if (m.some((x) => x.got === null)) return true;
  return marking === 'manual' && !m.some((x) => x.max > 0);
}

export function examStatus(e, now = Date.now()) {
  if (!e.isPublished) return 'unpublished';
  const d = e.detail;
  if (d?.startAt && now < new Date(d.startAt).getTime()) return 'upcoming';
  if (deadlineState(d?.deadline, d?.graceMinutes, now).state === 'closed') return 'closed';
  return 'running';
}

export function examStats(e) {
  const d = e.detail;
  const qs = d?.questions || [];
  const marking = d?.marking || 'manual';
  const rows = e.responses.map((r) => ({
    r,
    s: score(r.marks, qs, r),
    pending: isPending(r, marking),
  }));
  const done = rows.filter((x) => !x.pending);
  const finals = done.map((x) => x.s.final);
  return {
    marking, qs, rows, done,
    pending: rows.length - done.length,
    total: Math.max(0, ...rows.map((x) => x.s.total)),
    avg: finals.length ? round2(finals.reduce((a, b) => a + b, 0) / finals.length) : null,
    high: finals.length ? Math.max(...finals) : null,
    low: finals.length ? Math.min(...finals) : null,
  };
}

async function fetchExams() {
  const list = await api.get('/surveys?type=question');
  const targets = list.filter((s) => s.isPublished || s._count.responses > 0);
  const load = targets.slice(0, MAX_EXAMS);
  const detail = {};
  const resp = {};
  for (let i = 0; i < load.length; i += BATCH) {
    await Promise.all(
      load.slice(i, i + BATCH).map(async (s) => {
        const [d, r] = await Promise.all([
          api.get(`/surveys/${s.id}`),
          s._count.responses > 0 ? api.get(`/surveys/${s.id}/responses`).then((x) => x.responses) : [],
        ]);
        detail[s.id] = d;
        resp[s.id] = r;
      })
    );
  }
  return {
    exams: list.map((s) => ({ ...s, detail: detail[s.id] || null, responses: resp[s.id] || [] })),
    capped: targets.length > MAX_EXAMS,
  };
}

const fresh = () => !!cache && cache.token === getToken() && Date.now() - cache.at < TTL;

export function useExams() {
  const [state, setState] = useState(() => ({
    loading: !fresh(),
    error: '',
    data: fresh() ? cache.data : null,
  }));

  const load = useCallback(async (force = false) => {
    if (!force && fresh()) {
      setState({ loading: false, error: '', data: cache.data });
      return;
    }
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      inflight = inflight || fetchExams();
      const data = await inflight;
      cache = { at: Date.now(), token: getToken(), data };
      setState({ loading: false, error: '', data });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e.message }));
    } finally {
      inflight = null;
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  return { ...state, reload: () => load(true) };
}