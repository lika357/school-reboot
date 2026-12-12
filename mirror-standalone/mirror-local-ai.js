import { validRecipe } from './mirror-lab-model.js';

const language = { type: 'text', languages: ['en'] };
const options = { expectedInputs: [language], expectedOutputs: [language] };
export const recipeSchema = {
  type: 'object',
  properties: {
    scene: { type: 'integer', minimum: 0, maximum: 2 },
    mission: { type: 'integer', minimum: 0, maximum: 2 },
    mass: { type: 'integer', minimum: 2, maximum: 6 },
    acceleration: { type: 'integer', minimum: 2, maximum: 4 },
    boost: { type: 'integer', minimum: 1, maximum: 2 },
  },
  required: ['scene', 'mission', 'mass', 'acceleration', 'boost'],
  additionalProperties: false,
};

export async function availableAI() {
  try { if (await globalThis.LanguageModel?.availability(options) === 'available') return 'browser'; } catch {}
  try {
    const adapter = await navigator.gpu?.requestAdapter();
    if (adapter?.features.has('shader-f16')) return 'download';
  } catch {}
  return null;
}

export async function generateRecipe(mode, context, onProgress, signal) {
  const prompt = `Design parameters for one primary-school physics game.
School: ${context.school}. Topic: ${context.topic}. Level: ${context.numbers ? 'with numbers' : 'beginner'}.
Variation number: ${context.seed}. Choose scene 0 (strollers), 1 (toy cars), or 2 (garden carts).
Choose mission 0 (rescue supplies), 1 (prepare a demonstration), or 2 (investigate two motors).
Choose a cart mass from 2 to 6, initial acceleration 2 to 4, and boost 1 or 2.
Respond only with JSON keys scene, mission, mass, acceleration, boost. Do not output an explanation.`;
  let raw;
  if (mode === 'browser') {
    const session = await LanguageModel.create({ ...options, signal });
    try { raw = await session.prompt(prompt, { responseConstraint: recipeSchema, signal }); }
    finally { session.destroy(); }
  } else {
    raw = await runInWorker(prompt, onProgress, signal);
  }
  const recipe = JSON.parse(raw);
  if (!validRecipe(recipe)) throw new Error('Invalid experiment parameters');
  return recipe;
}

function runInWorker(prompt, onProgress, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(signal.reason); return; }
    const worker = new Worker(new URL('./mirror-model-worker.js', import.meta.url), { type: 'module' });
    const abort = () => finish(reject, signal.reason);
    function finish(callback, value) {
      worker.terminate();
      signal.removeEventListener('abort', abort);
      callback(value);
    }
    signal.addEventListener('abort', abort, { once: true });
    worker.onmessage = ({ data }) => {
      if (data.type === 'progress') onProgress(data.progress);
      if (data.type === 'result') finish(resolve, data.text);
      if (data.type === 'error') finish(reject, new Error('Local model unavailable'));
    };
    worker.onerror = () => finish(reject, new Error('Local model could not start'));
    worker.postMessage({ prompt, schema: recipeSchema });
  });
}
