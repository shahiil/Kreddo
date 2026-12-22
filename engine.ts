import { z } from "zod";
const amount = z.number().int().min(0).max(999999999);
const label = z.string().trim().min(1).max(50);
export const schema = z
  .object({
    name: label,
    income: amount,
    cash: amount,
    limit: amount,
    balance: amount,
    late: amount,
    applications: amount,
    scores: z
      .array(
        z.object({
          date: z.iso.date(),
          value: z.number().int().min(300).max(900),
        }),
      )
      .max(500),
    bills: z
      .array(
        z.object({
          id: z.uuid(),
          name: label,
          due: z.iso.date(),
          amount: amount.min(1),
          paid: z.boolean(),
          card: z.boolean(),
        }),
      )
      .max(500),
    done: z.array(z.string().max(150)).max(500),
    sample: z.boolean(),
  })
  .refine((p) => p.limit > 0 || !p.balance);
export type Profile = z.infer<typeof schema>;
export function day(offset = 0) {
  const d = new Date(Date.now() + 19800000 + offset * 86400000);
  return d.toISOString().slice(0, 10);
}
export function initial(sample = true): Profile {
  return {
    sample,
    name: sample ? "Aarav" : "Guest",
    income: sample ? 85000 : 0,
    cash: sample ? 39000 : 0,
    limit: sample ? 150000 : 0,
    balance: sample ? 63000 : 0,
    late: 0,
    applications: 0,
    done: [],
    scores: sample
      ? [682, 698, 692, 716, 724, 742].map((value, i) => {
          const d = new Date(day());
          if (i < 5) d.setUTCMonth(d.getUTCMonth() + i - 5, 1);
          return { value, date: d.toISOString().slice(0, 10) };
        })
      : [],
    bills: sample
      ? ["HDFC Credit Card", "Car loan EMI", "ICICI Personal Loan"].map(
          (name, i) => ({
            id: crypto.randomUUID(),
            name,
            due: day([2, 6, 11][i]),
            amount: [8500, 7200, 4300][i],
            paid: false,
            card: i === 0,
          }),
        )
      : [],
  };
}
export function analyse(p: Profile, payment = 0, close = 0, newEmi = 0) {
  const pending = p.bills
    .filter((b) => !b.paid)
    .sort((a, b) => a.due.localeCompare(b.due));
  const reserved = p.bills.reduce((s, b) => s + b.amount, 0);
  const available = p.cash - reserved - newEmi;
  const left = Math.max(0, p.balance - payment);
  const limit = p.limit - close;
  return {
    pending,
    reserved,
    available,
    left,
    usage: limit ? Math.round((left / limit) * 1000) / 10 : null,
    target: Math.max(0, p.balance - Math.floor((p.limit * 3) / 10)),
    gap: Math.max(0, payment - available),
  };
}
export function runway(
  p: Profile,
  start: number,
  payday: string,
  buffer: number,
) {
  const a = analyse(p);
  const spent = a.reserved - a.pending.reduce((n, b) => n + b.amount, 0);
  const before = a.pending.filter((b) => b.due <= payday);
  const headroom =
    start - spent - before.reduce((n, b) => n + b.amount, 0) - buffer;
  const now = Math.max(0, Math.min(a.target, headroom, a.available - buffer));
  const later = Math.max(
    0,
    Math.min(a.target - now, a.available - buffer - now),
  );
  let running = start - spent - now;
  const entries = [
    ...before.map((b) => ({ label: b.name, date: b.due, amount: -b.amount })),
    { label: "Payday", date: payday, amount: p.cash - start },
    ...a.pending
      .filter((b) => b.due > payday)
      .map((b) => ({ label: b.name, date: b.due, amount: -b.amount })),
  ];
  return {
    now,
    later,
    gap: Math.max(0, -headroom),
    events: entries.map((x) => ({ ...x, balance: (running += x.amount) })),
  };
}
export function reminders(p: Profile) {
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
  const events = analyse(p)
    .pending.filter((b) => b.due >= day())
    .flatMap((b) => [
      "BEGIN:VEVENT",
      "UID:" + b.id + "@kreddo",
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + b.due.replaceAll("-", ""),
      "SUMMARY:Payment due - review Kreddo",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:Payment due tomorrow",
      "TRIGGER:-P1D",
      "END:VALARM",
      "END:VEVENT",
    ]);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Kreddo//Payment reminders//EN",
    ...events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
