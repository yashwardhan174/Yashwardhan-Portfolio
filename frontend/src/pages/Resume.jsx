import { ArrowLeft, Printer } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { usePortfolio } from '../lib/PortfolioContext'
import { formatRange } from '../lib/format'
import NotFound from './NotFound'
import './resume.css'

/** Builds the list of jobs, projects and certifications this resume variant includes, in its order. */
function buildSections(content, resume) {
  const experience = resume.experience
    .map((entry) => {
      const job = content.experience.find((j) => j.company === entry.company)
      if (!job) return null
      const highlights = entry.highlights
        ? entry.highlights.map((i) => job.highlights[i]).filter(Boolean)
        : job.highlights
      return { ...job, highlights }
    })
    .filter(Boolean)

  const projects = resume.projects.map((slug) => content.projects.find((p) => p.slug === slug)).filter(Boolean)
  const certifications = resume.certifications
    .map((name) => content.certifications.find((c) => c.name === name))
    .filter(Boolean)

  return { experience, projects, certifications }
}

function formatMonth(value) {
  if (!value) return ''
  const [year, month] = value.split('-')
  const date = new Date(Number(year), Number(month) - 1, 1)
  return date.toLocaleString('en-US', { month: 'short', year: 'numeric' })
}

export default function Resume() {
  const { id } = useParams()
  const content = usePortfolio()
  const { profile, resumes = [] } = content
  const resume = resumes.find((r) => r.id === (id || profile.default_resume_id))

  useEffect(() => {
    if (resume) document.title = `${resume.label} resume – ${profile.name}`
  }, [resume, profile.name])

  if (!resume) return <NotFound />

  const { experience, projects, certifications } = buildSections(content, resume)

  return (
    <div className="resume-page">
      <div className="resume-toolbar print:hidden">
        <Link to="/" className="inline-flex items-center gap-1.5 font-semibold hover:underline">
          <ArrowLeft size={18} aria-hidden="true" /> Back to portfolio
        </Link>
        <nav aria-label="Resume versions" className="flex flex-wrap gap-2">
          {resumes.map((r) => (
            <Link
              key={r.id}
              to={`/resume/${r.id}`}
              aria-current={r.id === resume.id ? 'page' : undefined}
              className={`rounded-md border px-3 py-1.5 text-sm font-semibold ${
                r.id === resume.id ? 'border-black bg-black text-white' : 'border-neutral-300 hover:border-black'
              }`}
            >
              {r.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-md bg-black px-4 py-2 text-sm font-semibold text-white"
        >
          <Printer size={16} aria-hidden="true" /> Print or save as PDF
        </button>
      </div>

      <article className="resume-sheet">
        <header className="resume-header">
          <h1>{profile.name}</h1>
          <p className="resume-headline">{resume.headline || profile.headline}</p>
          <p className="resume-contact">
            {[profile.location, profile.phone, profile.email, profile.linkedin_url?.replace(/^https?:\/\/(www\.)?/, ''), profile.github_url?.replace(/^https?:\/\/(www\.)?/, '')]
              .filter(Boolean)
              .join(' | ')}
          </p>
        </header>

        {resume.summary && (
          <section>
            <h2>Summary</h2>
            <p>{resume.summary}</p>
          </section>
        )}

        {resume.skills.length > 0 && (
          <section>
            <h2>Skills</h2>
            <p>{resume.skills.join(' · ')}</p>
          </section>
        )}

        {experience.length > 0 && (
          <section>
            <h2>Experience</h2>
            {experience.map((job) => (
              <div key={`${job.company}-${job.role}`} className="resume-entry">
                <div className="resume-entry-head">
                  <strong>{job.role}</strong>
                  <span>{formatRange(job.start_date, job.end_date)}</span>
                </div>
                <div className="resume-entry-sub">
                  <span>{job.company}</span>
                  <span>{[job.employment_type, job.location].filter(Boolean).join(', ')}</span>
                </div>
                {job.highlights.length > 0 && (
                  <ul>
                    {job.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </section>
        )}

        {projects.length > 0 && (
          <section>
            <h2>Projects</h2>
            {projects.map((project) => (
              <div key={project.slug} className="resume-entry">
                <div className="resume-entry-head">
                  <strong>{project.title}</strong>
                </div>
                <div className="resume-entry-sub">
                  <span>{project.tech_stack.join(', ')}</span>
                </div>
                <p>{project.summary}</p>
              </div>
            ))}
          </section>
        )}

        {content.education?.length > 0 && (
          <section>
            <h2>Education</h2>
            {content.education.map((edu) => (
              <div key={edu.school} className="resume-entry">
                <div className="resume-entry-head">
                  <strong>{edu.school}</strong>
                  <span>{formatRange(edu.start_date, edu.end_date)}</span>
                </div>
                <div className="resume-entry-sub">
                  <span>{edu.degree}</span>
                  <span>{edu.location}</span>
                </div>
                {edu.details?.length > 0 && (
                  <ul>
                    {edu.details.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </section>
        )}

        {certifications.length > 0 && (
          <section>
            <h2>Certifications</h2>
            <ul className="resume-certs">
              {certifications.map((cert) => (
                <li key={cert.name}>
                  {cert.name}
                  {cert.issuer && ` – ${cert.issuer}`}
                  {cert.issued_on && `, ${formatMonth(cert.issued_on)}`}
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </div>
  )
}
