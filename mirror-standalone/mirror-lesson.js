// The scene and dialogue consume these results. Neither decides what is correct.
export const base = Object.freeze({ mass: 4, force: 12 });
export const changes = Object.freeze({
  mass: { mass: 8, force: 12 },
  force: { mass: 4, force: 16 },
});

export const predictions = Object.freeze({
  same: 'Разгон будет таким же',
  faster: 'Разгонится быстрее',
  slower: 'Разгонится медленнее',
  unsure: 'Пока не уверен',
});

export function calculate({ mass, force }, time = 2) {
  if (!Number.isFinite(mass) || mass <= 0 || !Number.isFinite(force) || !Number.isFinite(time) || time < 0) {
    throw new RangeError('Недопустимые параметры опыта');
  }
  const acceleration = force / mass;
  return { acceleration, distance: acceleration * time ** 2 / 2 };
}

export function runExperiment(change, prediction, plan=null) {
  if (!Object.hasOwn(changes, change) || !Object.hasOwn(predictions, prediction)) {
    throw new RangeError('Выбери условие и прогноз');
  }
  const initial=plan?{mass:plan.mass,force:plan.force}:base;
  const setup = plan?(change==='mass'?{mass:plan.mass+plan.weight,force:plan.force}:{mass:plan.mass,force:plan.stronger}):{ ...changes[change] };
  const first = calculate(initial);
  const second = calculate(setup);
  const observed = second.acceleration < first.acceleration ? 'slower' : 'faster';
  return {
    change, prediction, setup, first, second, observed,
    matches: prediction === 'unsure' ? null : prediction === observed,
    separatesClaims: change === 'mass',
  };
}

const variants = [
  { mass: 5, right: 15, left: 5 },
  { mass: 4, right: 4, left: 16 },
  { mass: 6, right: 14, left: 2 },
  { mass: 8, right: 2, left: 18 },
];

export function challenge(index = 0) {
  return { ...variants[index % variants.length] };
}

function number(text) {
  const raw = String(text).trim().replace('−', '-').replace(',', '.');
  return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(raw) ? Number(raw) : NaN;
}

export function assess(task, answer) {
  const force = task.right - task.left;
  const acceleration = force / task.mass;
  const expectedDirection = force < 0 ? 'left' : 'right';
  const result = {
    force: Math.abs(number(answer.force) - Math.abs(force)) < 0.0001,
    acceleration: Math.abs(number(answer.acceleration) - Math.abs(acceleration)) < 0.0001,
    direction: answer.direction === expectedDirection,
  };
  return { ...result, passed: Object.values(result).every(Boolean) };
}
