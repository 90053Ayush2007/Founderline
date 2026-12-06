function isHttpsUrl(value) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateStartupDataset(startups) {
  const errors = [];
  const warnings = [];
  if (!Array.isArray(startups)) return { errors: ['Startup data must be a JSON array.'], warnings: [] };
  if (!startups.length) errors.push('Startup data must contain at least one verified company.');
  const startupIds = new Set();
  const founderIds = new Set();
  const founderKeys = new Set();

  startups.forEach((startup, startupIndex) => {
    const label = startup?.company || `Startup ${startupIndex + 1}`;
    if (!startup || typeof startup !== 'object') {
      errors.push(`Record ${startupIndex + 1} is not an object.`);
      return;
    }
    if (!startup.id || startupIds.has(startup.id)) errors.push(`${label}: missing or duplicate startup ID.`);
    startupIds.add(startup.id);
    for (const field of ['company', 'sector', 'city', 'focus', 'emailSignal', 'sourceName', 'sourceNote']) {
      if (typeof startup[field] !== 'string' || !startup[field].trim()) errors.push(`${label}: missing ${field}.`);
    }
    for (const field of ['site', 'sourceUrl']) {
      if (!isHttpsUrl(startup[field])) errors.push(`${label}: ${field} must be an HTTPS source link.`);
    }
    if (startup.focusSourceUrl && !isHttpsUrl(startup.focusSourceUrl)) errors.push(`${label}: focusSourceUrl must be HTTPS.`);
    if (!Array.isArray(startup.matchTags) || !startup.matchTags.length) errors.push(`${label}: add at least one matching tag.`);
    if (!Array.isArray(startup.founders) || !startup.founders.length) errors.push(`${label}: founder list is missing.`);
    if (!Array.isArray(startup.founders)) return;
    startup.founders.forEach((founder) => {
      const founderLabel = founder?.name || `Founder at ${label}`;
      if (!founder || typeof founder !== 'object') {
        errors.push(`${label}: invalid founder record.`);
        return;
      }
      if (!founder.id || founderIds.has(`${startup.id}::${founder.id}`)) errors.push(`${founderLabel}: missing or duplicate founder ID in ${label}.`);
      founderIds.add(`${startup.id}::${founder.id}`);
      const founderKey = `${startup.id}::${founder.name || ''}`;
      if (founderKeys.has(founderKey)) errors.push(`${label}: duplicate founder name ${founderLabel}.`);
      founderKeys.add(founderKey);
      for (const field of ['name', 'firstName', 'role']) {
        if (typeof founder[field] !== 'string' || !founder[field].trim()) errors.push(`${founderLabel}: missing ${field}.`);
      }
      if (typeof founder.background !== 'string' || !founder.background.trim()) errors.push(`${founderLabel}: public background is missing.`);
      if (!founder.backgroundSourceName || !isHttpsUrl(founder.backgroundSourceUrl)) errors.push(`${founderLabel}: a credible HTTPS background source is required.`);
      if (founder.professionalProfileUrl && !isHttpsUrl(founder.professionalProfileUrl)) errors.push(`${founderLabel}: professional profile link must be HTTPS.`);
      if (founder.professionalProfileUrl) {
        const hostname = new URL(founder.professionalProfileUrl).hostname;
        if (hostname !== 'linkedin.com' && !hostname.endsWith('.linkedin.com')) errors.push(`${founderLabel}: professional profile must link to LinkedIn.`);
      }
      if (!founder.email || typeof founder.email !== 'object') errors.push(`${founderLabel}: founder email status must be explicit.`);
      else if (founder.email.value !== null || founder.email.status !== 'Not sourced') errors.push(`${founderLabel}: sample founder email must stay blank and Not sourced.`);
    });
  });
  return { errors, warnings, startupCount: startups.length };
}
