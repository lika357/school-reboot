// All correctness and visuals come from the same model. The story is replaceable.
export const schools = {
  archive: ['Мистическая', 'Профессор Вольт', 'катушки для пропавшего прибора'],
  arcade: ['Школа будущего', 'Айтишник', 'батареи для роботов'],
  atelier: ['Розовая', 'Принцесса', 'коробки с костюмами для показа'],
  garden: ['Уютная', 'Мира', 'рюкзаки для экспедиции'],
};

const cases = [
  { mass: 2, force: 8, strong: 12, object: 'коляска', load: 'рюкзак' },
  { mass: 3, force: 12, strong: 18, object: 'игрушечная машинка', load: 'кубики' },
  { mass: 4, force: 16, strong: 24, object: 'садовая тележка', load: 'горшки с растениями' },
];

export function validRecipe(recipe) {
  const between = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
  return Boolean(recipe && between(recipe.scene, 0, 2) && between(recipe.mission, 0, 2) &&
    between(recipe.mass, 2, 6) && between(recipe.acceleration, 2, 4) && between(recipe.boost, 1, 2));
}

export function makeLesson(school, topic, variant, recipe) {
  const [theme, guide, cargo] = schools[school];
  const generated = validRecipe(recipe);
  const data = generated ? {
    ...cases[recipe.scene],
    mass: recipe.mass,
    force: recipe.mass * recipe.acceleration,
    strong: recipe.mass * (recipe.acceleration + recipe.boost),
  } : cases[variant % cases.length];
  const base = data.force / data.mass;
  const mass = {
    setup: 'Положить груз на правую тележку',
    before: 'Обе тележки получают одинаковый толчок. Справа появился груз.',
    question: 'Какая тележка быстрее наберёт скорость?',
    options: ['Левая, без груза', 'Правая, с грузом', 'Одинаково'],
    correct: 0, measure: [base, base / 2],
    hint: 'Вспомни: какой тележке труднее тронуться от такого же толчка — пустой или полной?',
    explain: 'Толчок одинаковый, а правая тележка тяжелее. Поэтому за каждую секунду она успевает набрать меньше скорости.',
    constant: ['Что мы оставили одинаковым?', ['Тягу моторов', 'Массу'], 0],
    formula: `Слева ${data.force} ÷ ${data.mass} = ${base} м/с². Справа ${data.force} ÷ ${data.mass * 2} = ${base / 2} м/с².`,
  };
  const force = {
    setup: 'Уравнять груз и усилить правый мотор',
    before: 'Теперь груза поровну. Правый мотор тянет сильнее.',
    question: 'Какая тележка теперь быстрее наберёт скорость?',
    options: ['Левая', 'Правая', 'Одинаково'],
    correct: 1, measure: [base, data.strong / data.mass],
    hint: 'Масса теперь одинаковая. Сравни только тягу моторов.',
    explain: 'При одинаковой массе более сильный мотор быстрее прибавляет скорость своей тележке.',
    constant: ['Что мы оставили одинаковым?', ['Тягу моторов', 'Массу'], 1],
    formula: `Масса обеих — ${data.mass} кг. Слева ${base} м/с², справа ${data.strong} ÷ ${data.mass} = ${data.strong / data.mass} м/с².`,
  };
  const balance = {
    setup: 'Подсоединить второй мотор навстречу первому',
    before: 'Левая тележка стоит. Два одинаковых мотора тянут её в разные стороны. Справа один такой мотор тянет вправо.',
    question: 'Какая тележка начнёт двигаться?',
    options: ['Обе', 'Правая', 'Ни одна'],
    correct: 1, measure: [0, base],
    hint: 'Представь две команды, которые тянут канат одинаково сильно в разные стороны.',
    explain: 'На левую тележку действуют две равные тяги в разные стороны. Они уравновешиваются. Правую тянет один мотор, и она начинает двигаться.',
    constant: ['Почему левая осталась на месте?', ['Тяги уравновешиваются', 'Её совсем не тянули'], 0],
    formula: `Равнодействующая слева ${data.force} − ${data.force} = 0 Н. Справа ${data.force} Н, поэтому a = ${base} м/с².`,
  };
  const transfer = topic === 'balance' ? {
    question: 'На площадке две команды тянут канат одинаково сильно. Канат пока неподвижен. Что будет, если правая команда усилит тягу?',
    options: ['Канат двинется вправо', 'Канат останется на месте', 'Канат двинется влево'],
    correct: 0, why: 'Тяги всё ещё направлены в разные стороны, но теперь перевешивает правая.',
  } : {
    question: `Новая ситуация. У нас две одинаковые вещи. Для примера — ${data.object}. В одну положили дополнительный груз: ${data.load}. Обе толкнули одинаково. Какая прибавляет скорость быстрее?`,
    options: ['Та, что тяжелее', 'Та, что легче', 'Обе одинаково'],
    correct: 1, why: 'При одинаковой тяге меньшая масса означает большее ускорение.',
  };
  const missions = [
    `У нас застрял груз — ${cargo}. Прежде чем продолжить доставку, проверь обе дорожки.`,
    `Перед показом нужно перевезти ${cargo}. Подготовь стенд, чтобы объяснить зрителям, почему тележки едут по-разному.`,
    `На испытании двух моторов в тележках везут ${cargo}. Проверь, что меняет разгон и как это показать команде.`,
  ];
  return {
    title: topic === 'balance' ? 'Куда потянет?' : 'Тайна двух тележек',
    guide, theme,
    hook: generated ? missions[recipe.mission] : `Нам нужно перевезти ${cargo}. Но две тележки разгоняются по-разному. Давай выясним, от чего это зависит.`,
    trials: topic === 'balance' ? [balance, force] : [mass, force],
    transfer,
  };
}
