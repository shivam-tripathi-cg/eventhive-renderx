import { describe, expect, it } from 'vitest';
import { hasAdminRole } from './admin-access';

describe('hasAdminRole', () => {
  it('allows only a row with the admin role', () => {
    expect(hasAdminRole([{ role: 'admin' }])).toBe(true);
    expect(hasAdminRole([{ role: 'user' }])).toBe(false);
  });

  it('fails closed when role rows are missing', () => {
    expect(hasAdminRole(null)).toBe(false);
    expect(hasAdminRole(undefined)).toBe(false);
    expect(hasAdminRole([])).toBe(false);
  });
});