import { matchCandidateFounder } from './matching.mjs';

function listValues(value) {
  return String(value || '').split(/[,;\n]+/).map((item) => item.trim()).filter(Boolean);
}

function withArticle(role) {
  const value = String(role || '').trim();
  if (!value) return '';
  if (/^(a|an|the)\s/i.test(value)) return value[0].toLowerCase() + value.slice(1);
  const normalized = /^[A-Z]{2,}\b/.test(value) ? value : value[0].toLowerCase() + value.slice(1);
  const article = /^(?:[aeiou]|m(?:ba|sc|s|a)\b)/i.test(value) ? 'an' : 'a';
  return `${article} ${normalized}`;
}

function candidateReason(profile, match, startup) {
  const projectSignal = match.signals.find((item) => item.key === 'experienceAndProjects');
  const project = String(profile.project || '').trim().replace(/\s+/g, ' ');
  const projectTerms = projectSignal?.matches.filter((term) => hasTerm(project, term)) || [];
  if (projectTerms.length && project) {
    const terms = projectTerms.map(prettyTerm).join(' and ');
    return `My project includes work on ${terms}, which got me curious about ${startup.company || 'your work'}.`;
  }
  const experience = String(profile.experience || '').trim();
  const experienceTerms = projectSignal?.matches.filter((term) => hasTerm(experience, term)) || [];
  if (experienceTerms.length && experience) {
    const detail = experience[0].toLocaleLowerCase() + experience.slice(1);
    return `I’ve worked on ${detail}, and I’m curious how that experience could apply to ${startup.company || 'your work'}.`;
  }
  const skill = match.signals.find((item) => item.key === 'skills');
  const interest = match.signals.find((item) => item.key === 'interests');
  if (skill && interest) {
    const skills = skill.matches.map((term) => ({ api: 'APIs', ai: 'AI', ml: 'ML', ev: 'EV' })[term.toLowerCase()] || term).join(' and ');
    return `I’ve worked with ${skills} and have been exploring ${interest.matches[0]}, which drew me to your work.`;
  }
  if (skill) return `I’ve worked with ${skill.matches.join(' and ')}, which drew me to your work.`;
  if (interest) return `I’ve been exploring ${interest.matches[0]}, so I wanted to learn more about your work.`;
  const education = match.signals.find((item) => item.key === 'education');
  if (education && profile.education) return `My education includes ${String(profile.education).trim()}, and I noticed that same background in your published profile.`;
  const target = match.signals.find((item) => item.key === 'targetRole');
  if (target) return `I’m exploring ${target.matches[0]} work and would value your perspective.`;
  return '';
}

function normalizePhrase(value) {
  return String(value || '').toLocaleLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function hasTerm(value, term) {
  return new Set(normalizePhrase(value).split(' ')).has(normalizePhrase(term));
}

function prettyTerm(value) {
  return ({ api: 'APIs', apis: 'APIs', ai: 'AI', ml: 'ML', ev: 'EV', ui: 'UI', ux: 'UX' })[String(value).toLowerCase()] || value;
}

export function getPersonalizationSignals(profile, startup, founder, match = matchCandidateFounder(profile, startup, founder)) {
  const profileSignals = match.signals.map((signal) => ({
    label: signal.label,
    value: signal.matches.join(', '),
    evidence: signal.sourceLabel,
    points: signal.points
  }));
  return [
    ...profileSignals,
    { label: 'Company detail', value: startup?.emailSignal || startup?.focus || 'No company detail available', evidence: startup?.focusSourceName || startup?.sourceName || 'Source not recorded', points: 0 },
    ...(founder?.background ? [{ label: 'Founder background', value: founder.background, evidence: founder.backgroundSourceName || 'Source not recorded', points: 0 }] : [])
  ];
}

/** Build a concise, editable draft from candidate-entered and source-linked facts only. */
export function generateDraft(profile = {}, startup = {}, founder = {}) {
  const match = matchCandidateFounder(profile, startup, founder);
  const name = String(profile.name || '').trim() || '[Your name]';
  const role = withArticle(profile.role);
  const intro = role ? `I’m ${name}, ${role}.` : `I’m ${name}.`;
  const reason = candidateReason(profile, match, startup);
  const companySignal = startup.emailSignal || startup.focus || 'your company’s work';
  const founderRole = String(founder.role || 'founder').trim();
  const messageLines = [
    `Hi ${founder.firstName || founder.name || 'there'},`,
    '',
    intro,
    reason,
    `${startup.company || 'Your company'}’s public materials describe its work on ${companySignal}. As ${founderRole}, I’d value your perspective on building in this space.`,
    'Would you be open to a short conversation?',
    '',
    'Best,',
    name
  ].filter((line, index) => line !== '' || index === 1 || index === 6);
  const body = messageLines.join('\n');
  return {
    subject: `A question about ${startup.company ? `${startup.company}’s work` : 'your work'}`,
    body,
    signals: getPersonalizationSignals(profile, startup, founder, match),
    match
  };
}
