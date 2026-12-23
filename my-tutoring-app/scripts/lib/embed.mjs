// Embeddings for the lesson-planner benches. The app itself makes none.
export const embeddingModel = 'text-embedding-3-large';

export async function embed(texts, dimensions) {
  const res = await fetch(`${process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'}/embeddings`, { method: 'POST', signal: AbortSignal.timeout(60000),
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: embeddingModel, input: texts, dimensions }) });
  if (!res.ok) throw new Error(`OpenAI embeddings ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const vectors = (await res.json()).data.sort((a, b) => a.index - b.index).map(d => d.embedding);
  if (vectors.length !== texts.length) throw new Error('Embedding count mismatch');
  return vectors;
}
