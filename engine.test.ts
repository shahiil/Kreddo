import { test } from "node:test";
import assert from "node:assert/strict";
import { initial, analyse, schema } from "./engine";
const p = initial();
test("sample validates", () => assert.ok(schema.safeParse(p).success));
test("no cards", () => assert.equal(analyse(initial(false)).usage, null));
test("budget after bills", () => assert.equal(analyse(p).available, 19000));
test("paid money stays spent", () =>
  assert.equal(
    analyse({ ...p, bills: p.bills.map((b) => ({ ...b, paid: true })) })
      .available,
    19000,
  ));
test("example target", () =>
  assert.equal(analyse(p, analyse(p).target).usage, 30));
test("new EMI shortfall", () =>
  assert.equal(analyse(p, 18000, 0, 5000).gap, 4000));
test("closing a card", () => assert.equal(analyse(p, 0, 50000).usage, 63));
test("reject invalid balance", () =>
  assert.equal(schema.safeParse({ ...p, limit: 0 }).success, false));
test("reject negative income", () =>
  assert.equal(schema.safeParse({ ...p, income: -1 }).success, false));
test("no changes to bureau score", () => {
  analyse(p, 5000);
  assert.equal(p.scores.at(-1)?.value, 742);
});
test("bad score rejected", () =>
  assert.equal(
    schema.safeParse({ ...p, scores: [{ value: 901, date: "2026-12-22" }] })
      .success,
    false,
  ));
import { runway, day, reminders } from "./engine";
test("payday splits the goal", () => {
  const x = runway(p, 13000, day(5), 1000);
  assert.equal(x.now, 3500);
  assert.equal(x.later, 14500);
  assert.equal(x.events[0].balance, 1000);
});
test("same day bill clears before income", () =>
  assert.equal(runway(p, 13000, day(6), 1000).gap, 3700));
test("budget deficit blocks extra payment", () =>
  assert.equal(runway({ ...p, cash: 17000 }, 13000, day(5), 0).now, 0));
test("never spends paid bills twice", () =>
  assert.equal(
    runway(
      { ...p, bills: p.bills.map((b, i) => ({ ...b, paid: i === 0 })) },
      13000,
      day(5),
      1000,
    ).now,
    3500,
  ));
test("calendar excludes paid entries and financial details", () => {
  const cal = reminders({
    ...p,
    bills: p.bills.map((b, i) => ({ ...b, paid: i === 0 })),
  });
  assert.equal(cal.split("BEGIN:VEVENT").length, 3);
  assert.ok(!/HDFC|ICICI|7200\r/.test(cal));
});
