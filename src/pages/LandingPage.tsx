import { Link } from 'react-router-dom';
import {
  ScanLine,
  FileText,
  Target,
  TrendingUp,
  MessagesSquare,
  Briefcase,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  Upload,
  Sparkles,
  Map,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const features = [
  {
    icon: FileText,
    title: 'AI Resume Analyzer',
    description:
      'Upload your resume and get a structured evaluation: extracted skills, strengths, weak sections, missing keywords, and concrete improvement suggestions.',
  },
  {
    icon: Target,
    title: 'Job Matching Engine',
    description:
      'Compare your resume against any job description with a transparent score breakdown: matched skills, missing skills, and what to improve.',
  },
  {
    icon: TrendingUp,
    title: 'Skill Gap Analysis',
    description:
      'See exactly which skills separate you from your target role, with a personalized learning roadmap and progress tracking.',
  },
  {
    icon: MessagesSquare,
    title: 'Interview Preparation',
    description:
      'Generate practice questions by role and category, answer them, and receive structured AI feedback on correctness, clarity, and communication.',
  },
  {
    icon: Briefcase,
    title: 'Application Tracker',
    description:
      'Manage every application in one pipeline: statuses, interview dates, follow-up reminders, and notes.',
  },
  {
    icon: BarChart3,
    title: 'Career Analytics',
    description:
      'A live dashboard built on your real activity: applications, match scores, skill coverage, and interview performance trends.',
  },
];

const steps = [
  {
    icon: Upload,
    title: 'Upload your resume',
    description: 'Add your PDF resume. CareerLens extracts your skills, education, and experience.',
  },
  {
    icon: Sparkles,
    title: 'Get AI insights',
    description: 'Receive a full evaluation, match against real job descriptions, and find your skill gaps.',
  },
  {
    icon: Map,
    title: 'Build your career plan',
    description: 'Follow your learning roadmap, practice interviews, and track applications to offers.',
  },
];

export default function LandingPage() {
  const { session } = useAuth();

  return (
    <div className="min-h-screen bg-white dark:bg-navy-950">
      {/* Nav */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-navy-950/80 backdrop-blur border-b border-slate-200 dark:border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-electric-600 flex items-center justify-center">
              <ScanLine className="h-4.5 w-4.5 h-5 w-5 text-white" />
            </div>
            <span className="font-display text-lg font-bold text-slate-900 dark:text-white">CareerLens</span>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-electric-600 dark:hover:text-electric-400 transition">Features</a>
            <a href="#how" className="hover:text-electric-600 dark:hover:text-electric-400 transition">How it works</a>
          </nav>
          <div className="flex items-center gap-3">
            {session ? (
              <Link to="/dashboard" className="btn-primary">
                Open dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-electric-600 dark:hover:text-electric-400 transition">
                  Sign in
                </Link>
                <Link to="/register" className="btn-primary">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(11,116,245,0.08)_0%,transparent_45%),radial-gradient(circle_at_80%_30%,rgba(13,50,150,0.06)_0%,transparent_45%)] dark:bg-[radial-gradient(circle_at_20%_10%,rgba(11,116,245,0.15)_0%,transparent_45%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-20 pb-24 text-center">
          <div className="badge bg-electric-50 dark:bg-electric-500/10 text-electric-700 dark:text-electric-300 border border-electric-100 dark:border-electric-500/20 mb-6">
            <Sparkles className="h-3.5 w-3.5" />
            AI-powered career intelligence
          </div>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.15] max-w-4xl mx-auto">
            Understand your skills. Discover your potential.{' '}
            <span className="text-electric-600 dark:text-electric-400">Build your career.</span>
          </h1>
          <p className="mt-6 text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
            CareerLens turns your resume into a career strategy: AI resume analysis, transparent
            job matching, skill gap roadmaps, interview practice, and application tracking in one
            focused workspace.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to={session ? '/dashboard' : '/register'} className="btn-primary px-6 py-3 text-base">
              {session ? 'Go to dashboard' : 'Start free'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="#features" className="btn-secondary px-6 py-3 text-base">
              Explore features
            </a>
          </div>

          {/* UI preview */}
          <div className="mt-16 max-w-5xl mx-auto card p-4 sm:p-6 text-left">
            <div className="flex items-center gap-1.5 mb-4 px-2">
              <div className="h-2.5 w-2.5 rounded-full bg-red-400" />
              <div className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <div className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Resume score', value: '78', sub: 'based on your last analysis' },
                { label: 'Best match', value: '82%', sub: 'Frontend Engineer at TechCo' },
                { label: 'Applications', value: '12', sub: '3 interviews scheduled' },
                { label: 'Skills to learn', value: '5', sub: 'roadmap in progress' },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-slate-200 dark:border-navy-800 p-4">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{s.label}</p>
                  <p className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1">{s.value}</p>
                  <p className="text-xs text-slate-400 mt-1">{s.sub}</p>
                </div>
              ))}
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">
            Illustrative preview. Your dashboard is built from your own data.
          </p>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 bg-slate-50 dark:bg-navy-900/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              Everything you need to land the role
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300">
              Six connected modules that work from the same profile and resume, so every insight
              builds on the last.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <div key={f.title} className="card p-6 hover:shadow-lg transition-shadow">
                <div className="h-11 w-11 rounded-xl bg-electric-50 dark:bg-electric-500/10 flex items-center justify-center mb-4">
                  <f.icon className="h-5.5 w-5.5 h-6 w-6 text-electric-600 dark:text-electric-400" />
                </div>
                <h3 className="font-semibold text-slate-900 dark:text-white">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">How it works</h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300">Three steps from resume to offer.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 relative">
            {steps.map((s, i) => (
              <div key={s.title} className="relative card p-6">
                <div className="absolute -top-3 left-6 h-7 w-7 rounded-full bg-electric-600 text-white text-xs font-bold flex items-center justify-center">
                  {i + 1}
                </div>
                <s.icon className="h-6 w-6 text-electric-600 dark:text-electric-400 mt-3" />
                <h3 className="font-semibold text-slate-900 dark:text-white mt-3">{s.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{s.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="rounded-3xl bg-navy-950 px-8 py-14 text-center relative overflow-hidden">
            <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_30%_30%,#0b74f5_0%,transparent_50%)]" />
            <div className="relative">
              <h2 className="font-display text-3xl font-bold text-white">Ready to see where you stand?</h2>
              <p className="mt-3 text-slate-300 max-w-xl mx-auto">
                Create a free account, upload your resume, and get your first AI career analysis in
                minutes.
              </p>
              <Link
                to={session ? '/dashboard' : '/register'}
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-electric-600 px-6 py-3 text-base font-semibold text-white hover:bg-electric-700 transition"
              >
                {session ? 'Open dashboard' : 'Create free account'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400">
                <CheckCircle2 className="h-4 w-4" />
                Free to start, no credit card required
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-navy-800 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-md bg-electric-600 flex items-center justify-center">
              <ScanLine className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-sm font-semibold text-slate-900 dark:text-white">CareerLens</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            AI-generated insights are guidance, not guarantees of hiring outcomes.
          </p>
        </div>
      </footer>
    </div>
  );
}
