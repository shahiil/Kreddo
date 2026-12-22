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
