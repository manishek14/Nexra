import { ValueTransformer } from 'typeorm';

/**
 * تبدیل مقادیر bigint دیتابیس به number در خواندن،
 * و number به string در نوشتن.
 *
 * توجه: اگه مقدار بزرگ‌تر از Number.MAX_SAFE_INTEGER باشه،
 * دقت از دست می‌ره. برای مقادیر پولی معمول (تومان) کافیه.
 */
export const BigIntToNumberTransformer: ValueTransformer = {
  to: (value: number | null | undefined): string | null => {
    if (value === null || value === undefined) return null;
    return String(value);
  },
  from: (value: string | number | null | undefined): number | null => {
    if (value === null || value === undefined) return null;
    const num = typeof value === 'number' ? value : Number(value);
    return Number.isNaN(num) ? null : num;
  },
};
