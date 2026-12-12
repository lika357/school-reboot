self.onmessage = async ({ data: { prompt, schema } }) => {
  try {
    const { CreateMLCEngine } = await import('https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/+esm');
    const engine = await CreateMLCEngine('SmolLM2-360M-Instruct-q4f16_1-MLC', {
      initProgressCallback: ({ progress }) => self.postMessage({ type: 'progress', progress }),
    }, { context_window_size: 1024 });
    const result = await engine.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 110,
      response_format: { type: 'json_object', schema: JSON.stringify(schema) },
    });
    self.postMessage({ type: 'result', text: result.choices[0].message.content });
  } catch {
    self.postMessage({ type: 'error' });
  }
};
