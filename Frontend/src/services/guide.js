const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '');

export const GUIDE_ENDPOINT = API_BASE + '/ai/chat';

const FALLBACKS = {
  en: 'You are safe here. I can explain your options: medical care, legal help, counseling and shelter. If this is serious or urgent, please go to a clinic or use the Emergency page.',
  am: 'እዚህ ደህንነትዎ የተጠበቀ ነው። ምርጫዎችዎን ላብራራልዎ እችላለሁ፤ የጤና እንክብካቤ፣ የሕግ ድጋፍ፣ ምክር አገልግሎት እና መጠለያ። ጉዳዩ ከባድ ወይም አስቸኳይ ከሆነ እባክዎ ወደ ጤና ተቋም ይሂዱ ወይም የአደጋ ጊዜ ገጹን ይጠቀሙ።',
};

const LIMITS = {
  en: 'I am an AI guide, not a doctor or lawyer. For serious help, please speak to a person.',
  am: 'እኔ የAI መመሪያ ነኝ፣ ሐኪም ወይም ጠበቃ አይደለሁም። ለከባድ እርዳታ እባክዎ ከሰው ጋር ይነጋገሩ።',
};

export function localFallback(language) {
  const lang = language === 'am' ? 'am' : 'en';
  return {
    reply: FALLBACKS[lang],
    language: lang,
    limits_notice: LIMITS[lang],
    source: 'development-fallback',
  };
}

export class GuideHttpError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'GuideHttpError';
    this.status = status;
  }
}

/**
 * Connection point for the existing FastAPI /ai/chat endpoint.
 * The frontend never holds an API key. If the backend is not running,
 * callers can show localFallback() with a clear development label.
 */
export async function requestGuide({ message, language, history, signal }) {
  const response = await fetch(GUIDE_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      language,
      history: history || [],
    }),
    signal,
  });

  if (!response.ok) {
    throw new GuideHttpError('The guide service returned an error.', response.status);
  }

  const data = await response.json();
  if (!data || typeof data.reply !== 'string') {
    throw new GuideHttpError('The guide service returned an unexpected response.', 502);
  }
  return data;
}
