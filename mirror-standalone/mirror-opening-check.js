// The follow-up measures transfer to a different object with the same physical relationship.
const contexts = [
  ['Две одинаковые игрушечные машинки толкнули одинаково. На одну положили кубики.', 'Машинка без кубиков', 'Машинка с кубиками'],
  ['Две одинаковые санки потянули одинаково. На одни положили рюкзак.', 'Санки без рюкзака', 'Санки с рюкзаком'],
  ['Две одинаковые коляски толкнули одинаково. В одну положили сумку с книгами.', 'Коляска без сумки', 'Коляска с сумкой'],
];

export function comprehensionQuestion(seed) {
  const [setup, light, heavy] = contexts[seed % contexts.length];
  const choices = [
    ['mass', light + ' — при той же тяге её легче разогнать'],
    ['heavy', heavy + ' — дополнительный груз помогает разогнаться'],
    ['force', 'Обе одинаково — их толкнули или потянули одинаково'],
  ];
  const offset = Math.floor(seed / contexts.length) % choices.length;
  return {
    question: setup + ' Что быстрее наберёт скорость и почему?',
    options: Object.fromEntries([...choices.slice(offset), ...choices.slice(0, offset), ['unknown', 'Пока не понимаю']]),
  };
}

export function filmMisconception(initial, reason) {
  if (initial !== 'slower') return initial;
  if (reason === 'force') return 'same';
  return reason === 'heavy' ? 'faster' : 'unsure';
}
