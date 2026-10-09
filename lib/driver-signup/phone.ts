import { parsePhoneNumberFromString } from "libphonenumber-js/max";
export type Market = "SY" | "TN";
export function normalizedDigits(value: string) {
  return value
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x6f0))
    .trim()
    .replace(/^00/, "+");
}
export function normalizeMobile(value: string, market: Market): string | null {
  const input = normalizedDigits(value);
  if (!/^[+\d\s().-]+$/.test(input)) return null;
  const phone = parsePhoneNumberFromString(input, {
    defaultCountry: market,
    extract: false,
  });
  return phone &&
    phone.country === market &&
    phone.isValid() &&
    phone.getType() === "MOBILE"
    ? phone.number
    : null;
}
