/** Bookable days: the next six open days after today, in Varanasi time. Sundays are closed. */
export function openDays(now = new Date(), count = 6) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
  const days: { value: string; label: string }[] = [];
  const d = new Date(`${today}T00:00:00Z`);
  for (let i = 1; days.length < count; i++) {
    const day = new Date(d.getTime() + i * 86_400_000);
    if (day.getUTCDay() === 0) continue;
    const text = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(day);
    days.push({ value: day.toISOString().slice(0, 10), label: i === 1 ? `Tomorrow (${text})` : text });
  }
  return days;
}
