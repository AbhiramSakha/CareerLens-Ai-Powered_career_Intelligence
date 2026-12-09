import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

type Task = 'parse_resume' | 'analyze_resume' | 'analyze_match' | 'generate_questions' | 'evaluate_answer' | 'generate_roadmap';

// v2: verify_jwt disabled so CORS preflight (OPTIONS without Authorization) returns 200.

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function err(message: string, status = 400) {
  return json({ error: message }, status);
}

const TASK_PROMPTS: Record<Task, string> = {
  parse_resume: `You are a resume parser. Extract structured data from the resume text. Return ONLY JSON (no markdown fences) matching:
{"name":"","email":"","phone":"","education":[{"degree":"","institution":"","year":""}],"skills":[],"experience":[""],"projects":[""],"certifications":[]}
Rules: extract only information present in the text. Never invent qualifications. Empty arrays when a section is absent.`,

  analyze_resume: `You are a senior technical career coach. Analyze the resume and return ONLY JSON (no markdown fences) matching:
{"overview":"","extracted_skills":[],"education_details":[{"degree":"","institution":"","year":""}],"experience_summary":"","project_analysis":"","strengths":[""],"improvements":[""],"missing_keywords":[],"suggestions":[""],"overall_evaluation":"","section_scores":{"contact":0,"summary":0,"skills":0,"experience":0,"education":0,"projects":0},"overall_score":0}
Rules: section_scores and overall_score are 0-100 integers. Extracted skills/education must come only from the resume text. Strengths, improvements, missing_keywords and suggestions are your AI recommendations and must be actionable. Never invent experience or qualifications the resume does not show.`,

  analyze_match: `You compare a resume against a job description. Return ONLY JSON (no markdown fences) matching:
{"matched_skills":[],"missing_skills":[],"partial_skills":[],"relevant_sections":{"skills":"","experience":"","projects":"","education":""},"recommendations":[""]}
Rules: matched/missing/partial describe technical and soft skills by comparing the two texts. Recommendations must be specific actions to improve alignment.`,

  generate_questions: `You generate interview practice questions. Return ONLY JSON (no markdown fences) matching:
{"questions":[{"question":"","type":"technical|behavioral|hr|project","hint":""}]}
Generate 6 questions: mostly about the category, plus one HR/behavioral and one project/scenario question. Hints describe what a strong answer covers. Difficulty must match the requested level.`,

  evaluate_answer: `You evaluate an interview answer against its question. Return ONLY JSON (no markdown fences) matching:
{"technical_correctness":0,"clarity":0,"relevance":0,"problem_solving":0,"communication":0,"overall":0,"strengths":[""],"improvements":[""],"summary":""}
Rules: all scores are 0-100 integers. overall is your weighted judgment of the answer, not a prediction of employability. Feedback must reference specific parts of the answer.`,

  generate_roadmap: `You create a learning roadmap item for one missing skill. Return ONLY JSON (no markdown fences) matching:
{"objectives":[""],"resources":[{"title":"","url":"","type":"documentation|course|video|book|practice"}],"effort_estimate":""}
Rules: 3-5 concrete objectives, 2-4 well-known real learning resources (official docs, freeCodeCamp, Coursera, etc.), effort estimate like "4-6 weeks at 5 hrs/week".`,
};

const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
] as const;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function providerError(message: string, status: number, retryable = false): Error & { status: number; retryable: boolean } {
  return Object.assign(new Error(message), { status, retryable });
}

async function callGemini(task: Task, userContent: string, apiKey: string): Promise<unknown> {
  const prompt = `${TASK_PROMPTS[task]}\n\n---\n${userContent}`;
  let lastError: (Error & { status?: number; retryable?: boolean }) | null = null;

  for (const model of GEMINI_MODELS) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey.trim())}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              maxOutputTokens: 4096,
            },
          }),
        }
      );

      const body = await res.text();
      if (res.ok) {
        let data: any;
        try {
          data = JSON.parse(body);
        } catch {
          throw providerError('The AI service returned an unreadable response. Please try again.', 502);
        }

        const text = data?.candidates?.[0]?.content?.parts
          ?.map((part: { text?: string }) => part.text ?? '')
          .join('')
          .trim();
        if (!text) {
          const reason = data?.candidates?.[0]?.finishReason;
          throw providerError(
            reason === 'SAFETY'
              ? 'The AI service blocked this input for safety reasons. Please remove sensitive or unrelated content and try again.'
              : 'The AI service returned an empty response. Please try again.',
            502
          );
        }

        const cleaned = text.replace(/^```(?:json)?\s*/m, '').replace(/```\s*$/m, '').trim();
        try {
          return JSON.parse(cleaned);
        } catch {
          const match = cleaned.match(/\{[\s\S]*\}/);
          if (!match) throw providerError('The AI response could not be read. Please try again.', 502);
          try {
            return JSON.parse(match[0]);
          } catch {
            throw providerError('The AI response was not valid JSON. Please try again.', 502);
          }
        }
      }

      const detail = body.slice(0, 500);
      console.error(`Gemini ${model} failed (${res.status})`, detail);
      const lowerDetail = detail.toLowerCase();

      if (res.status === 401 || res.status === 403 || lowerDetail.includes('api key')) {
        throw providerError('The AI service rejected its server configuration. Please try again later.', 503);
      }

      if (res.status === 429 || res.status >= 500) {
        lastError = providerError(
          res.status === 429
            ? 'The AI service is busy. Please wait a moment and try again.'
            : 'The AI service is temporarily unavailable. Your input is saved — please try again shortly.',
          res.status === 429 ? 429 : 503,
          true
        );
        if (attempt === 0) await wait(500);
        continue;
      }

      // A model-not-found response moves to the next current fallback model.
      if (res.status === 400 || res.status === 404) {
        lastError = providerError('No compatible AI model is available right now. Please try again later.', 503);
        break;
      }

      throw providerError('The AI service rejected this request. Please try again.', 502);
    }
  }

  throw lastError ?? providerError('The AI service is unavailable right now. Please try again shortly.', 503);
}

function strArray(v: unknown, max = 30): string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, max);
}

function score0to100(v: unknown): number {
  const n = typeof v === 'number' ? Math.round(v) : parseInt(String(v), 10);
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, n));
}

function validate(task: Task, data: any): Record<string, unknown> {
  switch (task) {
    case 'parse_resume':
      return {
        name: typeof data.name === 'string' ? data.name.slice(0, 120) : '',
        email: typeof data.email === 'string' ? data.email.slice(0, 160) : '',
        phone: typeof data.phone === 'string' ? data.phone.slice(0, 40) : '',
        education: Array.isArray(data.education) ? data.education.slice(0, 10) : [],
        skills: strArray(data.skills, 60),
        experience: strArray(data.experience, 20),
        projects: strArray(data.projects, 20),
        certifications: strArray(data.certifications, 20),
      };
    case 'analyze_resume': {
      const sectionScores: Record<string, number> = {};
      if (data.section_scores && typeof data.section_scores === 'object') {
        for (const [k, v] of Object.entries(data.section_scores)) sectionScores[k] = score0to100(v);
      }
      return {
        overview: String(data.overview ?? '').slice(0, 3000),
        extracted_skills: strArray(data.extracted_skills, 60),
        education_details: Array.isArray(data.education_details) ? data.education_details.slice(0, 10) : [],
        experience_summary: String(data.experience_summary ?? '').slice(0, 3000),
        project_analysis: String(data.project_analysis ?? '').slice(0, 3000),
        strengths: strArray(data.strengths, 10),
        improvements: strArray(data.improvements, 10),
        missing_keywords: strArray(data.missing_keywords, 20),
        suggestions: strArray(data.suggestions, 10),
        overall_evaluation: String(data.overall_evaluation ?? '').slice(0, 3000),
        section_scores: sectionScores,
        overall_score: score0to100(data.overall_score),
      };
    }
    case 'analyze_match':
      return {
        matched_skills: strArray(data.matched_skills, 40),
        missing_skills: strArray(data.missing_skills, 40),
        partial_skills: strArray(data.partial_skills, 40),
        relevant_sections: data.relevant_sections && typeof data.relevant_sections === 'object' ? data.relevant_sections : {},
        recommendations: strArray(data.recommendations, 10),
      };
    case 'generate_questions': {
      const questions = Array.isArray(data.questions) ? data.questions : [];
      return {
        questions: questions
          .filter((q: any) => q && typeof q.question === 'string' && q.question.trim())
          .slice(0, 10)
          .map((q: any) => ({
            question: String(q.question).slice(0, 600),
            type: ['technical', 'behavioral', 'hr', 'project'].includes(q.type) ? q.type : 'technical',
            hint: typeof q.hint === 'string' ? q.hint.slice(0, 600) : '',
          })),
      };
    }
    case 'evaluate_answer':
      return {
        technical_correctness: score0to100(data.technical_correctness),
        clarity: score0to100(data.clarity),
        relevance: score0to100(data.relevance),
        problem_solving: score0to100(data.problem_solving),
        communication: score0to100(data.communication),
        overall: score0to100(data.overall),
        strengths: strArray(data.strengths, 6),
        improvements: strArray(data.improvements, 6),
        summary: String(data.summary ?? '').slice(0, 2000),
      };
    case 'generate_roadmap':
      return {
        objectives: strArray(data.objectives, 6),
        resources: Array.isArray(data.resources)
          ? data.resources
              .filter((r: any) => r && typeof r.title === 'string' && r.title.trim())
              .slice(0, 5)
              .map((r: any) => ({
                title: String(r.title).slice(0, 200),
                url: typeof r.url === 'string' && /^https?:\/\//.test(r.url) ? r.url : '',
                type: typeof r.type === 'string' ? r.type : 'documentation',
              }))
          : [],
        effort_estimate: String(data.effort_estimate ?? '').slice(0, 120),
      };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return err('Missing authorization', 401);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return err('Invalid or expired session', 401);

    const { task, payload } = await req.json();
    if (!task || !TASK_PROMPTS[task]) return err('Unknown task');
    if (typeof payload !== 'string' || payload.length === 0) return err('Missing payload');
    if (payload.length > 60000) return err('Input is too long');

    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) return err('AI service is not configured. Please try again later.', 503);

    const result = await callGemini(task as Task, payload, apiKey);
    const validated = validate(task as Task, result);
    return json(validated);
  } catch (e) {
    const status = (e as any)?.status === 429 ? 429 : 500;
    return json({ error: e instanceof Error ? e.message : 'Unexpected error' }, status);
  }
});
