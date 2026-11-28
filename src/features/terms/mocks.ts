/**
 * Offline fallbacks for every Base44 call. They mirror the records in the Base44 portal
 * (Employer A/B, four opportunities) plus Employer C so the priority re-ranking is visible offline.
 * No real company names, no invented pay figures (pay stays "[placeholder]").
 */
import type { OpportunityRecord, PitchRecord } from './types';

export const MOCK_PITCHES: PitchRecord[] = [
  {
    id: 'mock-pitch-a',
    candidateCode: 'A27',
    employerAlias: 'Employer A',
    roleTitle: 'QA Automation Engineer',
    whyItFits:
      "She has built and maintained automated test suites in Java against REST APIs, and her mentoring shows up in how she reviews other people's test design. The break is not part of how we assess this role.",
    termsResponses: [
      { term: 'Hybrid, 3 days a week', howWeMeetIt: 'Three days a week in the office, Tuesday to Thursday, from the first week.' },
      { term: 'Part-time for the first 3 months', howWeMeetIt: '24 hours a week for the first three months, then we review the pattern together and she decides if she wants more.' },
      { term: 'Learning budget', howWeMeetIt: 'A learning budget held for her first year, to spend on any course she chooses.' },
      { term: 'Mentor in the first 90 days', howWeMeetIt: 'A named senior QA lead as mentor, with a standing weekly hour for the first 90 days.' },
      { term: 'Flexible hours around school pickup', howWeMeetIt: 'Core hours are 10am to 3pm and the rest of the day flexes around school pickup.' },
    ],
    matchedTermsCount: 5,
    pitchCoachScore: 88,
    status: 'pending',
    createdAt: '2026-11-24T14:10:00.000Z',
  },
  {
    id: 'mock-pitch-b',
    candidateCode: 'A27',
    employerAlias: 'Employer B',
    roleTitle: 'Technical Business Analyst',
    whyItFits:
      'Her analyst background and stakeholder work fit the role. We are a flexible team and would like to hear how she would approach the first few months.',
    termsResponses: [
      { term: 'Hybrid, 3 days a week', howWeMeetIt: 'We can offer a hybrid pattern and are open to discussing which days work.' },
      { term: 'Part-time for the first 3 months', howWeMeetIt: 'Part-time is possible in principle.' },
      { term: 'Learning budget', howWeMeetIt: 'Learning is supported through our usual channels.' },
      { term: 'Mentor in the first 90 days', howWeMeetIt: 'There is mentoring available for new joiners.' },
      { term: 'Flexible hours around school pickup', howWeMeetIt: 'We are flexible on hours.' },
    ],
    matchedTermsCount: 5,
    pitchCoachScore: 58,
    status: 'pending',
    createdAt: '2026-11-26T09:45:00.000Z',
  },
  {
    id: 'mock-pitch-c',
    candidateCode: 'A27',
    employerAlias: 'Employer C',
    roleTitle: 'Engineering Project Coordinator',
    whyItFits:
      "Running the PTA budget and a kids' coding club is real coordination and delivery experience. The pay range for this role is [placeholder], shared in full before any interview.",
    termsResponses: [
      { term: 'Hybrid, 3 days a week', howWeMeetIt: 'Hybrid, with office days agreed with her team.' },
      { term: 'Learning budget', howWeMeetIt: 'A yearly learning budget plus paid time for one course each quarter.' },
      { term: 'Mentor in the first 90 days', howWeMeetIt: 'A buddy from the delivery team for the first 90 days.' },
    ],
    matchedTermsCount: 3,
    pitchCoachScore: 74,
    status: 'pending',
    createdAt: '2026-11-27T11:00:00.000Z',
  },
];

export const MOCK_OPPORTUNITIES: OpportunityRecord[] = [
  {
    id: 'mock-opp-returnship',
    type: 'Returnship',
    title: '[Returnship program name]',
    whyYouMatch: 'A structured return-to-work program for engineers and analysts coming back from a career break, with a paid ramp-up period.',
    deadline: '2027-02-28',
    sourceUrl: 'https://example.com/returnships',
    verifiedDate: '2026-11-20',
    active: true,
  },
  {
    id: 'mock-opp-training',
    type: 'Training',
    title: '[Training course name]',
    whyYouMatch: 'Part-time evening training in test automation and API testing, built for people returning after time away.',
    deadline: '2027-01-15',
    sourceUrl: 'https://example.com/training',
    verifiedDate: '2026-11-18',
    active: true,
  },
  {
    id: 'mock-opp-event',
    type: 'Event',
    title: '[Hiring event name]',
    whyYouMatch: 'An employer meet-and-greet for returners, with conversations instead of interviews.',
    deadline: '2026-12-12',
    sourceUrl: 'https://example.com/events',
    verifiedDate: '2026-11-22',
    active: true,
  },
  {
    id: 'mock-opp-grant',
    type: 'Grant',
    title: '[Training grant name]',
    whyYouMatch: 'A training grant that covers course fees and childcare hours for the duration of the program.',
    deadline: '2027-03-31',
    sourceUrl: 'https://example.com/grants',
    verifiedDate: '2026-11-24',
    active: true,
  },
];
