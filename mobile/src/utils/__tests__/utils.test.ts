import { describe, expect, it } from '@jest/globals';
import { formatMoney, parseMoney } from '../formatMoney';
import { formatPhone, normalizePhone } from '../phone';

describe('formatMoney', () => {
  it('formats integer cents as dollars', () => {
    expect(formatMoney(1250)).toBe('$12.50');
    expect(formatMoney(50)).toBe('$0.50');
    expect(formatMoney(0)).toBe('$0.00');
    expect(formatMoney(123456)).toBe('$1,234.56');
  });

  it('parses admin price input to cents', () => {
    expect(parseMoney('4.50')).toBe(450);
    expect(parseMoney('$3')).toBe(300);
    expect(parseMoney('2.5')).toBe(250);
    expect(parseMoney('1.234')).toBeNull();
    expect(parseMoney('abc')).toBeNull();
  });
});

describe('phone', () => {
  it('normalizes like the server', () => {
    expect(normalizePhone('063 400 0001')).toBe('+252634000001');
    expect(normalizePhone('+252634000001')).toBe('+252634000001');
    expect(normalizePhone('12')).toBeNull();
  });

  it('formats for display', () => {
    expect(formatPhone('+252634000001')).toBe('+252 63 400 0001');
  });
});
