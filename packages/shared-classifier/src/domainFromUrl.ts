const BLACKLISTED_SCHEMES = ['chrome:', 'chrome-extension:', 'moz-extension:', 'edge:', 'brave:', 'about:', 'file:', 'javascript:', 'data:', 'view-source:'];
const BLACKLISTED_HOSTNAMES = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1']);
const LOCAL_TLD_SUFFIXES = ['.local', '.internal', '.lan', '.test', '.example'];

const MULTI_PART_SUFFIXES = new Set([
  'co.uk', 'org.uk', 'gov.uk', 'ac.uk', 'me.uk', 'ltd.uk',
  'com.au', 'org.au', 'net.au', 'edu.au', 'gov.au',
  'co.jp', 'or.jp', 'ac.jp', 'ne.jp', 'go.jp',
  'com.br', 'org.br', 'net.br', 'gov.br',
  'co.za', 'org.za', 'ac.za', 'gov.za',
  'co.nz', 'org.nz', 'ac.nz', 'govt.nz',
  'co.in', 'org.in', 'net.in', 'gov.in', 'ac.in',
  'com.sg', 'org.sg', 'edu.sg', 'gov.sg',
  'com.hk', 'org.hk', 'edu.hk', 'gov.hk',
  'com.mx', 'org.mx', 'gob.mx',
  'com.ar', 'org.ar', 'gob.ar',
  'com.tr', 'org.tr', 'gov.tr', 'edu.tr',
]);

export function extractRegistrableDomain(rawUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }

  if (BLACKLISTED_SCHEMES.includes(url.protocol)) return null;
  if (!['http:', 'https:'].includes(url.protocol)) return null;

  const hostname = url.hostname.toLowerCase();
  if (BLACKLISTED_HOSTNAMES.has(hostname)) return null;
  if (LOCAL_TLD_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) return null;

  const { DEFAULT_DOMAIN_MAP } = require('./defaultDomains');
  if (DEFAULT_DOMAIN_MAP[hostname]) return hostname;

  const parts = hostname.split('.');
  if (parts.length < 2) return null;

  if (parts.length >= 3) {
    const lastTwo = parts.slice(-2).join('.');
    if (MULTI_PART_SUFFIXES.has(lastTwo)) {
      return parts.slice(-3).join('.');
    }
  }

  return parts.slice(-2).join('.');
}
