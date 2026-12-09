import { supabase } from '@/lib/supabase';

const FN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-service`;

export type AiTask =
  | 'parse_resume'
  | 'analyze_resume'
  | 'analyze_match'
  | 'generate_questions'
  | 'evaluate_answer'
  | 'generate_roadmap';

export async function callAi<T>(task: AiTask, payload: string): Promise<T> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error('You are signed out. Please sign in again.');

  const res = await fetch(FN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ task, payload }),
  });

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // fall through to status check
  }

  if (!res.ok) {
    const message =
      body && typeof body === 'object' && 'error' in body
        ? String((body as { error: unknown }).error)
        : `AI request failed (${res.status})`;
    throw new Error(message);
  }

  if (!body || typeof body !== 'object') {
    throw new Error('The AI service returned an unexpected response. Please try again.');
  }

  return body as T;
}
