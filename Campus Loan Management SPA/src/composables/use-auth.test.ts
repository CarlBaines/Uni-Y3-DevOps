import { describe, expect, it } from 'vitest';
import { readAppRole } from './use-auth';

describe('readAppRole', () => {
  it('recognizes Student and Staff roles case-insensitively', () => {
    expect(readAppRole(['student'])).toBe('student');
    expect(readAppRole('STAFF')).toBe('staff');
  });

  it('does not assign a role to malformed or unknown claims', () => {
    expect(readAppRole(undefined)).toBe('unassigned');
    expect(readAppRole({ roles: ['Staff'] })).toBe('unassigned');
    expect(readAppRole(['Administrator'])).toBe('unassigned');
  });
});
