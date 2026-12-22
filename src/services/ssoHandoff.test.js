import { afterEach, expect, it, vi } from 'vitest';
import { setAccessToken } from '../auth/authStorage.js';
import { consumeSsoHandoff } from './ssoHandoff.js';

vi.mock('../auth/authStorage.js', () => ({ setAccessToken: vi.fn() }));

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

function handoff(value) {
  const doc = { cookie: 'other=1; di_ichi_sso=' + encodeURIComponent(value) };
  vi.stubGlobal('document', doc);
  consumeSsoHandoff();
  return doc.cookie;
}

it('saves a STUDENT session and expires the cookie', () => {
  const cookie = handoff(
    JSON.stringify({
      userType: 'STUDENT',
      accessToken: 'new',
      branchId: 'b',
      email: 'a@example.org',
    }),
  );
  expect(cookie).toContain('Max-Age=0');
  expect(setAccessToken).toHaveBeenCalledWith('new');
});

it('leaves another portal’s cookie untouched', () => {
  const value = JSON.stringify({ userType: 'ADMIN', accessToken: 'new' });
  expect(handoff(value)).toBe(
    'other=1; di_ichi_sso=' + encodeURIComponent(value),
  );
  expect(setAccessToken).not.toHaveBeenCalled();
});

it('discards malformed JSON', () => {
  expect(handoff('{')).toContain('Max-Age=0');
  expect(setAccessToken).not.toHaveBeenCalled();
});
