import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import {
  SECTIONS,
  QUESTIONS,
  SURVEY_PATH,
  csvColumns,
  summarize,
} from '../../../shared/surveys/yearEnd2026.js';
import shared from './SurveyResultsPage.module.css';
import styles from './YearEndSurveyResultsPage.module.css';

const PUBLIC_URL = `https://bergcollective.org${SURVEY_PATH}`;
const SCALE_COLORS = ['#d9d3c7', '#b85c38', '#d4af37', '#1f3d2e'];
const QUOTE_PREVIEW = 4;

const q = (id) => QUESTIONS.find((item) => item.id === id);
const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    : '—';

function StatCard({ label, value, sub }) {
  return (
    <div className={shared.statCard}>
      <div className={shared.statLabel}>{label}</div>
      <div className={shared.statValue}>{value}</div>
      {sub && <div className={shared.statSub}>{sub}</div>}
    </div>
  );
}

function Quotes({ items, label }) {
  const [open, setOpen] = useState(false);
  if (!items?.length) return null;
  const shown = open ? items : items.slice(0, QUOTE_PREVIEW);
  return (
    <div className={styles.quotes}>
      {label && <div className={styles.quotesLabel}>{label}</div>}
      {shown.map((item, i) => (
        <blockquote key={`${item.id}-${i}`} className={styles.quote}>
          <p>{item.text}</p>
          <footer>
            {item.name || 'Anonymous'} · {formatDate(item.created_at)}
          </footer>
        </blockquote>
      ))}
      {items.length > QUOTE_PREVIEW && (
        <button type="button" className={styles.linkBtn} onClick={() => setOpen((o) => !o)}>
          {open ? 'Show fewer' : `Show all ${items.length}`}
        </button>
      )}
    </div>
  );
}

function OptionBars({ question, entry }) {
  const options = question.other
    ? [...question.options, { value: 'other', label: 'Other (write-in)' }]
    : question.options;
  const max = Math.max(1, ...Object.values(entry.counts));
  return (
    <div className={styles.bars}>
      {options.map((o) => {
        const n = entry.counts[o.value] || 0;
        const reasons = entry.why?.[o.value];
        return (
          <div key={o.value} className={styles.barItem}>
            <div className={styles.barRow}>
              <span className={styles.barLabel}>{o.label}</span>
              <span className={styles.barTrack} aria-hidden="true">
                <span className={styles.barFill} style={{ width: `${(n / max) * 100}%` }} />
              </span>
              <span className={styles.barValue}>
                {n} <small>{pct(n, entry.answered)}%</small>
              </span>
            </div>
            {reasons?.length > 0 && (
              <details className={styles.reasons}>
                <summary>
                  {reasons.length} reason{reasons.length === 1 ? '' : 's'} given
                </summary>
                <Quotes items={reasons} />
              </details>
            )}
          </div>
        );
      })}
      {entry.otherTexts?.length > 0 && (
        <details className={styles.reasons}>
          <summary>{entry.otherTexts.length} write-in answer{entry.otherTexts.length === 1 ? '' : 's'}</summary>
          <Quotes items={entry.otherTexts} />
        </details>
      )}
    </div>
  );
}

function GridBars({ question, entry }) {
  return (
    <div className={styles.gridResult}>
      <div className={styles.legend}>
        {question.scale.map((s, i) => (
          <span key={s.value}>
            <i style={{ background: SCALE_COLORS[i] }} /> {s.label}
          </span>
        ))}
      </div>
      {question.rows.map((row) => {
        const counts = entry.rows[row.value];
        const total = Object.values(counts).reduce((a, b) => a + b, 0);
        return (
          <div key={row.value} className={styles.stackRow}>
            <span className={styles.stackLabel}>{row.label}</span>
            <span className={styles.stack} role="img" aria-label={question.scale.map((s) => `${s.label}: ${counts[s.value]}`).join(', ')}>
              {total === 0 && <span className={styles.stackEmpty}>No ratings</span>}
              {question.scale.map((s, i) =>
                counts[s.value] ? (
                  <span
                    key={s.value}
                    className={styles.stackSeg}
                    style={{ width: `${(counts[s.value] / total) * 100}%`, background: SCALE_COLORS[i] }}
                    title={`${s.label}: ${counts[s.value]}`}
                  >
                    {counts[s.value]}
                  </span>
                ) : null
              )}
            </span>
            <span className={styles.stackNote}>
              {pct(counts.very || 0, total)}% very valuable
            </span>
          </div>
        );
      })}
    </div>
  );
}

function RankResult({ question, entry }) {
  const items = entry.items
    .slice()
    .sort((a, b) => (a.averagePosition ?? 99) - (b.averagePosition ?? 99));
  return (
    <ol className={styles.rankResult}>
      {items.map((item) => (
        <li key={item.value}>
          <strong>{question.items.find((i) => i.value === item.value)?.label}</strong>
          <span>
            {item.averagePosition != null ? `Average rank ${item.averagePosition.toFixed(1)}` : 'No rankings yet'}
            {' · '}first choice for {item.firstChoice}
          </span>
        </li>
      ))}
    </ol>
  );
}

function QuestionResult({ question, entry }) {
  return (
    <article className={styles.qCard} id={`result-${question.id}`}>
      <header className={styles.qHead}>
        <span className={styles.qNum}>Q{question.number}</span>
        <h3>{question.prompt}</h3>
        <span className={styles.qAnswered}>{entry.answered} answered</span>
      </header>
      {(question.type === 'single' || question.type === 'multi') && <OptionBars question={question} entry={entry} />}
      {question.type === 'grid' && <GridBars question={question} entry={entry} />}
      {question.type === 'rank' && <RankResult question={question} entry={entry} />}
      {question.type === 'text' && (entry.texts.length ? <Quotes items={entry.texts} /> : <p className={styles.none}>No answers yet.</p>)}
      {question.followUp && <Quotes items={entry.followUpTexts} label={question.followUp.label} />}
    </article>
  );
}

function ResponseDetail({ response }) {
  const rows = useMemo(
    () =>
      [['Company', response.company], ...csvColumns().map((c) => [c.header, c.get(response)])].filter(([, v]) => v),
    [response]
  );
  return (
    <dl className={styles.detail}>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function YearEndSurveyResultsPage() {
  const { apiFetch } = useApi();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [view, setView] = useState('summary');
  const [filters, setFilters] = useState({ chapter: '', erg: '', level: '', years: '' });
  const [openId, setOpenId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/forms/surveys/year-end-2026/results');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.responses.filter(
      (r) =>
        (!filters.chapter || r.chapter === filters.chapter) &&
        (!filters.erg || r.erg_lead === filters.erg) &&
        (!filters.level || r.level === filters.level) &&
        (!filters.years || r.years_experience === filters.years)
    );
  }, [data, filters]);

  const summary = useMemo(() => summarize(filtered), [filtered]);

  async function handleExport() {
    setExporting(true);
    try {
      const res = await apiFetch('/api/forms/surveys/year-end-2026/export.csv');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = `berg-year-end-survey-2026-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(`Export failed: ${err.message}`);
    } finally {
      setExporting(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(PUBLIC_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  if (loading && !data) return <p className={shared.stateMsg}>Loading survey results…</p>;
  if (error && !data) return <p className={shared.errorMsg}>Couldn’t load results: {error}</p>;
  if (!data) return null;

  const s = summary.questions;
  const recommend = s.recommend;
  const agree = (recommend.counts.strongly_agree || 0) + (recommend.counts.agree || 0);
  const wins = s.contributed_win;
  const ergLeads = s.erg_lead.counts.yes || 0;
  const filtering = Boolean(filters.chapter || filters.erg || filters.level || filters.years);
  const setFilter = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className={shared.page}>
      <header className={shared.header}>
        <div>
          <h1 className={shared.title}>2026 Year-End Survey</h1>
          <p className={shared.subtitle}>
            Public link: <code className={shared.monoChip}>bergcollective.org{SURVEY_PATH}</code>
          </p>
        </div>
        <div className={shared.headerActions}>
          <button type="button" className={styles.ghostBtn} onClick={copyLink}>
            <span className="material-symbols-outlined" aria-hidden="true">{copied ? 'check' : 'link'}</span>
            {copied ? 'Copied' : 'Copy link'}
          </button>
          <a className={styles.ghostBtn} href={SURVEY_PATH} target="_blank" rel="noreferrer">
            <span className="material-symbols-outlined" aria-hidden="true">open_in_new</span>
            Open survey
          </a>
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting || data.total === 0}
            className={shared.primaryBtn}
          >
            <span className="material-symbols-outlined" aria-hidden="true">download</span>
            {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
        </div>
      </header>

      {error && <p className={shared.errorMsg}>{error}</p>}

      {data.total === 0 ? (
        <div className={shared.empty}>
          <span className="material-symbols-outlined" aria-hidden="true">ballot</span>
          <p>
            No responses yet. Share <code className={shared.monoChip}>{PUBLIC_URL}</code> with the community.
            Results show up here as soon as people submit.
          </p>
        </div>
      ) : (
        <>
          <div className={styles.filters} role="group" aria-label="Filter responses">
            <label>
              <span>Chapter</span>
              <select value={filters.chapter} onChange={setFilter('chapter')}>
                <option value="">All chapters</option>
                {q('chapter').options.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
                <option value="other">Other</option>
              </select>
            </label>
            <label>
              <span>ERG lead</span>
              <select value={filters.erg} onChange={setFilter('erg')}>
                <option value="">Everyone</option>
                <option value="yes">ERG leads</option>
                <option value="no">Not ERG leads</option>
              </select>
            </label>
            <label>
              <span>Level</span>
              <select value={filters.level} onChange={setFilter('level')}>
                <option value="">All levels</option>
                {q('level').options.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Experience</span>
              <select value={filters.years} onChange={setFilter('years')}>
                <option value="">Any experience</option>
                {q('years_experience').options.map((o) => (
                  <option key={o.value} value={o.value}>{o.label} years</option>
                ))}
              </select>
            </label>
            <span className={styles.filterCount}>
              Showing {filtered.length} of {data.total} responses
              {filtering && (
                <button type="button" className={styles.linkBtn} onClick={() => setFilters({ chapter: '', erg: '', level: '', years: '' })}>
                  Clear filters
                </button>
              )}
            </span>
            <button type="button" className={styles.linkBtn} onClick={load} disabled={loading}>
              {loading ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>

          <div className={shared.statRow}>
            <StatCard label="Responses" value={summary.total} sub={`Latest ${formatDate(data.latest)}`} />
            <StatCard
              label="Would recommend BERG"
              value={recommend.answered ? `${pct(agree, recommend.answered)}%` : '—'}
              sub={`Definitely or probably · ${recommend.answered} answered`}
            />
            <StatCard
              label="BERG helped a career win"
              value={wins.answered ? `${pct(wins.counts.yes || 0, wins.answered)}%` : '—'}
              sub={`Role, promotion, raise, client or deal · ${wins.answered} answered`}
            />
            <StatCard label="ERG leads" value={ergLeads} sub={`of ${s.erg_lead.answered} who answered`} />
          </div>

          <div className={styles.tabs} role="tablist" aria-label="Results view">
            {[
              ['summary', 'Summary by question'],
              ['responses', `Individual responses (${filtered.length})`],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={view === id}
                className={view === id ? styles.tabOn : styles.tab}
                onClick={() => setView(id)}
              >
                {label}
              </button>
            ))}
          </div>

          {view === 'summary' ? (
            SECTIONS.map((section) => (
              <section key={section.id} className={shared.section}>
                <h2 className={shared.sectionLabel}>
                  {section.title}
                  {section.showIf && <span className={shared.sectionCount}> (asked of ERG leads only)</span>}
                </h2>
                <div className={styles.qList}>
                  {section.questions.map((question) => (
                    <QuestionResult key={question.id} question={question} entry={s[question.id]} />
                  ))}
                </div>
              </section>
            ))
          ) : (
            <section className={shared.section}>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Submitted</th>
                      <th>Respondent</th>
                      <th>Company</th>
                      <th>Chapter</th>
                      <th>ERG lead</th>
                      <th className={styles.num}>Questions answered</th>
                      <th aria-label="Details" />
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((r) => (
                      <FragmentRow key={r.id} response={r} open={openId === r.id} onToggle={() => setOpenId(openId === r.id ? null : r.id)} />
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <p className={styles.footNote}>
            Also see the <Link to="/admin/surveys/aisummit">AI Summit pulse survey</Link>.
          </p>
        </>
      )}
    </div>
  );
}

function chapterLabel(response) {
  if (response.chapter === 'other') return response.chapter_other ? `Other: ${response.chapter_other}` : 'Other';
  return q('chapter').options.find((o) => o.value === response.chapter)?.label || '';
}

function FragmentRow({ response, open, onToggle }) {
  return (
    <>
      <tr className={open ? styles.rowOpen : undefined}>
        <td>{formatDate(response.created_at)}</td>
        <td>
          {response.name || response.email ? (
            <>
              <strong>{response.name || '—'}</strong>
              {response.email && <span className={styles.email}>{response.email}</span>}
            </>
          ) : (
            <span className={styles.anon}>Anonymous</span>
          )}
        </td>
        <td>{response.company || <span className={styles.anon}>—</span>}</td>
        <td>{chapterLabel(response) || <span className={styles.anon}>—</span>}</td>
        <td>{response.erg_lead === 'yes' ? 'Yes' : response.erg_lead === 'no' ? 'No' : '—'}</td>
        <td className={styles.num}>{response.answered}</td>
        <td className={styles.num}>
          <button type="button" className={styles.linkBtn} onClick={onToggle} aria-expanded={open}>
            {open ? 'Hide answers' : 'View answers'}
          </button>
        </td>
      </tr>
      {open && (
        <tr className={styles.detailRow}>
          <td colSpan={7}>
            <ResponseDetail response={response} />
          </td>
        </tr>
      )}
    </>
  );
}
