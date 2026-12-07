// Same rules as the backend (questions.util.ts) so respondent UI matches server validation.
function met(c, answers) {
  const a = answers[c.questionId];
  const has = (x) => (Array.isArray(a) ? a.map(String).includes(String(x)) : String(a) === String(x));
  if (c.equals !== undefined) return has(c.equals);
  if (c.notEquals !== undefined) {
    const filled = Array.isArray(a) ? a.length > 0 : a !== undefined && a !== '';
    return filled && !has(c.notEquals);
  }
  return true;
}

export function computeVisible(questions, answers) {
  const vis = {};
  for (const q of questions) {
    const c = q.condition;
    vis[q.id] = !c || (vis[c.questionId] === true && met(c, answers));
  }
  return vis;
}

export const publicLink = (slug, isQuestion = false) => 
  `${window.location.origin}/${isQuestion ? 'q' : 's'}/${slug}`;
