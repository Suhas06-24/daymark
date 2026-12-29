import { describe, expect, it } from 'vitest';
import { makeProfileWrite } from '../src/domain/profile';

describe('profile writes', () => {
  const now = new Date('2027-01-02T03:04:05.000Z');

  it('omits id so the database auth.uid() default assigns ownership', () => {
    const write = makeProfileWrite({ display_name: '  Daymark User  ', timezone: ' Asia/Kolkata ', appearance: 'system' }, true, now);
    expect(write).not.toHaveProperty('id');
    expect(write.display_name).toBe('Daymark User');
    expect(write.timezone).toBe('Asia/Kolkata');
    expect(write.updated_at).toBe(now.toISOString());
    expect(write.onboarding_completed_at).toBe(now.toISOString());
  });

  it('explicitly updates updated_at while preserving completion state on edits', () => {
    const write = makeProfileWrite({ display_name: null, timezone: null, appearance: 'dark' }, false, now);
    expect(write.updated_at).toBe(now.toISOString());
    expect(write).not.toHaveProperty('onboarding_completed_at');
    expect(write).not.toHaveProperty('id');
  });
});
