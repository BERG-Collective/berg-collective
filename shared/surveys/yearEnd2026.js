// BERG 2026 Year-End Survey — single source of truth.
//
// The public page (src/pages/YearEndSurveyPage), the submit/results/export
// routes (server/routes/forms.js) and the admin results page all read this
// file, so a question changed here changes everywhere at once. Stored answers
// are keyed by question `id`; never rename an id once responses exist, or
// earlier answers stop lining up with the question.

export const SURVEY_FORM_TYPE = 'survey_year_end_2026';
export const SURVEY_PATH = '/survey/2026';
export const SURVEY_TITLE = 'BERG 2026 Year-End Survey';

const EVENTS = [
  { value: 'whitney', label: 'Portraits of Power @ The Whitney Museum', link: 'https://luma.com/bergwhitney2' },
  { value: 'moca_first_fridays', label: 'First Fridays @ MOCA Geffen Contemporary (Los Angeles)', link: 'https://bit.ly/MOCABERG' },
  { value: 'do_the_right_thing', label: 'Do the Right Thing series @ Betterment HQ', link: 'https://luma.com/911vdfwr' },
  { value: 'ai_summit', label: 'Amplified Intelligence Summit @ Squarespace HQ', link: 'https://luma.com/qw6m5bzv' },
  { value: 'summer_mixer', label: 'BERG Summer Mixer @ Harbor', link: 'https://luma.com/bergmixer' },
  { value: 'monomyths', label: 'Monomyths: An Exclusive Tour @ The Southern Guild', link: 'https://luma.com/n5tgmhnp' },
  { value: 'holiday_mixer', label: 'Holiday Mixer and Toy Drive @ Harbor (New York)', link: 'https://luma.com/t4cu29d1' },
  { value: 'holiday_mixer_la', label: 'Holiday Mixer and Toy Drive @ LOST DTLA (Los Angeles)' },
];

const AGREEMENT = [
  { value: 'strongly_agree', label: 'Strongly agree' },
  { value: 'agree', label: 'Agree' },
  { value: 'neutral', label: 'Neutral' },
  { value: 'disagree', label: 'Disagree' },
  { value: 'strongly_disagree', label: 'Strongly disagree' },
];

// Same stored values as AGREEMENT so results stay comparable; labels answer a
// "Will you…?" question instead of an agree/disagree statement.
const LIKELIHOOD = [
  { value: 'strongly_agree', label: 'Definitely' },
  { value: 'agree', label: 'Probably' },
  { value: 'neutral', label: 'Not sure' },
  { value: 'disagree', label: 'Probably not' },
  { value: 'strongly_disagree', label: 'Definitely not' },
];

const VALUE_SCALE = [
  { value: 'not_experienced', label: "Haven't experienced" },
  { value: 'not_valuable', label: 'Not valuable' },
  { value: 'somewhat', label: 'Somewhat valuable' },
  { value: 'very', label: 'Very valuable' },
];

// Question types:
//   single — one option; `other` adds a write-in; `followUp` adds a text box
//   multi  — any number of options (or up to `max`); `why` adds a text box per
//            chosen option; `other` adds a write-in; `followUp` adds a text box
//   text   — open text
//   grid   — one `scale` choice per row
//   rank   — order every item; first is the highest priority
export const SECTIONS = [
  {
    id: 'overall',
    title: 'Overall year',
    questions: [
      {
        id: 'chapter',
        type: 'single',
        prompt: 'Which BERG chapter are you based in?',
        options: [
          { value: 'nyc', label: 'New York' },
          { value: 'la', label: 'Los Angeles' },
        ],
        other: true,
      },
      {
        id: 'erg_lead',
        type: 'single',
        prompt: 'Are you an ERG Lead?',
        options: [
          { value: 'yes', label: 'Yes' },
          { value: 'no', label: 'No' },
        ],
      },
      {
        id: 'recommend',
        type: 'single',
        prompt: 'Will you recommend BERG to a colleague or potential individual member?',
        options: LIKELIHOOD,
      },
      {
        id: 'valuable_events',
        type: 'multi',
        prompt: 'Which events or programs were most valuable to you, and why?',
        options: EVENTS,
        why: 'Why was it valuable?',
        other: true,
      },
      {
        id: 'most_valuable_2026',
        type: 'text',
        prompt: 'What did you find most valuable about being part of BERG in 2026?',
      },
    ],
  },
  {
    id: 'community',
    title: 'Community',
    questions: [
      {
        id: 'new_relationships',
        type: 'single',
        prompt: 'How many new relationships did you form through BERG events this year?',
        options: [
          { value: '0_4', label: '0–4' },
          { value: '5_9', label: '5–9' },
          { value: '10_19', label: '10–19' },
          { value: '20_plus', label: '20+' },
        ],
      },
      {
        id: 'most_connected',
        type: 'multi',
        prompt: 'Which events or activations made you feel most connected to the BERG community?',
        options: [
          ...EVENTS,
          { value: 'communications', label: 'Receiving communications from BERG about upcoming events' },
          { value: 'erg_lead_calls', label: 'Monthly ERG lead calls' },
        ],
        other: true,
      },
      {
        id: 'connect_between',
        type: 'multi',
        prompt: 'What would help you feel more connected to BERG between events?',
        max: 3,
        options: [
          { value: 'newsletters', label: 'Regular communications and newsletters' },
          { value: 'more_erg_calls', label: 'More frequent ERG lead calls' },
          { value: 'interest_groups', label: 'Smaller activations with specific interest groups' },
          { value: 'slack', label: 'A member Slack or group chat' },
          { value: 'directory', label: 'A member directory, searchable by industry or interest' },
          { value: 'coffee_chats', label: 'Monthly 1:1 coffee chat matching' },
          { value: 'calendar', label: 'A shared calendar of upcoming BERG and partner events' },
          { value: 'virtual_meetups', label: "Short virtual meetups for people who can't attend in person" },
        ],
        followUp: { id: 'connect_between_more', label: 'Anything else we could do?' },
      },
    ],
  },
  {
    id: 'professional',
    title: 'Professional development',
    questions: [
      {
        id: 'skill_applied',
        type: 'text',
        prompt: "What's a skill or insight from BERG that you were able to apply at work this year?",
      },
      {
        id: 'formats',
        type: 'multi',
        prompt: 'Which formats do you like most?',
        options: [
          { value: 'talks', label: 'Talks (panels, fireside chats)' },
          { value: 'workshops', label: 'Workshops' },
          { value: 'focus_groups', label: 'Focus groups' },
          { value: 'mentorship', label: '1:1 mentorship or coaching' },
        ],
        other: true,
      },
      {
        id: 'years_experience',
        type: 'single',
        prompt: 'How many years of professional experience do you have?',
        options: [
          { value: 'under_10', label: 'Less than 10' },
          { value: '10_14', label: '10–14' },
          { value: '15_25', label: '15–25' },
          { value: 'over_25', label: 'More than 25' },
        ],
      },
      {
        id: 'level',
        type: 'single',
        prompt: 'Which best describes your current level?',
        options: [
          { value: 'ic', label: 'Individual contributor' },
          { value: 'manager', label: 'Manager' },
          { value: 'director', label: 'Director' },
          { value: 'vp', label: 'VP' },
          { value: 'svp', label: 'SVP' },
          { value: 'c_suite', label: 'C-suite' },
          { value: 'founder', label: 'Founder or business owner' },
          { value: 'independent', label: 'Independent (consultant, advisor, board member)' },
        ],
      },
      {
        id: 'where_now',
        type: 'multi',
        prompt: 'Which best describes where you are right now?',
        options: [
          { value: 'move_up', label: 'I want to move up to the next level (e.g., individual contributor to manager; VP to executive team)' },
          { value: 'bigger_role', label: "I've recently stepped into a bigger role (e.g., leading a team; expanded remit)" },
          { value: 'beyond_job', label: 'I have lots of things going beyond my main job (e.g., ERG leadership, board member, speaker, side projects)' },
          { value: 'transition', label: "I'm navigating a transition (a layoff, voluntary exit or restructure)" },
        ],
        other: true,
      },
      {
        id: 'success_2027',
        type: 'multi',
        prompt: 'What would make 2027 a success for you professionally?',
        options: [
          { value: 'clarity', label: 'Clarity on my next move' },
          { value: 'make_move', label: "Finally making a move I've been putting off" },
          { value: 'make_sense', label: "Making sense of all the things I've got going on" },
        ],
        other: true,
      },
      {
        id: 'career_support',
        type: 'grid',
        prompt: 'How valuable has each of these been in your career?',
        scale: VALUE_SCALE,
        rows: [
          { value: 'mentor', label: 'A mentor', detail: 'Someone more experienced who shares advice from their own path' },
          { value: 'sponsor', label: 'A sponsor', detail: "Someone who advocates for you in rooms you're not in" },
          { value: 'career_coach', label: 'A career coach', detail: 'Someone who helps with job searches, résumés or interviews' },
          { value: 'executive_coach', label: 'An executive coach', detail: 'Someone trained to help you unlock your next level of impact and success' },
          { value: 'workplace_coach', label: 'A workplace coach', detail: 'Someone assigned through an app or benefit your employer provides' },
          { value: 'peer_group', label: 'A peer group', detail: 'People at a similar level who meet regularly to work through challenges' },
        ],
      },
    ],
  },
  {
    id: 'mobility',
    title: 'Economic mobility',
    questions: [
      {
        id: 'contributed_win',
        type: 'single',
        prompt: 'Did a BERG connection or program contribute to a new role, promotion, raise, client or deal this year?',
        options: [
          { value: 'yes', label: 'Yes' },
          { value: 'no', label: 'No' },
        ],
        followUp: { id: 'contributed_win_details', label: 'Details' },
      },
      {
        id: 'biggest_challenge',
        type: 'text',
        prompt: "What is the biggest challenge you're facing in trying to make your next career or financial move?",
      },
      {
        id: 'help_2027',
        type: 'single',
        prompt: 'Which would help you most in 2027?',
        options: [
          { value: 'warm_intros', label: 'Warm intros' },
          { value: 'sponsor_access', label: 'Sponsor access' },
          { value: 'negotiation', label: 'Negotiation support' },
          { value: 'board_investing', label: 'Board and investing education' },
        ],
        other: true,
      },
    ],
  },
  {
    id: 'erg',
    title: 'ERG leaders',
    intro: 'Shown because you lead an ERG.',
    showIf: { question: 'erg_lead', equals: 'yes' },
    questions: [
      {
        id: 'erg_accomplished',
        type: 'text',
        prompt: 'What did BERG help your ERG accomplish that it could not do alone?',
      },
      {
        id: 'erg_investment',
        type: 'text',
        prompt: 'What would justify your company deepening its investment in BERG?',
      },
    ],
  },
  {
    id: 'programming',
    title: '2027 programming',
    questions: [
      {
        id: 'pillar_rank',
        type: 'rank',
        prompt: 'Which pillars should BERG Collective focus most on next year?',
        items: [
          { value: 'community', label: 'Fostering Community' },
          { value: 'professional', label: 'Professional Development' },
          { value: 'mobility', label: 'Economic Mobility' },
        ],
      },
      {
        id: 'stop_doing',
        type: 'text',
        prompt: 'What should we stop doing?',
      },
      {
        id: 'contribute',
        type: 'multi',
        prompt: 'How do you want to contribute?',
        options: [
          { value: 'speak', label: 'Speak' },
          { value: 'host', label: 'Host' },
          { value: 'mentor', label: 'Mentor' },
          { value: 'sponsor', label: 'Sponsor' },
          { value: 'volunteer', label: 'Volunteer' },
        ],
        other: true,
      },
    ],
  },
];

// Number every question in page order (1-based) so the page and the admin
// results always agree on "Question 7".
let counter = 0;
for (const section of SECTIONS) {
  for (const question of section.questions) {
    counter += 1;
    question.number = counter;
  }
}
export const QUESTION_COUNT = counter;
export const QUESTIONS = SECTIONS.flatMap((s) => s.questions.map((q) => ({ ...q, section: s.id })));

export function isSectionVisible(section, answers) {
  if (!section.showIf) return true;
  return answers?.[section.showIf.question] === section.showIf.equals;
}

const TEXT_MAX = 5000;
const SHORT_MAX = 500;
const clipText = (value, max = TEXT_MAX) =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null;

// Turns an untrusted request body into stored answers: keeps only known
// questions and known option values, enforces `max`, and drops the ERG
// section unless the respondent said they lead an ERG.
export function sanitizeAnswers(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const out = {};

  for (const section of SECTIONS) {
    for (const q of section.questions) {
      const value = input[q.id];
      const allowed = new Set((q.options || []).map((o) => o.value));

      if (q.type === 'single') {
        if (allowed.has(value) || (q.other && value === 'other')) out[q.id] = value;
      } else if (q.type === 'multi') {
        const picked = Array.isArray(value)
          ? [...new Set(value.filter((v) => allowed.has(v) || (q.other && v === 'other')))]
          : [];
        const limited = q.max ? picked.slice(0, q.max) : picked;
        if (limited.length) out[q.id] = limited;
        if (q.why && limited.length && input[`${q.id}_why`] && typeof input[`${q.id}_why`] === 'object') {
          const why = {};
          for (const v of limited) {
            const text = clipText(input[`${q.id}_why`][v]);
            if (text) why[v] = text;
          }
          if (Object.keys(why).length) out[`${q.id}_why`] = why;
        }
      } else if (q.type === 'text') {
        const text = clipText(value);
        if (text) out[q.id] = text;
      } else if (q.type === 'grid') {
        const scale = new Set(q.scale.map((s) => s.value));
        const grid = {};
        for (const row of q.rows) {
          if (value && scale.has(value[row.value])) grid[row.value] = value[row.value];
        }
        if (Object.keys(grid).length) out[q.id] = grid;
      } else if (q.type === 'rank') {
        const items = q.items.map((i) => i.value);
        // Only a complete, valid ordering counts; anything else means "not answered".
        if (Array.isArray(value) && value.length === items.length && items.every((i) => value.includes(i))) {
          out[q.id] = value.slice();
        }
      }

      const chose = (v) => out[q.id] === v || (Array.isArray(out[q.id]) && out[q.id].includes(v));
      if (q.other && chose('other')) {
        const text = clipText(input[`${q.id}_other`], SHORT_MAX);
        if (text) out[`${q.id}_other`] = text;
      }
      if (q.followUp) {
        const text = clipText(input[q.followUp.id]);
        if (text) out[q.followUp.id] = text;
      }
    }
  }

  const ergSection = SECTIONS.find((s) => s.id === 'erg');
  if (!isSectionVisible(ergSection, out)) {
    for (const q of ergSection.questions) delete out[q.id];
  }

  return out;
}

const optionLabel = (q, value) =>
  value === 'other' ? 'Other' : (q.options || q.items || []).find((o) => o.value === value)?.label || value;

// Spreadsheet columns, one per answer, with readable values.
export function csvColumns() {
  const columns = [];
  for (const q of QUESTIONS) {
    const head = `Q${q.number}. ${q.prompt}`;
    if (q.type === 'single') {
      columns.push({ header: head, get: (a) => (a[q.id] ? optionLabel(q, a[q.id]) : '') });
    } else if (q.type === 'multi') {
      columns.push({ header: head, get: (a) => (a[q.id] || []).map((v) => optionLabel(q, v)).join('; ') });
      if (q.why) {
        for (const o of q.options) {
          columns.push({ header: `Q${q.number} why: ${o.label}`, get: (a) => a[`${q.id}_why`]?.[o.value] || '' });
        }
        columns.push({ header: `Q${q.number} why: Other`, get: (a) => a[`${q.id}_why`]?.other || '' });
      }
    } else if (q.type === 'text') {
      columns.push({ header: head, get: (a) => a[q.id] || '' });
    } else if (q.type === 'grid') {
      for (const row of q.rows) {
        columns.push({
          header: `Q${q.number}. ${row.label}`,
          get: (a) => q.scale.find((s) => s.value === a[q.id]?.[row.value])?.label || '',
        });
      }
    } else if (q.type === 'rank') {
      columns.push({ header: `${head} (highest first)`, get: (a) => (a[q.id] || []).map((v) => optionLabel(q, v)).join(' > ') });
    }
    if (q.other) columns.push({ header: `Q${q.number} other (write-in)`, get: (a) => a[`${q.id}_other`] || '' });
    if (q.followUp) columns.push({ header: `Q${q.number} ${q.followUp.label}`, get: (a) => a[q.followUp.id] || '' });
  }
  return columns;
}

// Totals for the admin page. `responses` are stored answer objects, each with
// `id`, `created_at` and optional `name`.
export function summarize(responses) {
  const byQuestion = {};
  const quote = (r, text) => ({ id: r.id, text, created_at: r.created_at, name: r.name || null });

  for (const q of QUESTIONS) {
    const answered = responses.filter((r) => r[q.id] != null);
    const entry = { answered: answered.length };

    if (q.type === 'single' || q.type === 'multi') {
      const counts = Object.fromEntries((q.options || []).map((o) => [o.value, 0]));
      if (q.other) counts.other = 0;
      for (const r of answered) {
        for (const v of [].concat(r[q.id])) if (v in counts) counts[v] += 1;
      }
      entry.counts = counts;
      if (q.other) entry.otherTexts = responses.filter((r) => r[`${q.id}_other`]).map((r) => quote(r, r[`${q.id}_other`]));
      if (q.why) {
        entry.why = {};
        for (const r of responses) {
          for (const [v, text] of Object.entries(r[`${q.id}_why`] || {})) {
            (entry.why[v] ||= []).push(quote(r, text));
          }
        }
      }
    } else if (q.type === 'text') {
      entry.texts = answered.map((r) => quote(r, r[q.id]));
    } else if (q.type === 'grid') {
      entry.rows = {};
      for (const row of q.rows) {
        const counts = Object.fromEntries(q.scale.map((s) => [s.value, 0]));
        for (const r of answered) {
          const v = r[q.id]?.[row.value];
          if (v in counts) counts[v] += 1;
        }
        entry.rows[row.value] = counts;
      }
    } else if (q.type === 'rank') {
      entry.items = q.items.map((item) => {
        const positions = answered.map((r) => r[q.id].indexOf(item.value) + 1).filter((p) => p > 0);
        return {
          value: item.value,
          firstChoice: positions.filter((p) => p === 1).length,
          averagePosition: positions.length ? positions.reduce((a, b) => a + b, 0) / positions.length : null,
        };
      });
    }
    if (q.followUp) {
      entry.followUpTexts = responses.filter((r) => r[q.followUp.id]).map((r) => quote(r, r[q.followUp.id]));
    }
    byQuestion[q.id] = entry;
  }

  return { total: responses.length, questions: byQuestion };
}
