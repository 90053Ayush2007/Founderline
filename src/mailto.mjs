const ADDRESS = /^([^\s@<>]+)@([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+)$/i;

export function isValidEmailAddress(value) {
  const address = String(value || '').trim();
  return address.length <= 254 && ADDRESS.test(address);
}

/** Construct a mail-client hand-off whose only recipient is the address entered for self-testing. */
export function createSelfTestMailto(recipient, subject, body) {
  const address = String(recipient || '').trim();
  if (!isValidEmailAddress(address)) throw new TypeError('Enter a valid address for your own test inbox.');
  const [local, domain] = address.split('@');
  const params = new URLSearchParams({ subject: String(subject || ''), body: String(body || '') });
  return `mailto:${encodeURIComponent(local)}@${domain}?${params.toString()}`;
}
