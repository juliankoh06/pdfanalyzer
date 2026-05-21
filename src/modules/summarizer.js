/**
 * Generates a PDF summary via OpenRouter (localhost dev — key inlined).
 */

const OPENROUTER_API_KEY =
  '';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

/** Model used for summarization. */
const MODEL = 'google/gemini-2.0-flash-001';

/** Max characters of extracted text sent to the model. */
const MAX_INPUT_CHARS = 24_000;

/**
 * @param {string} text
 * @param {string} fileName
 * @returns {Promise<string>}
 */
export async function summarizePdfText(text, fileName) {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('No readable text found in this PDF to summarize.');
  }

  const excerpt =
    trimmed.length > MAX_INPUT_CHARS
      ? `${trimmed.slice(0, MAX_INPUT_CHARS)}\n\n[Text truncated for summarization…]`
      : trimmed;

  const response = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'http://localhost:5173',
      'X-Title': 'PDF Analyzer',
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        {
          role: 'system',
          content:
            'You summarize PDF documents clearly and concisely. Use plain language. Highlight main topics, key findings, and structure. Keep the summary to 2–4 short paragraphs unless the document is very short.',
        },
        {
          role: 'user',
          content: `Summarize this PDF ("${fileName}") based on its extracted text:\n\n${excerpt}`,
        },
      ],
      max_tokens: 600,
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new Error(
      `Summary request failed (${response.status}). ${errBody.slice(0, 120) || 'Check your API key and network.'}`,
    );
  }

  const data = await response.json();
  const summary = data?.choices?.[0]?.message?.content?.trim();

  if (!summary) {
    throw new Error('The model returned an empty summary.');
  }

  return summary;
}
