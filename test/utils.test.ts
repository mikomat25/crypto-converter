import { describe, it, expect } from 'vitest';
import { cn } from '../lib/utils';

describe('cn utility', () => {
  it('merges classes', () => {
    const result = cn('a', 'b', { c: true });
    expect(result).toContain('a');
    expect(result).toContain('b');
    expect(result).toContain('c');
  });
});
