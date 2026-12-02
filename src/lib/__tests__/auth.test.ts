import test from 'node:test';
import assert from 'node:assert/strict';
import { checkIsAdmin } from '../auth.ts';

test('checkIsAdmin returns false when userId is missing', async () => {
  assert.equal(await checkIsAdmin(undefined), false);
});

test('checkIsAdmin returns false when admin_users lookup returns no row or error', async () => {
  const noRowClient = {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: null, error: null }),
        }),
      }),
    }),
  };
  assert.equal(await checkIsAdmin('user-123', noRowClient), false);

  const errorClient = {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: { user_id: 'user-123' },
            error: { message: 'RLS denied' },
          }),
        }),
      }),
    }),
  };
  assert.equal(await checkIsAdmin('user-123', errorClient), false);
});

test('checkIsAdmin returns true when admin_users row exists', async () => {
  const mockClient = {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: { user_id: 'user-123' }, error: null }),
        }),
      }),
    }),
  };
  assert.equal(await checkIsAdmin('user-123', mockClient), true);
});
