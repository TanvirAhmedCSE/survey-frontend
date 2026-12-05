// Same rules as the backend (questions.util.ts) so respondent UI matches server validation.
function met(c, answers) {
  const a = answers[c.questionId];
  if (c.equals !== undefined) return String(a) === String(c.equals);
  if (c.notEquals !== undefined) return a !== undefined && a !== '' && String(a) !== String(c.notEquals);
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

export const publicLink = (slug) => `${window.location.origin}/s/${slug}`;
