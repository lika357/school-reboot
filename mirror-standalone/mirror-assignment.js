// Versioned links contain a topic ID and a seed only. They are usable on another device.
export const assignmentTopics = Object.freeze({
  motion: {
    title: 'Сила, масса и разгон',
    matches: /ньютон|тележ|ускорен|разгон|масс|f\s*=\s*m\s*a/i,
    setup: 'Две тележки, груз и регулируемые моторы.',
    task: 'Сравнить разгон, меняя по одному условию, и объяснить результат в новой задаче.',
  },
  balance: {
    title: 'Почему силы уравновешиваются',
    matches: /равновес|уравновес|противополож|канат|равнодейств/i,
    setup: 'Две дорожки и моторы, которые тянут в противоположные стороны.',
    task: 'Предсказать, когда тележка останется на месте, и проверить правило на примере с канатом.',
  },
});

export function recognizeTopic(input) {
  const phrase = input.trim();
  if (!phrase) return null;
  for (const id of ['balance', 'motion']) {
    if (assignmentTopics[id].matches.test(phrase)) return id;
  }
  return /^сил[аы]?$/i.test(phrase) ? 'motion' : null;
}

export function readAssignment(url = location.href) {
  const value = new URL(url).searchParams.get('lesson') || '';
  const parts = /^m1\.(motion|balance)\.([0-9a-z]{1,6})$/.exec(value);
  return parts ? { token: value, topic: parts[1], seed: parseInt(parts[2], 36) } : null;
}

export function assignmentURL(topic, seed) {
  if (!Object.hasOwn(assignmentTopics, topic) || !Number.isInteger(seed) || seed < 0 || seed > 0xffffff) {
    throw new RangeError('Тема или номер задания вне допустимого диапазона');
  }
  const url = new URL('/', location.origin);
  url.searchParams.set('lesson', `m1.${topic}.${seed.toString(36)}`);
  return url;
}

export function assignmentLabURL(assignment, school) {
  const url = new URL('/', location.origin);
  url.searchParams.set('lesson', assignment.token);
  url.searchParams.set('lab', '1');
  url.searchParams.set('school', school);
  return url.href;
}
