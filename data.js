/* =====================================================================
 * data.js — FICTIONAL sample data for the First Jet Airways HR prototype
 * ---------------------------------------------------------------------
 * Every person, figure and note in this file is invented for
 * demonstration. Do NOT add real personal data to this file.
 * Dates are calculated relative to "today" so the demo always looks current.
 * ===================================================================== */
(function () {
  'use strict';

  const DAY = 24 * 60 * 60 * 1000;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  /** ISO date (yyyy-mm-dd) n days from today (negative = past). */
  const isoDays = (n) => new Date(today.getTime() + n * DAY).toISOString().slice(0, 10);
  /** ISO timestamp n hours before now. */
  const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000).toISOString();

  /* ---------- Locations ---------- */
  const locations = {
    hub: 'Hub – Main Terminal',
    north: 'North Regional Base',
    south: 'South Regional Base'
  };

  /* ---------- Roles and requirements ---------- */
  const roles = {
    cabin: {
      id: 'cabin',
      title: 'Cabin Crew',
      openings: 20,
      filled: 8,
      requirements: [
        'Customer-facing service experience (1+ year)',
        'Pass the 25 m swim assessment',
        'Fluent English; a second language is an advantage',
        'Calm, safety-first approach under pressure',
        'Able to work rostered shifts, including overnight stays'
      ],
      genericQuestion: 'Tell us about a time you had to put safety ahead of keeping a customer happy. What did you do?'
    },
    ground: {
      id: 'ground',
      title: 'Ground Operations Agent',
      openings: 10,
      filled: 5,
      requirements: [
        'Experience in time-critical operations or logistics',
        'Safety mindset and willingness to report hazards',
        'Clear verbal coordination (radio, team briefings)',
        'Available for 24/7 shift rotation'
      ],
      genericQuestion: 'Walk us through how you would keep a 45-minute aircraft turnaround on time when the baggage team is short-staffed.'
    },
    csa: {
      id: 'csa',
      title: 'Customer Service Agent',
      openings: 8,
      filled: 5,
      requirements: [
        'Contact-centre or counter service experience',
        'Empathetic, structured problem-solving',
        'Able to learn reservation / departure-control systems',
        'Flexible for early-morning counter shifts'
      ],
      genericQuestion: 'A family has missed their connection and the next flight is full. How would you handle the conversation?'
    },
    ramp: {
      id: 'ramp',
      title: 'Airport Ramp Staff',
      openings: 12,
      filled: 6,
      requirements: [
        'Safe driving record; obtain airside driving permit',
        'Trained in or willing to learn safe manual handling',
        'Comfortable with outdoor, physical work',
        'Available for weekend rotation'
      ],
      genericQuestion: 'What checks would you carry out before driving a baggage tug near an aircraft?'
    }
  };

  /* ---------- Evidence pools ----------
   * Each item is a fictional CV excerpt, screening note or interview note.
   * type: 'strength' or 'gap'. claim: what the (simulated) AI says.
   * q: suggested interview question used when the item is a gap.        */
  const evidencePool = {
    cabin: [
      { type: 'strength', source: 'CV', quote: '3 years as front-of-house supervisor at a 120-seat hotel restaurant, handling guest complaints.', claim: 'Strong customer-service track record in a hospitality setting' },
      { type: 'strength', source: 'CV', quote: 'Certified in first aid and CPR (valid to 2027).', claim: 'Holds a current first-aid / CPR certificate' },
      { type: 'strength', source: 'Interview note', quote: 'Described calmly de-escalating an intoxicated guest and calling security per procedure.', claim: 'Shows composure and follows procedure under pressure' },
      { type: 'strength', source: 'CV', quote: 'Languages: English, Malay, conversational Mandarin.', claim: 'Multilingual, which suits a diverse passenger base' },
      { type: 'gap', source: 'CV', quote: 'No shift-work or overnight roster experience listed.', claim: 'No evidence yet of rostered or irregular shift work', q: 'Our rosters include early starts, late finishes and overnight stays. How would you plan around them?' },
      { type: 'gap', source: 'Screening note', quote: 'Swim assessment not yet booked.', claim: 'Swim requirement not yet verified', q: 'Are you able to complete the 25 m swim assessment in the next two weeks?' },
      { type: 'strength', source: 'Interview note', quote: 'Gave a clear, structured example of teamwork during a sold-out event shift.', claim: 'Communicates clearly and works well in a team' },
      { type: 'gap', source: 'CV', quote: 'Most recent two roles were 8 and 10 months long.', claim: 'Short recent tenures, which are worth exploring (not a negative on their own)', q: 'What are you looking for in your next role, and what would make it a long-term fit for you?' }
    ],
    ground: [
      { type: 'strength', source: 'CV', quote: '2 years as warehouse logistics coordinator managing daily dispatch schedules.', claim: 'Experience coordinating time-critical logistics' },
      { type: 'strength', source: 'CV', quote: 'Forklift licence; Workplace Safety & Health certificate (2024).', claim: 'Holds relevant safety and equipment certificates' },
      { type: 'strength', source: 'Interview note', quote: 'Explained how they prioritised when three delivery trucks arrived at once.', claim: 'Prioritises well under time pressure' },
      { type: 'gap', source: 'CV', quote: 'No airside or aviation experience listed.', claim: 'No aviation or airside experience yet', q: 'How would you get up to speed on airside safety rules and turnaround procedures?' },
      { type: 'strength', source: 'CV', quote: 'Uses scheduling and inventory software daily (SAP, Excel).', claim: 'Comfortable with operational systems' },
      { type: 'gap', source: 'Screening note', quote: 'Indicated limited availability for weekday night shifts.', claim: 'Night-shift availability may be limited', q: 'Ground operations run 24/7. Which shift patterns could you commit to?' },
      { type: 'strength', source: 'Interview note', quote: 'Described reporting a near-miss and proposing a fix that was adopted.', claim: 'Shows a positive safety-reporting attitude' },
      { type: 'gap', source: 'CV', quote: 'Communication examples are mainly written reports.', claim: 'Little evidence yet of radio or verbal team coordination', q: 'Tell us about a time you coordinated a team verbally in a noisy or fast-moving setting.' }
    ],
    csa: [
      { type: 'strength', source: 'CV', quote: '18 months in a telco contact centre; average customer satisfaction 4.6 / 5.', claim: 'Proven contact-centre performance' },
      { type: 'strength', source: 'Interview note', quote: 'Walked through rebooking a frustrated customer step by step.', claim: 'Structured, empathetic problem-solving' },
      { type: 'strength', source: 'CV', quote: 'Languages: English and Tamil; basic Japanese.', claim: 'Language skills that suit a diverse customer base' },
      { type: 'gap', source: 'CV', quote: 'No airline reservation or departure-control system experience.', claim: 'No reservation-system experience yet', q: 'How have you learned a new booking or CRM system quickly in the past?' },
      { type: 'strength', source: 'CV', quote: 'Handled refunds and service-recovery vouchers within policy limits.', claim: 'Applies policy consistently in service recovery' },
      { type: 'gap', source: 'Screening note', quote: 'Stated a preference for weekday daytime shifts.', claim: 'Availability may not match early counter rosters', q: 'Our airport counters open at 4 a.m. How flexible could you be with early shifts?' },
      { type: 'strength', source: 'Interview note', quote: 'Stayed calm and accurate in a missed-connection role-play.', claim: 'Stays accurate under customer pressure' },
      { type: 'gap', source: 'CV', quote: 'Experience is phone-based; no face-to-face service roles listed.', claim: 'Mostly phone-based service experience', q: 'How would you adapt your approach for face-to-face service at a busy check-in counter?' }
    ],
    ramp: [
      { type: 'strength', source: 'CV', quote: '4 years as a delivery driver with a clean driving record.', claim: 'Safe driving record, relevant to airside vehicles' },
      { type: 'strength', source: 'CV', quote: 'Completed manual-handling training in 2025.', claim: 'Trained in safe manual handling' },
      { type: 'strength', source: 'Interview note', quote: 'Described always doing a walk-round check before starting a vehicle.', claim: 'Follows pre-task safety checks' },
      { type: 'gap', source: 'Screening note', quote: 'Does not yet hold an airside driving permit.', claim: 'Airside driving permit still required', q: 'Would you be willing to complete airside driving training and assessment before your start date?' },
      { type: 'strength', source: 'CV', quote: 'Worked outdoors year-round in a construction support role.', claim: 'Comfortable with outdoor, physical work' },
      { type: 'gap', source: 'CV', quote: 'No baggage or cargo handling experience listed.', claim: 'No baggage-handling experience yet', q: 'How would you make sure bags are loaded into the correct hold under time pressure?' },
      { type: 'strength', source: 'Interview note', quote: 'Gave examples of helping new team members learn routines.', claim: 'Supports colleagues and helps others learn' },
      { type: 'gap', source: 'Screening note', quote: 'Weekend availability not yet confirmed.', claim: 'Weekend availability unconfirmed', q: 'Ramp teams work weekends on rotation. Could you commit to that?' }
    ]
  };

  /* ---------- Candidates (30, fictional) ----------
   * c(id, name, role, location, stage, evidence indexes, years experience,
   *   days since applied, days in current stage, extra fields)          */
  const c = (id, name, role, loc, stage, ev, exp, appliedAgo, inStage, extra = {}) =>
    Object.assign({ id, name, role, location: loc, stage, ev, experienceYears: exp,
      appliedOn: isoDays(-appliedAgo), daysInStage: inStage }, extra);

  const candidates = [
    // Cabin Crew (12)
    c('C001', 'Aisha Rahman',   'cabin', 'hub',   'Onboarding', [0, 1, 2, 4], 3, 38, 6,  { timeToHire: 26 }),
    c('C002', 'Daniel Tan',     'cabin', 'hub',   'Onboarding', [3, 6, 5],    2, 41, 5,  { timeToHire: 31 }),
    c('C003', 'Priya Nair',     'cabin', 'north', 'Offer',      [0, 2, 3, 7], 4, 27, 3,  { timeToHire: 24 }),
    c('C004', 'Marcus Lim',     'cabin', 'hub',   'Interview',  [1, 6, 4],    1, 19, 4,  { interviewDate: isoDays(2) }),
    c('C005', 'Sofia Mendes',   'cabin', 'south', 'Interview',  [0, 3, 5],    2, 21, 6,  { interviewDate: isoDays(3) }),
    c('C006', 'Hannah Ong',     'cabin', 'hub',   'Screening',  [0, 4, 7],    1, 14, 12),
    c('C007', 'Ravi Kumar',     'cabin', 'north', 'Screening',  [3, 1, 5],    2, 12, 9),
    c('C008', 'Mei Ling Chua',  'cabin', 'hub',   'Applied',    [0, 6, 4],    3, 6,  6),
    c('C009', 'Joshua Lee',     'cabin', 'south', 'Applied',    [2, 1, 7],    1, 4,  4),
    c('C010', 'Nur Hidayah',    'cabin', 'hub',   'Applied',    [3, 0, 5],    2, 3,  3),
    c('C011', 'Ethan Wong',     'cabin', 'north', 'Applied',    [6, 1, 4],    1, 2,  2),
    c('C012', 'Grace Teo',      'cabin', 'hub',   'Interview',  [0, 2, 6, 5], 5, 23, 5,  { interviewDate: isoDays(1) }),
    // Ground Operations (6)
    c('C013', 'Farid Ismail',   'ground', 'hub',   'Onboarding', [0, 1, 3],   2, 36, 7,  { timeToHire: 28 }),
    c('C014', 'Kelvin Goh',     'ground', 'south', 'Offer',      [2, 4, 5],   3, 33, 2,  { timeToHire: 33 }),
    c('C015', 'Lakshmi Pillai', 'ground', 'hub',   'Interview',  [0, 6, 7],   4, 18, 3,  { interviewDate: isoDays(4) }),
    c('C016', 'Bryan Ho',       'ground', 'north', 'Screening',  [1, 4, 3],   1, 16, 13),
    c('C017', 'Siti Aminah',    'ground', 'hub',   'Applied',    [2, 6, 5],   2, 5,  5),
    c('C018', 'Jun Hao Lim',    'ground', 'south', 'Applied',    [0, 4, 7],   3, 7,  7),
    // Customer Service (6)
    c('C019', 'Clara Yeo',      'csa', 'hub',   'Onboarding', [0, 1, 3],     2, 30, 8,  { timeToHire: 22 }),
    c('C020', 'Arjun Menon',    'csa', 'hub',   'Offer',      [2, 4, 5],     3, 25, 2,  { timeToHire: 27 }),
    c('C021', 'Fatimah Zahra',  'csa', 'north', 'Interview',  [0, 6, 7],     2, 17, 4,  { interviewDate: isoDays(2) }),
    c('C022', 'Ryan Chen',      'csa', 'hub',   'Screening',  [1, 2, 3],     1, 11, 8),
    c('C023', 'Amelia Koh',     'csa', 'south', 'Screening',  [4, 6, 5],     2, 13, 11),
    c('C024', 'Vikram Singh',   'csa', 'hub',   'Applied',    [0, 2, 7],     4, 3,  3),
    // Ramp (6)
    c('C025', 'Zul Hakim',      'ramp', 'hub',   'Onboarding', [0, 1, 3],    4, 37, 6,  { timeToHire: 30 }),
    c('C026', 'Tommy Ng',       'ramp', 'south', 'Interview',  [2, 4, 5],    2, 20, 5,  { interviewDate: isoDays(5) }),
    c('C027', 'Wei Jie Tan',    'ramp', 'hub',   'Screening',  [0, 6, 7],    3, 15, 10),
    c('C028', 'Rizwan Ali',     'ramp', 'north', 'Screening',  [1, 4, 3],    1, 10, 7),
    c('C029', 'Samuel Koh',     'ramp', 'hub',   'Applied',    [2, 6, 5],    2, 4,  4),
    c('C030', 'Jasmine Low',    'ramp', 'south', 'Applied',    [0, 4, 7],    5, 1,  1)
  ];

  /* ---------- Onboarding / training readiness ---------- */
  const commonTraining = ['Company induction', 'Safety Management System awareness', 'Aviation security awareness', 'Data protection basics'];
  const trainingByRole = {
    cabin:  commonTraining.concat(['Initial safety & emergency procedures (SEP)', 'Aviation first aid', 'Dangerous goods awareness']),
    ground: commonTraining.concat(['Airside safety', 'Turnaround coordination', 'Dangerous goods awareness']),
    csa:    commonTraining.concat(['Departure control system', 'Customer service & accessibility']),
    ramp:   commonTraining.concat(['Airside safety', 'Manual handling refresher', 'Aircraft marshalling basics'])
  };

  // trainingDone = number of modules completed (in list order).
  // cert status: 'Issued' | 'In progress' | 'Pending' | 'Not started'
  const newHires = [
    { cid: 'C001', startDate: isoDays(12), trainingDone: 6, certs: { 'Cabin crew attestation': 'In progress', 'Airport ID pass': 'Issued' }, backgroundCheck: 'Cleared' },
    { cid: 'C002', startDate: isoDays(12), trainingDone: 3, certs: { 'Cabin crew attestation': 'Not started', 'Airport ID pass': 'Pending' }, backgroundCheck: 'Pending' },
    { cid: 'C013', startDate: isoDays(19), trainingDone: 6, certs: { 'Airside driving permit': 'Issued', 'Airport ID pass': 'Issued' }, backgroundCheck: 'Cleared' },
    { cid: 'C019', startDate: isoDays(26), trainingDone: 6, certs: { 'Airport ID pass': 'Issued' }, backgroundCheck: 'Cleared' },
    { cid: 'C025', startDate: isoDays(19), trainingDone: 4, certs: { 'Airside driving permit': 'In progress', 'Airport ID pass': 'Issued' }, backgroundCheck: 'Cleared' }
  ];

  /* ---------- Governance: seeded audit log ---------- */
  const auditSeed = [
    { ts: hoursAgo(2),  role: 'HR Business Partner', type: 'Human decision',    subject: 'C003', action: 'Offer approved', detail: 'Offer issued after panel interview; AI summary reviewed and approved.' },
    { ts: hoursAgo(5),  role: 'Hiring Manager',      type: 'Override',          subject: 'C012', action: 'AI summary edited', detail: 'Removed a gap about tenure; interview showed a 3-year role that was missing from the parsed CV.' },
    { ts: hoursAgo(9),  role: 'System (AI)',         type: 'AI recommendation', subject: 'C012', action: 'Summary generated', detail: 'Simulated model v0. 4 strengths, 1 gap, 2 questions, all with evidence links.' },
    { ts: hoursAgo(22), role: 'Hiring Manager',      type: 'Human decision',    subject: 'C004', action: 'Moved Screening → Interview', detail: 'Meets service and teamwork criteria.' },
    { ts: hoursAgo(26), role: 'Hiring Manager',      type: 'Override',          subject: 'C016', action: 'AI suggestion rejected', detail: 'The summary said "no safety certificate", but the certificate was in an attachment the parser missed.' },
    { ts: hoursAgo(30), role: 'System (AI)',         type: 'AI recommendation', subject: 'C016', action: 'Summary generated', detail: 'Simulated model v0.' },
    { ts: hoursAgo(48), role: 'HR Business Partner', type: 'Human decision',    subject: 'Fairness review', action: 'Weekly fairness check completed', detail: 'Age band 35+ shortlisting ratio below 0.8. Screening questions sent for review.' },
    { ts: hoursAgo(72), role: 'Applicant',           type: 'Applicant request', subject: 'C007', action: 'Human review requested', detail: 'Applicant asked for a person to review their screening outcome.' }
  ];

  /* ---------- Governance: fairness sample (aggregate, fictional) ----------
   * In production, equality data must be voluntary, self-declared and kept
   * separate from the screening workflow. Shown here as aggregates only.  */
  const fairness = {
    period: 'Last 30 days (sample)',
    stage: 'Applied → Shortlisted for interview',
    dimensions: [
      { name: 'Gender (self-declared)', groups: [
        { label: 'Women', applicants: 64, shortlisted: 30 },
        { label: 'Men', applicants: 52, shortlisted: 26 },
        { label: 'Prefer not to say', applicants: 9, shortlisted: 4 }
      ] },
      { name: 'Age band', groups: [
        { label: '18–24', applicants: 48, shortlisted: 21 },
        { label: '25–34', applicants: 51, shortlisted: 26 },
        { label: '35+', applicants: 26, shortlisted: 10 }
      ] }
    ]
  };

  /* Human review outcomes of past AI summaries (sample baseline). */
  const aiAccuracyBaseline = { reviewed: 48, approved: 41, edited: 5, rejected: 2 };

  window.HR_DATA = {
    meta: {
      airline: 'First Jet Airways',
      launchMilestone: isoDays(28),
      launchLabel: 'Launch-readiness milestone',
      targetTimeToHire: 30
    },
    locations, roles, evidencePool, candidates, trainingByRole, newHires,
    auditSeed, fairness, aiAccuracyBaseline,
    demoApplicants: ['C009', 'C022', 'C021', 'C020']
  };
})();
