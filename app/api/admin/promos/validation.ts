export interface PromoInput {
  code: string;
  discount_pct: number;
  max_uses: number;
  valid_from: string;
  valid_until: string;
  is_active: number;
}

function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1000-01-01") return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function parsePromoInput(value: unknown): PromoInput | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  if (typeof data.code !== "string") return null;
  const code = data.code.trim().toUpperCase();
  if (!code || code.length > 30 || /\s/.test(code) ||
      typeof data.discount_pct !== "number" || !Number.isInteger(data.discount_pct) || data.discount_pct < 1 || data.discount_pct > 100 ||
      typeof data.max_uses !== "number" || !Number.isInteger(data.max_uses) || data.max_uses < 1 || data.max_uses > 2147483647 ||
      !validDate(data.valid_from) || !validDate(data.valid_until) || data.valid_from > data.valid_until ||
      (data.is_active !== 0 && data.is_active !== 1)) return null;
  return {
    code, discount_pct: data.discount_pct, max_uses: data.max_uses,
    valid_from: data.valid_from, valid_until: data.valid_until, is_active: data.is_active,
  };
}

export function isDuplicateError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ER_DUP_ENTRY";
}

export function validPromoId(id: string): boolean {
  return /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)) && Number(id) <= 2147483647;
}
