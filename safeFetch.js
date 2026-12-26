import dns from 'dns';
import http from 'http';
import https from 'https';
import net from 'net';
import axios from 'axios';

// Error whose message is safe to show to the user
export class FetchError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const BLOCKED_MESSAGE = 'That address is not a public website.';

const blockedV4 = new net.BlockList();
[
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]
].forEach(([address, prefix]) => blockedV4.addSubnet(address, prefix, 'ipv4'));

// Only global unicast IPv6 is public; the tunnelling ranges inside it can wrap a private IPv4 address
const publicV6 = new net.BlockList();
publicV6.addSubnet('2000::', 3, 'ipv6');
const blockedV6 = new net.BlockList();
[['2001::', 23], ['2001:db8::', 32], ['2002::', 16]]
  .forEach(([address, prefix]) => blockedV6.addSubnet(address, prefix, 'ipv6'));

export function isPublicAddress(address) {
  const family = net.isIP(address);
  if (family === 4) return !blockedV4.check(address, 'ipv4');
  if (family === 6) return publicV6.check(address, 'ipv6') && !blockedV6.check(address, 'ipv6');
  return false;
}

// IP literals never go through DNS, so they are checked here; hostnames are checked in publicLookup
export function assertPublicUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new FetchError('That does not look like a valid website address.');
  }
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const allowed = ['http:', 'https:'].includes(url.protocol)
    && !url.port && !url.username && !url.password
    && (!net.isIP(host) || isPublicAddress(host));
  if (!allowed) throw new FetchError(BLOCKED_MESSAGE);
  return url;
}

// Checking at connection time (not before the request) means a hostname can't pass the check
// and then resolve to an internal address
function publicLookup(hostname, options, callback) {
  dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error);
    if (!addresses.length || !addresses.every(a => isPublicAddress(a.address))) {
      return callback(new FetchError(BLOCKED_MESSAGE));
    }
    if (options.all) return callback(null, addresses);
    return callback(null, addresses[0].address, addresses[0].family);
  });
}

const httpAgent = new http.Agent({ lookup: publicLookup });
const httpsAgent = new https.Agent({ lookup: publicLookup });

// Fetch a public web page as text, refusing internal addresses (including via redirects)
export async function fetchPublicPage(value) {
  const url = assertPublicUrl(value);
  try {
    const response = await axios.get(url.href, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      },
      timeout: 12000,
      maxContentLength: 2 * 1024 * 1024,
      maxRedirects: 5,
      responseType: 'text',
      proxy: false,
      httpAgent,
      httpsAgent,
      beforeRedirect: (options) => assertPublicUrl(options.href)
    });
    const type = String(response.headers['content-type'] || '');
    if (type && !/html|text\/plain|xml/i.test(type)) {
      throw new FetchError('That link is a file, not a web page. Paste its text instead.');
    }
    return { url: url.href, html: response.data };
  } catch (error) {
    const own = [error, error.cause, error.cause?.cause].find(e => e instanceof FetchError);
    if (own) throw own;
    if (error.message === BLOCKED_MESSAGE) throw new FetchError(BLOCKED_MESSAGE);
    if (error.response) {
      throw new FetchError(`The website refused the request (HTTP ${error.response.status}). Paste your details instead.`, 502);
    }
    if (error.code === 'ENOTFOUND') throw new FetchError('No website was found at that address. Check the spelling.');
    throw new FetchError('Could not load that website. Paste your details instead.', 502);
  }
}
