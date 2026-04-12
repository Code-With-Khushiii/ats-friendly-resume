import type { Route } from "./+types/home";
import Navbar from "~/components/Navbar";
import ResumeCard from "~/components/ResumeCard";
import {usePuterStore} from "~/lib/puter";
import {Link, useNavigate} from "react-router";
import {useEffect, useState} from "react";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "resumeEditor" },
    { name: "description", content: "Smart feedback for your dream job!" },
  ];
}

export default function Home() {
  const { auth, kv } = usePuterStore();
  const navigate = useNavigate();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loadingResumes, setLoadingResumes] = useState(false);

  useEffect(() => {
    if(!auth.isAuthenticated) navigate('/auth?next=/');
  }, [auth.isAuthenticated])

  useEffect(() => {
    const loadResumes = async () => {
      setLoadingResumes(true);

      const resumes = (await kv.list('resume:*', true)) as KVItem[];

      const parsedResumes = resumes?.map((resume) => (
          JSON.parse(resume.value) as Resume
      ))

      setResumes(parsedResumes || []);
      setLoadingResumes(false);
    }

    loadResumes()
  }, []);

  const averageScore = resumes.length
    ? Math.round(resumes.reduce((sum, resume) => sum + (resume.feedback?.overallScore || 0), 0) / resumes.length)
    : 0;

  return <main className="site-shell">
    <Navbar />

    <section className="main-section">
      <div className="hero-grid animate-soft-rise">
        <div className="gradient-border">
          <div className="hero-card">
            <div className="page-heading !max-w-none">
              <span className="eyebrow">Professional resume intelligence</span>
              <h1>Present every application with stronger structure, sharper relevance, and a more credible first impression.</h1>
              {!loadingResumes && resumes?.length === 0 ? (
                  <h2 className="max-w-3xl text-lg leading-8 md:text-xl text-[color:var(--color-brand-ink)]">
                    Start your workspace with a first review. You will get an overall score, ATS feedback, and category-by-category guidance in one clean flow.
                  </h2>
              ): (
                <h2 className="max-w-3xl text-lg leading-8 md:text-xl text-[color:var(--color-brand-ink)]">
                  Review previous submissions, compare scoring quality, and reopen detailed reports whenever you are tailoring for a new role.
                </h2>
              )}
              <div className="flex flex-wrap gap-4">
                <Link to="/upload" className="primary-button w-fit min-w-[210px]">
                  Start New Review
                </Link>
                <div className="secondary-button cursor-default">Built for focused job applications</div>
              </div>
            </div>
          </div>
        </div>

        <aside className="hero-panel">
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-white/70">Workspace snapshot</p>
          <div className="stats-grid mt-5">
            <div className="rounded-[1.5rem] border border-white/10 bg-white/8 p-5">
              <p className="stat-label !text-white/70">Saved reviews</p>
              <p className="stat-value text-white">{loadingResumes ? "--" : resumes.length}</p>
              <p className="stat-copy">Track each targeted resume version in one dashboard.</p>
            </div>
            <div className="rounded-[1.5rem] border border-white/10 bg-white/8 p-5">
              <p className="stat-label !text-white/70">Average score</p>
              <p className="stat-value text-white">{loadingResumes ? "--" : `${averageScore}/100`}</p>
              <p className="stat-copy">Use score trends to judge improvement before applying.</p>
            </div>
            <div className="rounded-[1.5rem] border border-white/10 bg-white/8 p-5">
              <p className="stat-label !text-white/70">Review style</p>
              <p className="stat-value text-white">ATS + UX</p>
              <p className="stat-copy">Balance automated screening fit with recruiter readability.</p>
            </div>
          </div>
        </aside>
      </div>

      <div className="grid gap-4 md:grid-cols-3 animate-soft-rise">
        <div className="stat-card stat-card-light">
          <p className="stat-label">Sharper ATS fit</p>
          <p className="mt-3 text-base leading-7 text-[var(--color-brand-ink-deep)]">Identify structure gaps, keyword weakness, and tone issues before your resume reaches a recruiter.</p>
        </div>
        <div className="stat-card stat-card-light">
          <p className="stat-label">Professional review flow</p>
          <p className="mt-3 text-base leading-7 text-[var(--color-brand-ink-deep)]">Keep every submission organized with clean previews and reusable feedback history.</p>
        </div>
        <div className="stat-card stat-card-light">
          <p className="stat-label">Decision-ready feedback</p>
          <p className="mt-3 text-base leading-7 text-[var(--color-brand-ink-deep)]">Move from generic edits to precise changes that strengthen the quality of each application.</p>
        </div>
      </div>

      <div className="flex w-full flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[var(--color-brand-ink)]">Your recent work</p>
          <h2 className="mt-2 text-3xl md:text-4xl">Resume analyses</h2>
        </div>
        {!loadingResumes && resumes?.length === 0 ? (
          <div className="secondary-button cursor-default">No files yet</div>
        ) : (
          <div className="secondary-button cursor-default">{resumes.length} saved review{resumes.length === 1 ? "" : "s"}</div>
        )}
      </div>
      {loadingResumes && (
          <div className="status-panel items-center justify-center py-12">
            <img src="/images/resume-scan-2.gif" className="w-[200px]" />
            <p className="text-sm uppercase tracking-[0.2em] text-[var(--color-brand-ink)]">Loading saved analyses</p>
          </div>
      )}

      {!loadingResumes && resumes.length > 0 && (
        <div className="resumes-section">
          {resumes.map((resume) => (
              <ResumeCard key={resume.id} resume={resume} />
          ))}
        </div>
      )}

      {!loadingResumes && resumes?.length === 0 && (
          <div className="surface-card mt-2 flex flex-col items-start gap-4 p-8">
            <p className="text-lg text-[var(--color-brand-ink-deep)]">No resumes found yet. Add your first PDF to create a polished review dashboard.</p>
            <Link to="/upload" className="primary-button w-fit">
              Upload Resume
            </Link>
          </div>
      )}
    </section>
  </main>
}
