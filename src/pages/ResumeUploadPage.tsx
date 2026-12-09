import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, Loader2, Sparkles, AlertTriangle, Eye } from 'lucide-react';
import { validatePdfFile, extractPdfText } from '@/utils/pdf';
import { callAi } from '@/services/ai';
import { supabase } from '@/lib/supabase';
import type { ParsedResume } from '@/types';

const MAX_TEXT = 60000;

export default function ResumeUpload() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [phase, setPhase] = useState<'idle' | 'extracting' | 'parsing' | 'analyzing' | 'saving'>('idle');
  const [aiWarning, setAiWarning] = useState('');

  const phaseLabel: Record<string, string> = {
    extracting: 'Reading your PDF...',
    parsing: 'Extracting skills, education and experience...',
    analyzing: 'Running AI evaluation...',
    saving: 'Saving analysis...',
  };

  const handleFile = useCallback((f: File) => {
    setError('');
    setAiWarning('');
    const v = validatePdfFile(f);
    if (v) {
      setError(v);
      return;
    }
    setFile(f);
  }, []);

  const process = async () => {
    if (!file) return;
    let text = '';
    try {
      setPhase('extracting');
      const buffer = await file.arrayBuffer();
      text = await extractPdfText(buffer);
      text = text.slice(0, MAX_TEXT);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read the PDF');
      setPhase('idle');
      return;
    }

    let resumeId: string | null = null;
    let parsed: ParsedResume = {};
    try {
      setPhase('parsing');
      parsed = await callAi<ParsedResume>('parse_resume', text);

      // Always persist the resume with raw text, even if AI parsing fails.
      const { data: saved, error: saveErr } = await supabase
        .from('resumes')
        .insert({ file_name: file.name, raw_text: text, parsed })
        .select('id')
        .single();
      if (saveErr) throw new Error(saveErr.message);
      resumeId = saved.id;

      // Continue editing the parsed info below in the review step
      setParsedData(parsed);
      setResumeId(resumeId);
      setPhase('idle');
      setStep('review');
    } catch (e) {
      setAiWarning(
        e instanceof Error
          ? `${e.message} Your resume text was saved and you can retry the analysis from history.`
          : 'AI parsing failed. Your resume text was saved.'
      );
      setPhase('idle');
      if (!resumeId) {
        const { data: saved } = await supabase
          .from('resumes')
          .insert({ file_name: file.name, raw_text: text, parsed: {} })
          .select('id')
          .single();
        if (saved) {
          setResumeId(saved.id);
          setParsedData({});
          setStep('review');
        }
      } else {
        setResumeId(resumeId);
        setParsedData({});
        setStep('review');
      }
    }
  };

  const [step, setStep] = useState<'select' | 'review'>('select');
  const [parsedData, setParsedData] = useState<ParsedResume>({});
  const [resumeId, setResumeId] = useState<string | null>(null);

  const analyze = async () => {
    if (!resumeId) return;
    try {
      setPhase('analyzing');
      const resumeTextForAi = `${parsedData.name ? `Name: ${parsedData.name}\n` : ''}${
        parsedData.email ? `Email: ${parsedData.email}\n` : ''
      }${parsedData.phone ? `Phone: ${parsedData.phone}\n` : ''}${
        parsedData.skills?.length ? `Skills: ${parsedData.skills.join(', ')}\n` : ''
      }${parsedData.education?.length ? `Education: ${JSON.stringify(parsedData.education)}\n` : ''}${
        parsedData.experience?.length ? `Experience:\n${parsedData.experience.join('\n')}\n` : ''
      }${parsedData.projects?.length ? `Projects:\n${parsedData.projects.join('\n')}\n` : ''}${
        parsedData.certifications?.length ? `Certifications: ${parsedData.certifications.join(', ')}\n` : ''
      }\n--- Original resume text ---\n`;
      // Pass the user's reviewed data plus the original text so AI uses corrected info
      const payload = `${resumeTextForAi}${(await supabase.from('resumes').select('raw_text').eq('id', resumeId).single()).data?.raw_text ?? ''}`;

      const analysis = await callAi<Record<string, unknown>>('analyze_resume', payload);

      setPhase('saving');
      const { error: insertErr } = await supabase.from('resume_analyses').insert({
        resume_id: resumeId,
        ...analysis,
        model: 'gemini-2.0-flash',
      });
      if (insertErr) throw new Error(insertErr.message);

      // Sync extracted skills into the user's skill inventory
      const skills = (analysis.extracted_skills as string[]) ?? [];
      if (skills.length > 0) {
        const { data: existing } = await supabase.from('user_skills').select('name');
        const existingNames = new Set((existing ?? []).map((s) => s.name.toLowerCase()));
        const newSkills = skills
          .filter((s) => !existingNames.has(s.toLowerCase()))
          .map((s) => ({ name: s, source: 'resume', category: 'other' }));
        if (newSkills.length > 0) {
          await supabase.from('user_skills').insert(newSkills);
        }
      }

      navigate(`/resume/history?view=${resumeId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Analysis failed. Please try again — your resume is saved.');
      setPhase('idle');
    }
  };

  const busy = phase !== 'idle';

  return (
    <div className="max-w-3xl mx-auto">
      {step === 'select' ? (
        <div className="card p-8">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Upload your resume</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            PDF up to 5 MB. Your resume is stored privately and only used for your analyses.
          </p>

          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
            }}
            className="mt-6 border-2 border-dashed border-slate-300 dark:border-navy-700 rounded-2xl p-10 text-center cursor-pointer hover:border-electric-400 dark:hover:border-electric-500 hover:bg-electric-50/50 dark:hover:bg-electric-500/5 transition"
          >
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) handleFile(e.target.files[0]);
              }}
            />
            <Upload className="h-10 w-10 text-electric-500 mx-auto" />
            <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">
              Click to choose a PDF or drag it here
            </p>
            <p className="mt-1 text-xs text-slate-400">Maximum 5 MB</p>
          </div>

          {file && (
            <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-navy-900 border border-slate-200 dark:border-navy-800 px-4 py-3">
              <FileText className="h-5 w-5 text-electric-600 shrink-0" />
              <span className="text-sm text-slate-700 dark:text-slate-200 truncate flex-1">{file.name}</span>
              <button
                className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                onClick={() => setFile(null)}
              >
                Remove
              </button>
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          {aiWarning && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              {aiWarning}
            </div>
          )}

          <button
            className="btn-primary w-full mt-6"
            disabled={!file || busy}
            onClick={process}
          >
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> {phaseLabel[phase]}
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Upload and analyze
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="card p-8">
          <div className="flex items-center gap-2 mb-6">
            <Eye className="h-5 w-5 text-electric-600" />
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Review extracted information
            </h2>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-300 mb-6">
            This information was extracted automatically. Correct anything that looks wrong before
            running the AI evaluation.
          </p>
          {/* compact review form */}
          <ReviewForm parsed={parsedData} onChange={setParsedData} />
          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              {error}
            </div>
          )}
          <div className="flex gap-3 mt-6">
            <button className="btn-secondary" onClick={() => { setStep('select'); setFile(null); }}>
              Back
            </button>
            <button className="btn-primary flex-1" disabled={busy} onClick={analyze}>
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> {phaseLabel[phase]}
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" /> Run AI analysis
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ReviewForm({
  parsed,
  onChange,
}: {
  parsed: ParsedResume;
  onChange: (p: ParsedResume) => void;
}) {
  const set = (patch: Partial<ParsedResume>) => onChange({ ...parsed, ...patch });
  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label className="label">Name</label>
          <input className="input" value={parsed.name ?? ''} onChange={(e) => set({ name: e.target.value })} />
        </div>
        <div>
          <label className="label">Email</label>
          <input className="input" value={parsed.email ?? ''} onChange={(e) => set({ email: e.target.value })} />
        </div>
        <div>
          <label className="label">Phone</label>
          <input className="input" value={parsed.phone ?? ''} onChange={(e) => set({ phone: e.target.value })} />
        </div>
      </div>
      <div>
        <label className="label">Skills (comma-separated)</label>
        <textarea
          className="input min-h-[80px]"
          value={(parsed.skills ?? []).join(', ')}
          onChange={(e) =>
            set({ skills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
          }
        />
      </div>
      <div>
        <label className="label">Experience (one entry per line)</label>
        <textarea
          className="input min-h-[100px]"
          value={(parsed.experience ?? []).join('\n')}
          onChange={(e) => set({ experience: e.target.value.split('\n').filter((s) => s.trim()) })}
        />
      </div>
      <div>
        <label className="label">Projects (one entry per line)</label>
        <textarea
          className="input min-h-[100px]"
          value={(parsed.projects ?? []).join('\n')}
          onChange={(e) => set({ projects: e.target.value.split('\n').filter((s) => s.trim()) })}
        />
      </div>
    </div>
  );
}
