import { ExternalLink, LogOut, Plus, Save, Star, Trash2, ChevronUp, ChevronDown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { API_BASE } from '../lib/config'

const input = 'mt-1 w-full rounded-md border border-line bg-page px-3 py-2 text-ink focus:outline-none focus:ring-2 focus:ring-accent'
const button = 'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:border-accent hover:text-accent disabled:opacity-40'
const primary = 'inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 font-semibold text-page disabled:opacity-50'

/** Calls the Django API. Sends the CSRF token that Django requires for every change. */
async function request(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (method !== 'GET') {
    const { csrfToken } = await request('/api/auth/csrf/')
    headers['X-CSRFToken'] = csrfToken
  }
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.error || `Request failed (${res.status}).`), { status: res.status })
  return data
}

const slugify = (text) =>
  text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'resume'

const moveItem = (list, index, direction) => {
  const next = [...list]
  const target = index + direction
  if (target < 0 || target >= next.length) return list
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

function Field({ label, children }) {
  return (
    <label className="block text-sm font-semibold">
      <span>{label}</span>
      {children}
    </label>
  )
}

/** A checklist of items; the chosen ones keep their order and can be moved up or down. */
function OrderedPicker({ options, selected, onChange }) {
  const labelOf = (value) => options.find((o) => o.value === value)?.label ?? value
  const available = options.filter((o) => !selected.includes(o.value))
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div>
        <p className="text-sm font-semibold text-muted">Included, in this order</p>
        {selected.length === 0 && <p className="mt-1 text-sm text-muted">None yet.</p>}
        <ol className="mt-2 space-y-1.5">
          {selected.map((value, i) => (
            <li key={value} className="flex items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 py-1.5 text-sm">
              <span>{labelOf(value)}</span>
              <span className="flex gap-1">
                <button type="button" className={button} aria-label={`Move ${labelOf(value)} up`} onClick={() => onChange(moveItem(selected, i, -1))}><ChevronUp size={14} /></button>
                <button type="button" className={button} aria-label={`Move ${labelOf(value)} down`} onClick={() => onChange(moveItem(selected, i, 1))}><ChevronDown size={14} /></button>
                <button type="button" className={button} aria-label={`Remove ${labelOf(value)}`} onClick={() => onChange(selected.filter((v) => v !== value))}>Remove</button>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div>
        <p className="text-sm font-semibold text-muted">Available</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {available.map((o) => (
            <button key={o.value} type="button" className={button} onClick={() => onChange([...selected, o.value])}>
              <Plus size={14} /> {o.label}
            </button>
          ))}
          {available.length === 0 && <p className="text-sm text-muted">Everything is included.</p>}
        </div>
      </div>
    </div>
  )
}

/** Jobs for this resume: pick which ones appear, their order, and which bullet points to show. */
function ExperiencePicker({ jobs, entries, onChange }) {
  const jobFor = (company) => jobs.find((j) => j.company === company)
  const toggleJob = (company) => {
    onChange(
      entries.some((e) => e.company === company)
        ? entries.filter((e) => e.company !== company)
        : [...entries, { company, highlights: null }],
    )
  }
  const setEntry = (index, patch) => onChange(entries.map((e, i) => (i === index ? { ...e, ...patch } : e)))

  return (
    <div className="space-y-4">
      {jobs.map((job) => {
        const index = entries.findIndex((e) => e.company === job.company)
        const entry = entries[index]
        return (
          <div key={job.company} className="rounded-md border border-line p-4">
            <label className="flex items-center gap-2 font-semibold">
              <input type="checkbox" checked={Boolean(entry)} onChange={() => toggleJob(job.company)} />
              {job.role} at {job.company}
            </label>
            {entry && (
              <div className="mt-3 space-y-3">
                <div className="flex gap-2">
                  <button type="button" className={button} onClick={() => onChange(moveItem(entries, index, -1))}><ChevronUp size={14} /> Earlier</button>
                  <button type="button" className={button} onClick={() => onChange(moveItem(entries, index, 1))}><ChevronDown size={14} /> Later</button>
                </div>
                <fieldset>
                  <legend className="text-sm font-semibold text-muted">Bullet points to show</legend>
                  <ul className="mt-2 space-y-1.5">
                    {job.highlights.map((text, i) => {
                      const current = entry.highlights ?? job.highlights.map((_, k) => k)
                      const checked = current.includes(i)
                      return (
                        <li key={i}>
                          <label className="flex gap-2 text-sm">
                            <input
                              type="checkbox"
                              className="mt-1"
                              checked={checked}
                              onChange={() => {
                                const next = checked ? current.filter((x) => x !== i) : [...current, i].sort((a, b) => a - b)
                                setEntry(index, { highlights: next.length === job.highlights.length ? null : next })
                              }}
                            />
                            <span>{text}</span>
                          </label>
                        </li>
                      )
                    })}
                  </ul>
                </fieldset>
              </div>
            )}
          </div>
        )
      })}
      {entries.some((e) => !jobFor(e.company)) && <p className="text-sm text-red-600">Some included jobs no longer exist. Remove them.</p>}
    </div>
  )
}

function LoginForm({ onSignedIn }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await request('/api/auth/login/', { method: 'POST', body: { username, password } })
      onSignedIn()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-16 max-w-sm space-y-4 rounded-lg border border-line bg-surface p-6">
      <h1 className="text-2xl font-bold">Admin sign in</h1>
      <Field label="Username">
        <input className={input} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
      </Field>
      <Field label="Password">
        <input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
      </Field>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={busy} className={`${primary} w-full justify-center`}>
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}

export default function Admin() {
  const [phase, setPhase] = useState('checking') // checking | login | editor
  const [doc, setDoc] = useState(null)
  const [updatedAt, setUpdatedAt] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [selectedId, setSelectedId] = useState('')
  const [notice, setNotice] = useState(null) // { type: 'ok' | 'error', text }
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    document.title = 'Admin'
    let meta = document.querySelector('meta[name="robots"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'robots'
      document.head.appendChild(meta)
    }
    meta.content = 'noindex, nofollow'
  }, [])

  useEffect(() => {
    if (!dirty) return undefined
    const warn = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  async function loadContent() {
    try {
      const { data, updated_at } = await request('/api/admin/content/')
      if (!data) {
        setNotice({ type: 'error', text: 'No content is saved yet. Run the import_content command on the server first.' })
        setPhase('editor')
        return
      }
      setDoc(data)
      setUpdatedAt(updated_at)
      setSelectedId(data.profile.default_resume_id)
      setDirty(false)
      setPhase('editor')
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
      setPhase('login')
    }
  }

  useEffect(() => {
    request('/api/auth/session/')
      .then((s) => (s.authenticated ? loadContent() : setPhase('login')))
      .catch(() => setPhase('login'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function signOut() {
    await request('/api/auth/logout/', { method: 'POST' }).catch(() => {})
    setDoc(null)
    setDirty(false)
    setPhase('login')
  }

  /** Applies an edit to a copy of the document, so the last saved version stays intact until Save. */
  function edit(change) {
    setDoc((current) => {
      const next = structuredClone(current)
      change(next)
      return next
    })
    setDirty(true)
    setNotice(null)
  }

  async function save() {
    setSaving(true)
    setNotice(null)
    try {
      const res = await request('/api/admin/content/', { method: 'PUT', body: { data: doc, updated_at: updatedAt } })
      setUpdatedAt(res.updated_at)
      setDirty(false)
      setNotice({ type: 'ok', text: 'Saved. The public site shows the change on its next load.' })
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  if (phase === 'checking') return <p className="p-10 text-center text-muted">Loading…</p>
  if (phase === 'login') return <LoginForm onSignedIn={loadContent} />
  if (!doc) {
    return (
      <div className="mx-auto max-w-2xl p-8">
        <p role="alert" className="text-red-600">{notice?.text}</p>
      </div>
    )
  }

  const resume = doc.resumes.find((r) => r.id === selectedId) ?? doc.resumes[0]
  const profile = doc.profile

  function updateResume(patch) {
    edit((d) => {
      const target = d.resumes.find((r) => r.id === resume.id)
      Object.assign(target, typeof patch === 'function' ? patch(target) : patch)
    })
  }

  function addResume(copyFrom) {
    const label = copyFrom ? `${copyFrom.label} (copy)` : 'New resume'
    let id = slugify(label)
    const taken = new Set(doc.resumes.map((r) => r.id))
    for (let n = 2; taken.has(id); n += 1) id = `${slugify(label)}-${n}`
    const base = copyFrom
      ? structuredClone(copyFrom)
      : { label: 'New resume', audience: '', headline: '', summary: '', skills: [], experience: [], projects: [], certifications: [] }
    edit((d) => d.resumes.push({ ...base, id, label: copyFrom ? label : base.label }))
    setSelectedId(id)
  }

  function deleteResume() {
    if (doc.resumes.length === 1) return setNotice({ type: 'error', text: 'Keep at least one resume.' })
    if (resume.id === profile.default_resume_id) {
      return setNotice({ type: 'error', text: 'Make another resume the default before deleting this one.' })
    }
    if (!window.confirm(`Delete the "${resume.label}" resume? You can still undo this by reloading before you save.`)) return
    edit((d) => {
      d.resumes = d.resumes.filter((r) => r.id !== resume.id)
    })
    setSelectedId(profile.default_resume_id)
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Admin</h1>
          <p className="text-sm text-muted">{dirty ? 'You have unsaved changes.' : 'All changes saved.'}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className={primary} onClick={save} disabled={!dirty || saving}>
            <Save size={18} /> {saving ? 'Saving…' : 'Save changes'}
          </button>
          <button type="button" className={button} onClick={signOut}><LogOut size={16} /> Sign out</button>
        </div>
      </header>

      {notice && (
        <p role="status" className={`mt-4 rounded-md border px-4 py-2 text-sm ${notice.type === 'ok' ? 'border-accent text-accent' : 'border-red-500 text-red-600'}`}>
          {notice.text}
        </p>
      )}

      <section className="mt-10">
        <h2 className="text-xl font-bold">Resumes</h2>
        <p className="mt-1 text-sm text-muted">Each resume has its own page. Use one for each kind of role you apply for.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {doc.resumes.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedId(r.id)}
              aria-pressed={r.id === resume.id}
              className={`rounded-md border px-3 py-1.5 text-sm font-semibold ${r.id === resume.id ? 'border-accent bg-accent text-page' : 'border-line bg-surface'}`}
            >
              {r.label}
              {r.id === profile.default_resume_id && ' ★'}
            </button>
          ))}
          <button type="button" className={button} onClick={() => addResume(null)}><Plus size={14} /> New blank resume</button>
          <button type="button" className={button} onClick={() => addResume(resume)}>Duplicate this one</button>
        </div>

        <div className="mt-8 space-y-8 rounded-lg border border-line bg-surface p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Name (shown in the list above)">
              <input className={input} value={resume.label} onChange={(e) => updateResume({ label: e.target.value })} />
            </Field>
            <Field label="Who it is for (your note, not shown on the resume)">
              <input className={input} value={resume.audience || ''} onChange={(e) => updateResume({ audience: e.target.value })} />
            </Field>
          </div>
          <Field label="Headline under your name">
            <input className={input} value={resume.headline || ''} onChange={(e) => updateResume({ headline: e.target.value })} />
          </Field>
          <Field label="Summary">
            <textarea className={`${input} min-h-28`} value={resume.summary || ''} onChange={(e) => updateResume({ summary: e.target.value })} />
          </Field>

          <div>
            <h3 className="font-bold">Skills</h3>
            <div className="mt-3">
              <OrderedPicker
                options={doc.skills.map((s) => ({ value: s.name, label: s.name }))}
                selected={resume.skills}
                onChange={(skills) => updateResume({ skills })}
              />
            </div>
          </div>

          <div>
            <h3 className="font-bold">Experience</h3>
            <div className="mt-3">
              <ExperiencePicker jobs={doc.experience} entries={resume.experience} onChange={(experience) => updateResume({ experience })} />
            </div>
          </div>

          <div>
            <h3 className="font-bold">Projects</h3>
            <div className="mt-3">
              <OrderedPicker
                options={doc.projects.map((p) => ({ value: p.slug, label: p.title }))}
                selected={resume.projects}
                onChange={(projects) => updateResume({ projects })}
              />
            </div>
          </div>

          <div>
            <h3 className="font-bold">Certifications</h3>
            <div className="mt-3">
              <OrderedPicker
                options={doc.certifications.map((c) => ({ value: c.name, label: c.name }))}
                selected={resume.certifications}
                onChange={(certifications) => updateResume({ certifications })}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-6">
            <a href={`/resume/${resume.id}`} target="_blank" rel="noreferrer" className={button}>
              <ExternalLink size={14} /> Preview this resume
            </a>
            {resume.id !== profile.default_resume_id && (
              <button type="button" className={button} onClick={() => edit((d) => { d.profile.default_resume_id = resume.id })}>
                <Star size={14} /> Make default
              </button>
            )}
            <button type="button" className={`${button} ml-auto text-red-600`} onClick={deleteResume}>
              <Trash2 size={14} /> Delete this resume
            </button>
          </div>
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-xl font-bold">Profile</h2>
        <div className="mt-4 grid gap-4 rounded-lg border border-line bg-surface p-6 md:grid-cols-2">
          {[
            ['name', 'Name'],
            ['headline', 'Site headline'],
            ['location', 'Location'],
            ['email', 'Email'],
            ['phone', 'Phone'],
            ['github_url', 'GitHub URL'],
            ['linkedin_url', 'LinkedIn URL'],
          ].map(([key, label]) => (
            <Field key={key} label={label}>
              <input className={input} value={profile[key] || ''} onChange={(e) => edit((d) => { d.profile[key] = e.target.value })} />
            </Field>
          ))}
          <Field label="Short bio">
            <textarea className={`${input} min-h-24`} value={profile.short_bio || ''} onChange={(e) => edit((d) => { d.profile.short_bio = e.target.value })} />
          </Field>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={Boolean(profile.open_to_work)} onChange={(e) => edit((d) => { d.profile.open_to_work = e.target.checked })} />
            Show “open to work”
          </label>
        </div>
      </section>
    </div>
  )
}
