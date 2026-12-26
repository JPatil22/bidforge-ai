import test from 'node:test';
import assert from 'node:assert/strict';
import { assertPublicUrl, fetchPublicPage, isPublicAddress } from '../safeFetch.js';

test('private, loopback and metadata addresses are not public', () => {
  for (const address of ['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0',
    '::1', '::', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '64:ff9b::7f00:1', '2002:7f00:1::', 'not-an-ip']) {
    assert.equal(isPublicAddress(address), false, address);
  }
  for (const address of ['8.8.8.8', '172.32.0.1', '2606:4700:4700::1111']) {
    assert.equal(isPublicAddress(address), true, address);
  }
});

test('URLs that could reach internal services are refused', () => {
  for (const url of ['http://127.0.0.1/', 'http://2130706433/', 'http://0x7f.1/', 'http://[::1]/', 'http://[::ffff:10.0.0.1]/',
    'file:///etc/passwd', 'ftp://example.com/', 'https://example.com:6379/', 'https://user:pass@example.com/', 'nonsense']) {
    assert.throws(() => assertPublicUrl(url), { name: 'Error' }, url);
  }
  assert.equal(assertPublicUrl('https://example.com/me').hostname, 'example.com');
});

test('a hostname that resolves to this machine is refused when connecting', async () => {
  await assert.rejects(fetchPublicPage('http://localhost/'), /not a public website/);
});
