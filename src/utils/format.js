// format.js: turns API values into text for the screen.
// Dates use the Cairo time zone, money comes as { amount (in piastres), currency }.
// Used by almost every page.

// "en" gives English digits and month names, anything else gives Arabic.
function getLocale(language) {
  if (language === "en") return "en-EG";
  return "ar-EG";
}

// "2026-11-21T10:00:00Z" -> "21 Nov 2026" (or the Arabic version)
export function formatDate(isoText, language) {
  if (!isoText) return "";
  const date = new Date(isoText);
  if (isNaN(date.getTime())) return "";
  return date.toLocaleDateString(getLocale(language), {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// Same as formatDate but also shows the hour and minute.
export function formatDateTime(isoText, language) {
  if (!isoText) return "";
  const date = new Date(isoText);
  if (isNaN(date.getTime())) return "";
  return date.toLocaleString(getLocale(language), {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// { amount: 15000, currency: "EGP" } -> "EGP 150.00"
export function formatMoney(money, language) {
  if (!money || typeof money.amount !== "number") return "";
  const pounds = money.amount / 100;
  return pounds.toLocaleString(getLocale(language), {
    style: "currency",
    currency: money.currency || "EGP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// "29801011234567" -> "29**********67"
export function maskNationalId(nationalId) {
  if (!nationalId) return "";
  const text = String(nationalId).trim();
  if (text.length < 4) return "*".repeat(text.length);
  return text.slice(0, 2) + "*".repeat(10) + text.slice(-2);
}
