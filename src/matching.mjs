const MATCH_WEIGHTS = Object.freeze({
  interests: 25,
  skills: 25,
  experienceAndProjects: 20,
  education: 10,
  targetRole: 10,
  location: 10
});

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'built', 'by', 'for', 'from', 'have', 'has', 'in', 'into',
  'is', 'it', 'of', 'on', 'or', 'our', 'the', 'their', 'this', 'to', 'use', 'used', 'using', 'was', 'with', 'your'
]);

export function normalizeText(value = '') {
  return String(value).toLocaleLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function listValues(value) {
  if (Array.isArray(value)) return value.flatMap(listValues);
  return String(value || '').split(/[,;\n]+/).map((item) => item.trim()).filter(Boolean);
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function candidateTokens(value) {
  return unique(normalizeText(value).split(' ').filter((word) => {
    if (STOP_WORDS.has(word)) return false;
    return word.length > 2 || ['ai', 'ml', 'ev', 'ui', 'ux'].includes(word);
  }));
}

function containsPhrase(publicText, candidateTerm) {
  const haystack = ` ${normalizeText(publicText)} `;
  const needle = normalizeText(candidateTerm);
  return Boolean(needle && haystack.includes(` ${needle} `));
}

function publicCompanyText(startup) {
  return [startup?.sector, startup?.focus, startup?.emailSignal, ...(startup?.matchTags || [])].filter(Boolean).join(' ');
}

function pointsFor(weight, matchedCount, cap) {
  if (!matchedCount) return 0;
  return Math.min(weight, Math.round(weight * Math.min(matchedCount, cap) / cap));
}

function matchCategory({ key, label, weight, cap, candidateTerms, publicText, sourceLabel }) {
  const matches = unique(candidateTerms).filter((term) => containsPhrase(publicText, term));
  return {
    key,
    label,
    weight,
    points: pointsFor(weight, matches.length, cap),
    matches,
    sourceLabel
  };
}

/**
 * Score only direct, word-boundary overlaps with profile facts and sourced
 * founder/company text. A score of zero is a valid result, not a fallback.
 */
export function matchCandidateFounder(profile = {}, startup = {}, founder = {}, weights = MATCH_WEIGHTS) {
  const companyText = publicCompanyText(startup);
  const founderText = [founder?.role, founder?.background].filter(Boolean).join(' ');
  const candidateSkills = listValues(profile.skills);
  const candidateInterests = listValues(profile.interests);
  const candidateTarget = listValues(profile.target);
  const signalGroups = [
    matchCategory({
      key: 'interests', label: 'Interests', weight: weights.interests, cap: 2,
      candidateTerms: candidateInterests, publicText: companyText, sourceLabel: 'startup focus and tags'
    }),
    matchCategory({
      key: 'skills', label: 'Skills', weight: weights.skills, cap: 2,
      candidateTerms: candidateSkills, publicText: `${companyText} ${founderText}`, sourceLabel: 'startup focus or founder background'
    }),
    matchCategory({
      key: 'experienceAndProjects', label: 'Experience and projects', weight: weights.experienceAndProjects, cap: 2,
      candidateTerms: [...candidateTokens(profile.experience), ...candidateTokens(profile.project)],
      publicText: `${companyText} ${founderText}`, sourceLabel: 'startup focus or founder background'
    }),
    matchCategory({
      key: 'education', label: 'Education', weight: weights.education, cap: 1,
      candidateTerms: candidateTokens(profile.education), publicText: founderText, sourceLabel: 'founder background'
    }),
    matchCategory({
      key: 'targetRole', label: 'Target role', weight: weights.targetRole, cap: 1,
      candidateTerms: candidateTarget, publicText: founder?.role || '', sourceLabel: 'founder designation'
    })
  ];

  const candidateCity = normalizeText(String(profile.city || '').split(',')[0]);
  const founderCity = normalizeText(startup?.city || '');
  const locationMatches = Boolean(candidateCity && founderCity && candidateCity === founderCity);
  signalGroups.push({
    key: 'location',
    label: 'Location',
    weight: weights.location,
    points: locationMatches ? weights.location : 0,
    matches: locationMatches ? [startup.city] : [],
    sourceLabel: locationMatches ? 'startup location' : ''
  });

  const signals = signalGroups.filter((group) => group.matches.length > 0);
  const score = Math.min(100, signals.reduce((total, group) => total + group.points, 0));
  return {
    score,
    signals,
    hasDirectOverlap: signals.length > 0,
    weights: { ...weights }
  };
}

export { MATCH_WEIGHTS };
