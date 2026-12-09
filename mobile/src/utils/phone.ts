// Same rules as server/src/utils/phone.js: stored as +252 followed by 8–9 digits.
const E164 = /^\+252\d{8,9}$/;

export function normalizePhone(input: string): string | null {
  let digits = input.replace(/[\s\-().]/g, '');
  if (digits.startsWith('+')) digits = digits.slice(1);
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (!/^\d+$/.test(digits)) return null;
  if (digits.startsWith('252')) digits = digits.slice(3);
  else if (digits.startsWith('0')) digits = digits.slice(1);
  const phone = `+252${digits}`;
  return E164.test(phone) ? phone : null;
}

// "+252634000001" → "+252 63 400 0001"
export function formatPhone(phone: string): string {
  const m = /^\+252(\d{2})(\d{3})(\d{3,4})$/.exec(phone);
  return m ? `+252 ${m[1]} ${m[2]} ${m[3]}` : phone;
}
