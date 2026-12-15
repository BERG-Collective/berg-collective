import { useEffect, useRef, useState } from 'react';
import Turnstile from '../../components/Turnstile/Turnstile';
import {
  SECTIONS,
  SURVEY_PATH,
  SURVEY_TITLE,
  isSectionVisible,
} from '../../../shared/surveys/yearEnd2026.js';
import styles from './YearEndSurveyPage.module.css';

/* ──────────────────────────────────────────────────────────────
   BERG 2026 Year-End Survey — public link at /survey/2026.
   Every question is optional. Questions live in
   shared/surveys/yearEnd2026.js; responses are stored in
   form_submissions and reviewed at /admin/surveys/year-end-2026.
   ────────────────────────────────────────────────────────────── */

const SITE_URL = 'https://bergcollective.org';
const DRAFT_KEY = 'berg-year-end-survey-2026-draft';

function useSurveyHead() {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = `${SURVEY_TITLE} | BERG Collective`;
    const touched = [];
    const set = (selector, create, attr, value) => {
      let el = document.head.querySelector(selector);
      const mine = !el;
      if (!el) {
        el = create();
        document.head.appendChild(el);
      }
      touched.push({ el, mine, attr, prev: el.getAttribute(attr) });
      el.setAttribute(attr, value);
    };
    const meta = (name) => () => {
      const m = document.createElement('meta');
      m.setAttribute('name', name);
      return m;
    };
    set('meta[name="description"]', meta('description'), 'content',
      'Help shape BERG Collective’s 2027 programming. Every question is optional and the survey takes about 8 minutes.');
    // Shared by direct link with the community, so keep it out of search results.
    set('meta[name="robots"]', meta('robots'), 'content', 'noindex, nofollow');
    set('link[rel="canonical"]', () => {
      const l = document.createElement('link');
      l.setAttribute('rel', 'canonical');
      return l;
    }, 'href', `${SITE_URL}${SURVEY_PATH}`);
    return () => {
      document.title = prevTitle;
      touched.forEach(({ el, mine, attr, prev }) => {
        if (mine) el.remove();
        else if (prev !== null) el.setAttribute(attr, prev);
      });
    };
  }, []);
}

// Draft saved on this device: { answers, contact, step, savedAt }.
// Older single-page drafts stored the answers object directly.
function loadDraft() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(DRAFT_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return null;
    return raw.answers ? raw : { answers: raw };
  } catch {
    return null;
  }
}

function hintFor(q) {
  if (q.type === 'single') return 'Select one';
  if (q.type === 'multi') return q.max ? `Select up to ${q.max === 3 ? 'three' : q.max}` : 'Select all that apply';
  if (q.type === 'grid') return 'Choose one rating for each row';
  if (q.type === 'rank') return 'Use the arrows to order them. The top item is your highest priority.';
  return null;
}

function isAnswered(q, answers) {
  const v = answers[q.id];
  if (v == null) return false;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === 'object') return Object.keys(v).length > 0;
  return String(v).trim() !== '';
}

/* ── Option row: a real radio/checkbox, styled as a selectable row ── */
function Choice({ type, name, checked, disabled, onChange, label, link }) {
  return (
    <label className={`${styles.choice} ${checked ? styles.choiceOn : ''} ${disabled ? styles.choiceDisabled : ''}`}>
      <input type={type} name={name} checked={checked} disabled={disabled} onChange={onChange} />
      <span className={styles.choiceMark} aria-hidden="true" />
      <span className={styles.choiceLabel}>{label}</span>
      {link && (
        <a className={styles.choiceLink} href={link} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
          View <span aria-hidden="true">→</span>
          <span className={styles.srOnly}> {label} event page (opens in a new tab)</span>
        </a>
      )}
    </label>
  );
}

function Question({ q, answers, setAnswer }) {
  const value = answers[q.id];
  const name = `q-${q.id}`;
  const hint = hintFor(q);
  const options = q.other ? [...(q.options || []), { value: 'other', label: 'Other' }] : q.options || [];

  let body = null;
  if (q.type === 'single') {
    body = (
      <div className={styles.choices} role="radiogroup" aria-labelledby={`${name}-label`}>
        {options.map((o) => (
          <Choice
            key={o.value}
            type="radio"
            name={name}
            label={o.label}
            link={o.link}
            checked={value === o.value}
            onChange={() => setAnswer(q.id, o.value)}
          />
        ))}
        {value != null && (
          <button type="button" className={styles.clear} onClick={() => setAnswer(q.id, null)}>
            Clear answer
          </button>
        )}
      </div>
    );
  } else if (q.type === 'multi') {
    const picked = value || [];
    const atMax = q.max && picked.length >= q.max;
    body = (
      <div className={styles.choices} role="group" aria-labelledby={`${name}-label`}>
        {options.map((o) => {
          const on = picked.includes(o.value);
          return (
            <div key={o.value} className={styles.choiceBlock}>
              <Choice
                type="checkbox"
                name={name}
                label={o.label}
                link={o.link}
                checked={on}
                disabled={!on && atMax}
                onChange={() =>
                  setAnswer(q.id, on ? picked.filter((v) => v !== o.value) : [...picked, o.value])
                }
              />
              {on && q.why && (
                <textarea
                  className={`${styles.textarea} ${styles.why}`}
                  rows={2}
                  aria-label={`${q.why} ${o.label}`}
                  placeholder={q.why}
                  value={answers[`${q.id}_why`]?.[o.value] || ''}
                  onChange={(e) =>
                    setAnswer(`${q.id}_why`, { ...(answers[`${q.id}_why`] || {}), [o.value]: e.target.value })
                  }
                />
              )}
            </div>
          );
        })}
        {q.max && (
          <p className={styles.counter} aria-live="polite">
            {picked.length} of {q.max} selected
          </p>
        )}
      </div>
    );
  } else if (q.type === 'text') {
    body = (
      <textarea
        id={`${name}-input`}
        className={styles.textarea}
        rows={4}
        aria-labelledby={`${name}-label`}
        value={value || ''}
        onChange={(e) => setAnswer(q.id, e.target.value)}
      />
    );
  } else if (q.type === 'grid') {
    const grid = value || {};
    body = (
      <div className={styles.grid} role="group" aria-labelledby={`${name}-label`}>
        <div className={styles.gridHead} aria-hidden="true">
          <span />
          {q.scale.map((s) => (
            <span key={s.value}>{s.label}</span>
          ))}
        </div>
        {q.rows.map((row) => (
          <div
            key={row.value}
            className={styles.gridRow}
            role="radiogroup"
            aria-labelledby={`${name}-${row.value}-label`}
          >
            <div className={styles.gridLegend} id={`${name}-${row.value}-label`}>
              <strong>{row.label}</strong>
              <span>{row.detail}</span>
            </div>
            <div className={styles.gridCells}>
              {q.scale.map((s) => (
                <label key={s.value} className={`${styles.gridCell} ${grid[row.value] === s.value ? styles.gridCellOn : ''}`}>
                  <input
                    type="radio"
                    name={`${name}-${row.value}`}
                    checked={grid[row.value] === s.value}
                    onChange={() => setAnswer(q.id, { ...grid, [row.value]: s.value })}
                  />
                  <span className={styles.gridCellLabel}>{s.label}</span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  } else if (q.type === 'rank') {
    const order = value || q.items.map((i) => i.value);
    const move = (index, delta) => {
      const next = order.slice();
      [next[index], next[index + delta]] = [next[index + delta], next[index]];
      setAnswer(q.id, next);
    };
    body = (
      <>
        <ol className={styles.rank} aria-labelledby={`${name}-label`}>
          {order.map((v, i) => {
            const item = q.items.find((it) => it.value === v);
            return (
              <li key={v} className={styles.rankItem}>
                <span className={styles.rankNum}>{i + 1}</span>
                <span className={styles.rankLabel}>{item.label}</span>
                <span className={styles.rankBtns}>
                  <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${item.label} up`}>
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={i === order.length - 1}
                    onClick={() => move(i, 1)}
                    aria-label={`Move ${item.label} down`}
                  >
                    ↓
                  </button>
                </span>
              </li>
            );
          })}
        </ol>
        {value ? (
          <button type="button" className={styles.clear} onClick={() => setAnswer(q.id, null)}>
            Clear ranking
          </button>
        ) : (
          <p className={styles.counter}>Not answered yet. Move any item, or keep this order and save it.</p>
        )}
        {!value && (
          <button type="button" className={styles.keepOrder} onClick={() => setAnswer(q.id, order)}>
            Keep this order
          </button>
        )}
      </>
    );
  }

  const choseOther = value === 'other' || (Array.isArray(value) && value.includes('other'));

  return (
    <div className={styles.question} id={name}>
      <h3 className={styles.prompt} id={`${name}-label`}>
        <span className={styles.qNum}>{q.number}</span>
        <span>{q.prompt}</span>
      </h3>
      {hint && <p className={styles.hint}>{hint}</p>}
      {body}
      {q.other && choseOther && (
        <input
          className={styles.input}
          type="text"
          aria-label={`Other answer for question ${q.number}`}
          placeholder="Write your answer"
          value={answers[`${q.id}_other`] || ''}
          onChange={(e) => setAnswer(`${q.id}_other`, e.target.value)}
        />
      )}
      {q.followUp && (
        <label className={styles.followUp}>
          <span>{q.followUp.label} <em>(optional)</em></span>
          <textarea
            className={styles.textarea}
            rows={2}
            value={answers[q.followUp.id] || ''}
            onChange={(e) => setAnswer(q.followUp.id, e.target.value)}
          />
        </label>
      )}
    </div>
  );
}

// Roughly 8 minutes for 23 questions.
const SECONDS_PER_QUESTION = 22;
const minutesFor = (questions) => Math.max(1, Math.round((questions * SECONDS_PER_QUESTION) / 60));

function savedAgo(ts) {
  if (!ts) return '';
  const mins = Math.round((Date.now() - ts) / 60000);
  if (mins < 2) return 'a moment ago';
  if (mins < 60) return `${mins} minutes ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

export default function YearEndSurveyPage() {
  useSurveyHead();
  const [draft] = useState(loadDraft);
  const [answers, setAnswers] = useState(draft?.answers || {});
  const [contact, setContact] = useState({ name: '', email: '', company: '', ...(draft?.contact || {}) });
  const [step, setStep] = useState('intro'); // 'intro' | 'about' | section id
  const [offerResume, setOfferResume] = useState(
    Boolean(draft && (Object.keys(draft.answers || {}).length || (draft.step && draft.step !== 'intro')))
  );
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error
  const [message, setMessage] = useState('');
  const honeypotRef = useRef(null);
  const headingRef = useRef(null);
  const topRef = useRef(null);
  const firstRender = useRef(true);

  const visibleSections = SECTIONS.filter((s) => isSectionVisible(s, answers));
  const visibleQuestions = visibleSections.flatMap((s) => s.questions);
  const answeredCount = visibleQuestions.filter((q) => isAnswered(q, answers)).length;
  // "About you" (name, email, company) opens the survey; the last question page submits.
  const steps = ['about', ...visibleSections.map((s) => s.id)];
  const lastStep = steps[steps.length - 1];
  // If the ERG page disappears while someone is on it, land on the next page.
  const current = step === 'intro' || steps.includes(step) ? step : steps[0];
  const stepIndex = steps.indexOf(current);
  const section = visibleSections.find((s) => s.id === current);
  const emailOk = !contact.email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim());

  const remainingQuestions = steps
    .slice(Math.max(stepIndex, 0))
    .flatMap((id) => visibleSections.find((s) => s.id === id)?.questions || [])
    .filter((q) => !isAnswered(q, answers)).length;

  // Save progress on this device (answers, contact and the page they're on)
  // so closing the tab doesn't lose anything. Cleared after a successful submit.
  useEffect(() => {
    if (status === 'success' || step === 'intro') return;
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ answers, contact, step, savedAt: Date.now() }));
    } catch {
      // Private mode or storage blocked: the survey still works, just without resume.
    }
  }, [answers, contact, step, status]);

  // On every page change, return to the top of the survey and move focus to the
  // page heading so keyboard and screen-reader users land in the right place.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    topRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    headingRef.current?.focus({ preventScroll: true });
  }, [current]);

  const setAnswer = (key, value) =>
    setAnswers((a) => {
      const next = { ...a };
      if (value == null || (Array.isArray(value) && value.length === 0)) delete next[key];
      else next[key] = value;
      return next;
    });

  const goTo = (id) => {
    setOfferResume(false);
    setConfirmRestart(false);
    if (status === 'error') setStatus('idle');
    setStep(id);
  };

  function startOver() {
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Nothing to clear.
    }
    setAnswers({});
    setContact({ name: '', email: '', company: '' });
    setOfferResume(false);
    setConfirmRestart(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    // Pressing Enter in a write-in box on an earlier step must not submit the survey.
    if (current !== lastStep) return;
    if (answeredCount === 0) {
      setStatus('error');
      setMessage('Answer at least one question before you submit. Use Back to return to the questions.');
      return;
    }
    if (!emailOk) {
      setStatus('error');
      setMessage('That email address doesn’t look right. Fix it or leave it blank.');
      return;
    }
    setStatus('submitting');
    setMessage('');
    try {
      const res = await fetch('/api/forms/surveys/year-end-2026', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers,
          name: contact.name,
          email: contact.email,
          company: contact.company,
          cf_turnstile_token: captchaToken,
          company_url: honeypotRef.current?.value || '',
        }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus('error');
        setMessage(result.error || 'Something went wrong. Please try again.');
        return;
      }
      try {
        window.localStorage.removeItem(DRAFT_KEY);
      } catch {
        // Nothing to clean up.
      }
      setStatus('success');
      setMessage(result.message || 'Thank you for your feedback.');
      window.scrollTo({ top: 0 });
    } catch {
      setStatus('error');
      setMessage('Network error. Check your connection and try again. Your answers are saved on this device.');
    }
  }

  const draftAnswered = draft
    ? SECTIONS.filter((s) => isSectionVisible(s, draft.answers || {}))
        .flatMap((s) => s.questions)
        .filter((q) => isAnswered(q, draft.answers || {})).length
    : 0;
  // Drafts from the earlier layout used 'contact' for the final page.
  const resumeTarget =
    draft && (steps.includes(draft.step) ? draft.step : draft.step === 'contact' ? lastStep : steps[0]);
  const nextLabel = (index) => `Next: ${visibleSections.find((s) => s.id === steps[index + 1])?.title}`;

  return (
    <div className={styles.page}>
      <header className={styles.masthead}>
        <div className={styles.mastInner}>
          <a href="/" className={styles.logoLink} aria-label="BERG Collective home">
            <img src="/images/logo-white.png" alt="BERG Collective" width="132" height="61" />
          </a>
          <span className={styles.mastTag}>Year-End Survey · 2026</span>
        </div>
        {status !== 'success' && current === 'intro' && (
          <div className={styles.mastHero}>
            <p className={styles.eyebrow}>Fostering community · Professional development · Economic mobility</p>
            <h1 className={styles.title}>
              2026 <em>Year‑End</em> Survey
            </h1>
            <p className={styles.lede}>
              Your answers shape BERG’s programming for 2027. The questions follow our mission: fostering
              community, professional development and economic mobility.
            </p>
          </div>
        )}
      </header>

      <div ref={topRef} className={styles.anchor} aria-hidden="true" />

      {status === 'success' ? (
        <main className={styles.thanks}>
          <span className={styles.thanksMark} aria-hidden="true">✓</span>
          <h1 className={styles.thanksTitle}>Thank you</h1>
          <p className={styles.thanksBody}>{message}</p>
          <a className={styles.secondaryBtn} href="/">Visit bergcollective.org</a>
        </main>
      ) : current === 'intro' ? (
        <main className={styles.intro}>
          {offerResume && (
            <div className={styles.resume} role="region" aria-label="Resume your survey">
              <div>
                <p className={styles.resumeTitle}>Welcome back</p>
                <p className={styles.resumeBody}>
                  You’ve answered {draftAnswered} question{draftAnswered === 1 ? '' : 's'}
                  {draft?.savedAt ? `, last saved ${savedAgo(draft.savedAt)}` : ''}. Pick up where you left off.
                </p>
              </div>
              <div className={styles.resumeActions}>
                <button type="button" className={styles.primaryBtn} onClick={() => goTo(resumeTarget)}>
                  Continue survey <span aria-hidden="true">→</span>
                </button>
                {confirmRestart ? (
                  <span className={styles.confirm}>
                    Clear your answers?
                    <button type="button" className={styles.linkBtn} onClick={startOver}>Yes, start over</button>
                    <button type="button" className={styles.linkBtn} onClick={() => setConfirmRestart(false)}>Cancel</button>
                  </span>
                ) : (
                  <button type="button" className={styles.linkBtn} onClick={() => setConfirmRestart(true)}>
                    Start over
                  </button>
                )}
              </div>
            </div>
          )}

          <div className={styles.expect}>
            <h2 className={styles.expectTitle}>What to expect</h2>
            <ul className={styles.facts}>
              <li><strong>About {minutesFor(visibleQuestions.length)} minutes</strong> in {steps.length} short steps</li>
              <li><strong>Every question is optional.</strong> Skip anything you like.</li>
              <li><strong>Your progress saves</strong> on this device, so you can come back and finish later.</li>
            </ul>
            <ol className={styles.outline}>
              <li>
                <span className={styles.outlineNum}>1</span>
                <span className={styles.outlineTitle}>About you</span>
                <span className={styles.outlineMeta}>Name, personal email, company · optional</span>
              </li>
              {visibleSections.map((s, i) => (
                <li key={s.id}>
                  <span className={styles.outlineNum}>{i + 2}</span>
                  <span className={styles.outlineTitle}>{s.title}</span>
                  <span className={styles.outlineMeta}>
                    {s.questions.length} question{s.questions.length === 1 ? '' : 's'}
                  </span>
                </li>
              ))}
            </ol>
            {!offerResume && (
              <button type="button" className={styles.primaryBtn} onClick={() => goTo(steps[0])}>
                Start the survey <span aria-hidden="true">→</span>
              </button>
            )}
            {SECTIONS.some((s) => s.showIf) && (
              <p className={styles.note}>ERG leads get one extra short step.</p>
            )}
          </div>
        </main>
      ) : (
        <>
          <div className={styles.progressBar}>
            <div className={styles.progressInner}>
              <div className={styles.progressMeta} aria-live="polite">
                <span className={styles.stepLabel}>
                  Step {stepIndex + 1} of {steps.length}
                  <span className={styles.stepName}> · {section ? section.title : 'About you'}</span>
                </span>
                <span className={styles.progressCount}>
                  {answeredCount} of {visibleQuestions.length} answered
                  {remainingQuestions > 0 && <> · about {minutesFor(remainingQuestions)} min left</>}
                </span>
              </div>
              <ol className={styles.segments} aria-label="Survey steps">
                {steps.map((id, i) => {
                  const sec = visibleSections.find((s) => s.id === id);
                  const qs = sec?.questions || [];
                  const done = qs.length ? qs.filter((q) => isAnswered(q, answers)).length / qs.length : 0;
                  const title = sec ? sec.title : 'About you';
                  const state = i === stepIndex ? 'current' : i < stepIndex ? 'past' : 'future';
                  return (
                    <li key={id} className={styles.segmentItem}>
                      <button
                        type="button"
                        className={`${styles.segment} ${styles[`seg_${state}`]}`}
                        onClick={() => goTo(id)}
                        aria-current={state === 'current' ? 'step' : undefined}
                        aria-label={`Step ${i + 1}: ${title}${qs.length ? `, ${Math.round(done * 100)}% answered` : ''}`}
                        title={title}
                      >
                        <span
                          className={styles.segmentFill}
                          style={{ width: `${state === 'past' ? 100 : Math.max(done, 0) * 100}%` }}
                        />
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <input
              ref={honeypotRef}
              type="text"
              name="hp_berg_check"
              tabIndex={-1}
              autoComplete="off"
              className={styles.honeypot}
              aria-hidden="true"
            />

            {section ? (
              <section key={section.id} className={styles.section} aria-labelledby={`section-${section.id}`}>
                <div className={styles.sectionHead}>
                  <span className={styles.sectionIndex}>{String(stepIndex + 1).padStart(2, '0')}</span>
                  <h2 id={`section-${section.id}`} className={styles.sectionTitle} ref={headingRef} tabIndex={-1}>
                    {section.title}
                  </h2>
                  <span className={styles.sectionMeta}>
                    {section.questions.length} question{section.questions.length === 1 ? '' : 's'}
                  </span>
                </div>
                {section.intro && <p className={styles.sectionIntro}>{section.intro}</p>}
                {section.questions.map((q) => (
                  <Question key={q.id} q={q} answers={answers} setAnswer={setAnswer} />
                ))}
                {current === lastStep && (
                  <>
                    <p className={styles.reviewNote}>
                      You answered <strong>{answeredCount} of {visibleQuestions.length}</strong> questions.
                      {answeredCount < visibleQuestions.length && ' You can go back to any step using the bar above.'}
                    </p>
                    <div className={styles.submitArea}>
                      <Turnstile onVerify={setCaptchaToken} />
                      {status === 'error' && <p className={styles.error} role="alert">{message}</p>}
                      <p className={styles.privacy}>
                        Responses are reviewed only by the BERG Collective team and used to plan our programming.
                      </p>
                    </div>
                  </>
                )}
              </section>
            ) : (
              <section key="about" className={styles.section} aria-labelledby="section-about">
                <div className={styles.sectionHead}>
                  <span className={styles.sectionIndex}>01</span>
                  <h2 id="section-about" className={styles.sectionTitle} ref={headingRef} tabIndex={-1}>
                    About you <em>(optional)</em>
                  </h2>
                </div>
                <p className={styles.sectionIntro}>
                  Tell us who you are. All three are optional, so leave them blank if you’d rather stay
                  anonymous. With your personal email, we can follow up, and you can update your answers later by
                  submitting again with the same email.
                </p>
                <div className={styles.contactGrid}>
                  <label className={styles.field}>
                    <span>Name</span>
                    <input
                      className={styles.input}
                      type="text"
                      autoComplete="name"
                      value={contact.name}
                      onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))}
                    />
                  </label>
                  <label className={styles.field}>
                    <span>Personal email</span>
                    <input
                      className={`${styles.input} ${emailOk ? '' : styles.inputBad}`}
                      type="email"
                      autoComplete="email"
                      value={contact.email}
                      aria-invalid={!emailOk}
                      aria-describedby={emailOk ? 'email-hint' : 'email-error'}
                      onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))}
                    />
                    {emailOk && (
                      <span id="email-hint" className={styles.fieldHint}>
                        Work emails often send us to spam.
                      </span>
                    )}
                    {!emailOk && (
                      <span id="email-error" className={styles.fieldError}>
                        Check this email address, or leave it blank.
                      </span>
                    )}
                  </label>
                  <label className={`${styles.field} ${styles.fieldWide}`}>
                    <span>Company</span>
                    <input
                      className={styles.input}
                      type="text"
                      autoComplete="organization"
                      value={contact.company}
                      onChange={(e) => setContact((c) => ({ ...c, company: e.target.value }))}
                    />
                  </label>
                </div>
              </section>
            )}

            <nav className={styles.stepNav} aria-label="Survey navigation">
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => goTo(stepIndex === 0 ? 'intro' : steps[stepIndex - 1])}
              >
                <span aria-hidden="true">←</span> Back
              </button>
              {current === lastStep ? (
                <button className={styles.primaryBtn} type="submit" disabled={status === 'submitting'}>
                  {status === 'submitting' ? 'Submitting…' : 'Submit survey'}
                </button>
              ) : (
                <button type="button" className={styles.primaryBtn} onClick={() => goTo(steps[stepIndex + 1])}>
                  {nextLabel(stepIndex)} <span aria-hidden="true">→</span>
                </button>
              )}
            </nav>
            {current !== lastStep && (
              <p className={styles.saveNote}>Your answers save automatically. You can leave and come back.</p>
            )}
          </form>
        </>
      )}

      <footer className={styles.footer}>
        <span>BERG Collective</span>
        <span>Fostering community · Professional development · Economic mobility</span>
      </footer>
    </div>
  );
}
