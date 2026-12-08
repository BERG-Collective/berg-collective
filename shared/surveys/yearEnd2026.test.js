import test from 'node:test';
import assert from 'node:assert/strict';
import {
  QUESTIONS,
  QUESTION_COUNT,
  SECTIONS,
  csvColumns,
  sanitizeAnswers,
  summarize,
} from './yearEnd2026.js';

test('every question has a unique id and a page-order number', () => {
  const ids = QUESTIONS.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(QUESTION_COUNT, 22);
  assert.deepEqual(QUESTIONS.map((q) => q.number), Array.from({ length: 22 }, (_, i) => i + 1));
  const followUps = QUESTIONS.filter((q) => q.followUp).map((q) => q.followUp.id);
  for (const id of followUps) assert.ok(!ids.includes(id), `follow-up id ${id} collides with a question`);
});

test('sanitizeAnswers keeps only known questions and options', () => {
  const out = sanitizeAnswers({
    erg_lead: 'no',
    recommend: 'love_it', // not an option
    valuable_events: ['whitney', 'made_up', 'other', 'whitney'],
    valuable_events_why: { whitney: '  Great art  ', made_up: 'nope', holiday_mixer: 'not picked' },
    valuable_events_other: 'Book club',
    unknown_question: 'drop me',
    most_valuable_2026: '   ',
    career_support: { mentor: 'very', sponsor: 'bogus', not_a_row: 'very' },
  });
  assert.equal(out.erg_lead, 'no');
  assert.equal(out.recommend, undefined);
  assert.deepEqual(out.valuable_events, ['whitney', 'other']);
  assert.deepEqual(out.valuable_events_why, { whitney: 'Great art' });
  assert.equal(out.valuable_events_other, 'Book club');
  assert.equal(out.unknown_question, undefined);
  assert.equal(out.most_valuable_2026, undefined);
  assert.deepEqual(out.career_support, { mentor: 'very' });
});

test('sanitizeAnswers enforces "select up to three"', () => {
  const out = sanitizeAnswers({ connect_between: ['newsletters', 'slack', 'directory', 'calendar'] });
  assert.deepEqual(out.connect_between, ['newsletters', 'slack', 'directory']);
});

test('write-ins are kept only when Other is chosen', () => {
  const out = sanitizeAnswers({ help_2027: 'warm_intros', help_2027_other: 'ignored', formats: ['talks'], formats_other: 'x' });
  assert.equal(out.help_2027_other, undefined);
  assert.equal(out.formats_other, undefined);
});

test('ERG leader answers are dropped unless the respondent leads an ERG', () => {
  const notLead = sanitizeAnswers({ erg_lead: 'no', erg_accomplished: 'Something' });
  assert.equal(notLead.erg_accomplished, undefined);
  const lead = sanitizeAnswers({ erg_lead: 'yes', erg_accomplished: 'Joint programming' });
  assert.equal(lead.erg_accomplished, 'Joint programming');
});

test('a ranking counts only when it is a complete ordering', () => {
  assert.deepEqual(sanitizeAnswers({ pillar_rank: ['mobility', 'community', 'professional'] }).pillar_rank, [
    'mobility',
    'community',
    'professional',
  ]);
  assert.equal(sanitizeAnswers({ pillar_rank: ['mobility', 'community'] }).pillar_rank, undefined);
  assert.equal(sanitizeAnswers({ pillar_rank: ['mobility', 'mobility', 'community'] }).pillar_rank, undefined);
});

test('summarize totals choices, grids and rankings', () => {
  const responses = [
    { id: 1, created_at: '2026-12-08', erg_lead: 'yes', recommend: 'agree', connect_between: ['slack'], pillar_rank: ['mobility', 'community', 'professional'], career_support: { mentor: 'very' } },
    { id: 2, created_at: '2026-12-08', erg_lead: 'no', recommend: 'agree', connect_between: ['slack', 'directory'], pillar_rank: ['community', 'mobility', 'professional'], stop_doing: 'Late starts', name: 'Jo' },
  ];
  const { total, questions } = summarize(responses);
  assert.equal(total, 2);
  assert.equal(questions.recommend.counts.agree, 2);
  assert.equal(questions.connect_between.counts.slack, 2);
  assert.equal(questions.connect_between.counts.directory, 1);
  assert.equal(questions.career_support.rows.mentor.very, 1);
  const mobility = questions.pillar_rank.items.find((i) => i.value === 'mobility');
  assert.equal(mobility.averagePosition, 1.5);
  assert.equal(mobility.firstChoice, 1);
  assert.deepEqual(questions.stop_doing.texts.map((t) => [t.text, t.name]), [['Late starts', 'Jo']]);
});

test('CSV columns turn stored values into readable labels', () => {
  const columns = csvColumns();
  const row = { recommend: 'strongly_agree', pillar_rank: ['mobility', 'community', 'professional'], career_support: { sponsor: 'somewhat' } };
  const get = (prefix) => columns.find((c) => c.header.startsWith(prefix)).get(row);
  assert.equal(get('Q2.'), 'Strongly agree');
  assert.equal(get('Q20.'), 'Economic Mobility > Fostering Community > Professional Development');
  assert.equal(get('Q14. A sponsor'), 'Somewhat valuable');
  assert.ok(SECTIONS.length >= 6);
});
