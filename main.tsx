import { Sync } from "./Sync";
import { Coach, Payday, Tools } from "./Planner";
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  ListChecks,
  SlidersHorizontal,
  CalendarDays,
  ArrowRight,
  ArrowUpRight,
  Plus,
  Check,
  X,
  Car,
  Landmark,
  CreditCard,
  FileCheck2,
  Wallet,
  ChevronRight,
  Settings2,
  Bell,
  Sparkles,
  Info,
} from "lucide-react";
import {
  reminders,
  analyse,
  day,
  initial,
  schema,
  type Profile,
} from "./engine";
import "@fontsource-variable/manrope";
import "./style.css";
const money = (n: number) => "₹" + n.toLocaleString("en-IN");
const date = (s: string) => new Date(s + "T12:00:00");
const month = (s: string) => date(s).toLocaleString("en", { month: "short" });
const percent = (x: number | null) => (x === null ? "—" : x + "%");
const pages = ["Overview", "Action plan", "Simulator", "Payments"];
const url = import.meta.env.VITE_SUPABASE_URL;
const cloud = url
  ? (await import("@supabase/supabase-js")).createClient(
      url,
      import.meta.env.VITE_SUPABASE_KEY,
      {
        auth: {
          storage: sessionStorage,
          flowType: "pkce",
          detectSessionInUrl: true,
        },
      },
    )
  : null;
const root = createRoot(document.getElementById("root")!);
const hosted = !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const local = (localStorage.kreddo ||= crypto.randomUUID());
let signedIn = false;
async function signOut() {
  if (!cloud) return;
  const { error } = await cloud.auth.signOut({ scope: "local" });
  if (error) {
    alert("Sign out failed. Please retry.");
    return;
  }
  location.reload();
}
async function api(p?: Profile) {
  if (hosted || cloud) {
    if (!cloud || !signedIn) {
      if (p) localStorage.setItem("kreddo.demo", JSON.stringify(p));
      const value = localStorage.getItem("kreddo.demo");
      return value ? schema.parse(JSON.parse(value)) : null;
    }
    const {
      data: { user },
    } = await cloud.auth.getUser();
    if (!user) throw Error("Sign in again");
    const table = cloud.from("profiles");
    const { data, error } = p
      ? await table.upsert({ id: user.id, data: p }).select().single()
      : await table.select().eq("id", user.id).maybeSingle();
    if (error) throw Error("Unable to save your profile");
    return data ? schema.parse(data.data) : null;
  }
  const token = local;
  const r = await fetch("/api/profile", {
    method: p ? "PUT" : "GET",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(p),
  });
  if (!r.ok)
    throw Error(
      "Could not sync your profile. Check the server or sign in again.",
    );
  return r.json();
}
function History({ p }: { p: Profile }) {
  const [range, set] = useState(6);
  const [focus, F] = useState(-1);
  let start = new Date(day());
  start.setUTCMonth(start.getUTCMonth() - range + 1, 1);
  const list = Array.from(
    new Map(
      p.scores
        .filter((s) => date(s.date) >= start)
        .map((s) => [s.date.slice(0, 7), s]),
    ).values(),
  );
  const vals = list.map((s) => s.value),
    lo = Math.max(300, Math.floor((Math.min(...vals) - 10) / 20) * 20),
    hi = Math.min(900, Math.ceil((Math.max(...vals) + 10) / 20) * 20);
  const pts = vals.map((v, i) => [
    vals.length === 1 ? 230 : 44 + (390 * i) / (vals.length - 1),
    14 + (118 * (hi - v)) / (hi - lo),
  ]);
  const path = pts
    .map(([x, y], i) => {
      if (!i) return "M" + x + " " + y;
      const [a, b] = pts[i - 1],
        m = (a + x) / 2;
      return "C" + [m, b, m, y, x, y].join(" ");
    })
    .join(" ");
  return (
    <section className="history">
      <div className="row">
        <h2>Score history</h2>
        <select
          aria-label="History period"
          value={range}
          onChange={(e) => set(+e.target.value)}
        >
          {[3, 6, 12].map((n) => (
            <option key={n} value={n}>
              Last {n} months
            </option>
          ))}
        </select>
      </div>
      {!pts.length ? (
        <p>Add a score in your profile to track changes.</p>
      ) : (
        <svg
          viewBox="0 0 455 164"
          className="w-full mt-4"
          onMouseLeave={() => F(-1)}
        >
          <defs>
            <linearGradient id="fill" x2="0" y2="1">
              <stop stopColor="#8053ff" stopOpacity=".28" />
              <stop offset="1" stopColor="#8053ff" stopOpacity=".01" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <text x="0" y={18 + i * 29.5}>
                {Math.round(hi - ((hi - lo) * i) / 4)}
              </text>
              <path
                stroke="#e5e4ef"
                strokeDasharray="4 4"
                d={"M40 " + (14 + i * 29.5) + "h406"}
              />
            </g>
          ))}
          <path d={path + " V132 H44 Z"} fill="url(#fill)" />
          <path d={path} fill="none" stroke="#7042ed" strokeWidth="3" />
          {pts.map(([x, y], i) => (
            <g key={i} onMouseEnter={() => F(i)}>
              <circle
                cx={x}
                cy={y}
                r={i === pts.length - 1 ? 6 : 4}
                stroke="#7445ef"
                strokeWidth="2.5"
                fill={i === pts.length - 1 ? "#7445ef" : "white"}
              />
              <circle cx={x} cy={y} r="14" fill="transparent">
                <title>
                  {list[i].date} · {vals[i]}
                </title>
              </circle>
              {(pts.length <= 7 || i % 2 === 1) && (
                <text x={x} y="157" textAnchor="middle">
                  {month(list[i].date)}
                </text>
              )}
              {(focus === i || (focus < 0 && i === pts.length - 1)) && (
                <text
                  x={x}
                  y={y - 12}
                  textAnchor="middle"
                  style={{ fill: "#6336df", fontWeight: 800 }}
                >
                  {vals[i]}
                </text>
              )}
            </g>
          ))}
        </svg>
      )}
    </section>
  );
}
function App({ data }: { data: Profile }) {
  const [p, P] = useState(data),
    [page, G] = useState(0),
    [modal, M] = useState(""),
    [err, E] = useState(""),
    [busy, B] = useState(false);
  const base = analyse(p);
  const [pay, R] = useState(Math.min(base.target, p.balance)),
    [close, C] = useState(0),
    [emi, L] = useState(0);
  const sim = analyse(p, pay, close, emi);
  const score = p.scores.at(-1),
    delta = score ? score.value - (p.scores.at(-2)?.value ?? score.value) : 0;
  const go = (i: number) => {
    G(i);
    M("");
    window.scrollTo(0, 0);
  };
  async function save(change: Partial<Profile>, reset = false, keep = false) {
    if (busy) return;
    const next = { ...p, ...change };
    if (!schema.safeParse(next).success) {
      E("Check your values. A card balance requires a positive credit limit.");
      return;
    }
    B(true);
    E("");
    try {
      await api(next);
      P(next);
      if (!keep) M("");
      if (reset) {
        R(analyse(next).target);
        C(0);
        L(0);
      }
    } catch (e) {
      E(String(e));
    } finally {
      B(false);
    }
  }
  const tasks: [string, string, string, typeof Wallet, number][] = [];
  if (base.available < 0)
    tasks.push([
      "gap",
      "Review a " + money(-base.available) + " cash shortfall",
      "Check due dates and contact lenders before missing payments.",
      Wallet,
      3,
    ]);
  if (base.target)
    tasks.push([
      "reduce" + p.balance,
      "Lower credit utilisation to 30%",
      "A payment of " +
        money(base.target) +
        " would move you from " +
        percent(base.usage) +
        " to 30% or less.",
      CreditCard,
      2,
    ]);
  if (base.pending.length || p.late)
    tasks.push([
      "due" + (base.pending[0]?.id || ""),
      "Keep payments on time",
      base.pending.length
        ? "Review " +
          base.pending.length +
          " upcoming payments totalling " +
          money(base.pending.reduce((n, b) => n + b.amount, 0)) +
          "."
        : "Set up reminders for your next bill.",
      CalendarDays,
      3,
    ]);
  if (p.applications > 1)
    tasks.push([
      "apps",
      "Review recent credit applications",
      "Several applications close together can affect your score.",
      Landmark,
      4,
    ]);
  tasks.push([
    "report",
    "Review your credit report",
    "Check for unfamiliar accounts and incorrect late payments.",
    FileCheck2,
    4,
  ]);
  const count = tasks.filter((t) => p.done.includes(t[0])).length;
  function toggle(id: string) {
    save(
      {
        done: p.done.includes(id)
          ? p.done.filter((x) => x !== id)
          : [...p.done, id],
      },
      false,
      true,
    );
  }
  const bills = [...base.pending, ...p.bills.filter((b) => b.paid)];
  const fields = {
    income: "Monthly income (₹)",
    cash: "Budget after essentials (₹)",
    limit: "Total card limit (₹)",
    balance: "Card balance (₹)",
    late: "Late payments this year",
    applications: "Applications in 6 months",
  };
  const edit = modal === "Edit profile",
    fresh = modal === "Start fresh";
  const plan = (
    <section>
      <div className="row">
        <h2>Your action plan</h2>
        {page === 0 ? (
          <button onClick={() => go(1)}>
            View all <ArrowRight />
          </button>
        ) : (
          <small>
            {count} of {tasks.length} done
          </small>
        )}
      </div>
      {tasks
        .slice(0, page === 0 ? 3 : undefined)
        .map(([id, title, desc, Icon, to], i) => (
          <div key={id} className="item">
            {page === 1 ? (
              <button
                aria-label={"Complete " + title}
                className={"box " + (p.done.includes(id) ? "checked" : "")}
                onClick={() => toggle(id)}
              >
                {p.done.includes(id) && <Check />}
              </button>
            ) : (
              <span className={"tile t" + i}>
                {p.done.includes(id) ? <Check /> : <Icon />}
              </span>
            )}
            <button
              className="detail"
              onClick={() => (to === 4 ? M("Credit report review") : go(to))}
            >
              <div>
                <strong className={p.done.includes(id) ? "line-through" : ""}>
                  {title}
                </strong>
                <p>{desc}</p>
              </div>
              <ChevronRight />
            </button>
          </div>
        ))}
      {page === 1 && (
        <p>
          Tick each action when complete. The 30% target is a planning example.
          It does not guarantee a score increase.
        </p>
      )}
    </section>
  );
  const payments = (
    <section>
      <div className="row">
        <h2>{page === 0 ? "Upcoming payments" : "Payment tracker"}</h2>
        {page === 0 ? (
          <button onClick={() => go(3)}>
            View all <ArrowRight />
          </button>
        ) : (
          <button onClick={() => M("Add payment")}>
            <Plus /> Add payment
          </button>
        )}
      </div>
      {(page === 0 ? base.pending.slice(0, 3) : bills).map((b) => {
        const Icon = b.card
          ? CreditCard
          : /car /i.test(b.name)
            ? Car
            : Landmark;
        return (
          <div className="item" key={b.id}>
            <span className="tile gray">
              <Icon />
            </span>
            <div className="grow">
              <strong>{b.name}</strong>
              <p className={!b.paid && b.due <= day(3) ? "urgent" : ""}>
                {b.paid ? "Paid" : b.due < day() ? "Overdue" : "Due"} ·{" "}
                {date(b.due).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>
            <strong>{money(b.amount)}</strong>
            {page === 3 && (
              <div>
                <button
                  onClick={() =>
                    save({
                      bills: p.bills.map((x) =>
                        x.id === b.id ? { ...b, paid: !b.paid } : x,
                      ),
                    })
                  }
                >
                  {b.paid ? "Undo" : "Mark paid"}
                </button>
                <button
                  aria-label="Delete payment"
                  onClick={() =>
                    confirm("Remove this payment?") &&
                    save({ bills: p.bills.filter((x) => x.id !== b.id) })
                  }
                >
                  <X />
                </button>
              </div>
            )}
          </div>
        );
      })}
      {page === 3 && base.pending.some((b) => b.due >= day()) && (
        <a
          download="Kreddo.ics"
          href={
            "data:text/calendar;charset=utf-8," +
            encodeURIComponent(reminders(p))
          }
        >
          Download private calendar reminders (.ics)
        </a>
      )}
      {!base.pending.length && (
        <button className="mt-5" onClick={() => M("Add payment")}>
          + Add a payment
        </button>
      )}
      {page === 3 && (
        <p>
          Budget starts before listed payments. Paid bills still count as spent.
          Remove old entries when starting a new budget period. Update card
          balances manually.
        </p>
      )}
    </section>
  );
  const summary = (
    <section>
      <h2>Credit factors</h2>
      {[
        ["Card utilisation", percent(base.usage)],
        ["Late payments this year", p.late],
        ["Recent applications", p.applications],
        ["All tracked bills", money(base.reserved)],
        ["Cash after bills", money(base.available)],
      ].map(([k, v]) => (
        <div className="row item" key={k}>
          {k}
          <strong>{v}</strong>
        </div>
      ))}
      <button onClick={() => M("Credit guide")}>
        <Info /> Understand these factors
      </button>
    </section>
  );
  return (
    <>
      <header>
        <div className="wrap row">
          <button className="brand" onClick={() => go(0)}>
            <svg width="34" height="36" viewBox="0 0 34 36">
              <path
                fill="#693deb"
                d="M2 3H11V33H2ZM13 16L24 3H34L21 18L34 33H23L13 21Z"
              />
            </svg>
            Kreddo
          </button>
          <nav>
            {[LayoutDashboard, ListChecks, SlidersHorizontal, CalendarDays].map(
              (Icon, i) => (
                <button
                  key={i}
                  className={page === i ? "active" : ""}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {pages[i]}
                </button>
              ),
            )}
          </nav>
          <div className="flex gap-5">
            <button
              aria-label="Reminders"
              className="bell"
              onClick={() => M("Reminders")}
            >
              <Bell />
              {base.pending.some((b) => b.due <= day(7)) && <i />}
            </button>
            <button
              className="avatar"
              aria-label="Account"
              onClick={() => M("Edit profile")}
            >
              {p.name[0].toUpperCase()}
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="row intro">
          <div>
            <h1>
              {page === 0
                ? "Welcome back, " + p.name.split(" ")[0]
                : pages[page]}
            </h1>
            <p>
              {page === 0
                ? "Here’s your credit overview for today."
                : page === 1
                  ? "Track the habits that shape your credit."
                  : page === 2
                    ? "Explore a repayment before committing your cash."
                    : "Stay ahead of bills and EMIs."}
            </p>
          </div>
          <button className="outline" onClick={() => M("Edit profile")}>
            <Settings2 />
            Edit profile
          </button>
        </div>
        <div className="toolrow">
          <Tools open={M} />
          {cloud && (
            <button
              className="sync"
              onClick={() => (signedIn ? signOut() : M("Sign in"))}
            >
              {signedIn ? "Synced · Sign out" : "Sign in"}
            </button>
          )}
          {p.sample && (
            <button className="demo" onClick={() => M("Start fresh")}>
              Demo data · Start fresh <ArrowRight />
            </button>
          )}
        </div>
        <div className="panels">
          {page === 0 && (
            <>
              <section className="hero">
                <div className="rings" />
                <div className="relative">
                  <h2>Your credit score</h2>
                  <div className="score">
                    {score?.value ?? "—"}
                    <span> / 900</span>
                  </div>
                  {p.scores.length > 1 ? (
                    <div className="flex gap-2 items-center">
                      <b>
                        {delta >= 0 ? "↑ +" : "↓ "}
                        {delta} pts
                      </b>{" "}
                      since last update
                    </div>
                  ) : (
                    <div>Self-reported score</div>
                  )}
                  <button onClick={() => go(2)}>
                    <SlidersHorizontal />
                    Try simulator <ArrowUpRight />
                  </button>
                </div>
                <div className="meter">
                  <svg viewBox="0 0 220 148">
                    {Array.from({ length: 61 }, (_, i) => (
                      <path
                        key={i}
                        d="M12 111h18"
                        stroke={
                          score && i <= (score.value - 300) / 10
                            ? i > 36
                              ? "#91f6db"
                              : "white"
                            : "#ffffff45"
                        }
                        strokeWidth="3.6"
                        strokeLinecap="round"
                        transform={"rotate(" + i * 3 + " 110 111)"}
                      />
                    ))}
                    <text x="5" y="138">
                      300
                    </text>
                    <text x="190" y="138">
                      900
                    </text>
                  </svg>
                  <strong>
                    {score
                      ? score.value >= 750
                        ? "Very good"
                        : score.value >= 700
                          ? "Good"
                          : "Building"
                      : "No score"}
                  </strong>
                </div>
              </section>
              <History p={p} />
              {plan}
              {payments}
            </>
          )}
          {page === 1 && (
            <>
              {plan}
              {summary}
            </>
          )}
          {page === 3 && (
            <>
              {payments}
              {summary}
            </>
          )}
          {page === 2 && (
            <>
              <section>
                <h2>What if I pay down my card?</h2>
                <label>
                  Extra payment (₹)
                  <input
                    type="number"
                    min="0"
                    max={p.balance}
                    value={pay}
                    onChange={(e) =>
                      R(
                        Math.max(
                          0,
                          Math.min(p.balance, Math.floor(+e.target.value)),
                        ),
                      )
                    }
                  />
                </label>
                <input
                  type="range"
                  aria-label="Repayment"
                  min="0"
                  max={p.balance}
                  value={pay}
                  onChange={(e) => R(+e.target.value)}
                />
                <button
                  onClick={() =>
                    R(Math.max(0, Math.min(base.target, sim.available)))
                  }
                >
                  Use available cash up to the 30% target
                </button>
                <label>
                  Limit removed by closing a paid-off card (₹)
                  <input
                    type="number"
                    min="0"
                    max={p.limit}
                    value={close}
                    onChange={(e) =>
                      C(
                        Math.min(
                          p.limit,
                          Math.max(0, Math.floor(+e.target.value)),
                        ),
                      )
                    }
                  />
                </label>
                <label>
                  Additional monthly loan EMI (₹)
                  <input
                    type="number"
                    min="0"
                    max="999999999"
                    value={emi}
                    onChange={(e) =>
                      L(
                        Math.min(
                          999999999,
                          Math.max(0, Math.floor(+e.target.value)),
                        ),
                      )
                    }
                  />
                </label>
                <button
                  className="mt-5"
                  onClick={() => {
                    C(0);
                    R(0);
                    L(0);
                  }}
                >
                  Reset scenario
                </button>
              </section>
              <section>
                <h2>Projected utilisation</h2>
                <h1 className="my-4 text-violet-600">
                  {percent(base.usage)} → {percent(sim.usage)}
                </h1>
                <p>
                  Remaining balance of {money(sim.left)} divided by{" "}
                  {money(p.limit - close)} total limit.{" "}
                  {close === p.limit
                    ? "No utilisation ratio without a limit."
                    : ""}
                </p>
                <div className="item row">
                  Budget after essentials<strong>{money(p.cash)}</strong>
                </div>
                <div className="item row">
                  Reserved for bills and new EMI
                  <strong>{money(base.reserved + emi)}</strong>
                </div>
                <strong className={sim.gap ? "urgent" : "text-emerald-700"}>
                  {sim.gap
                    ? money(sim.gap) + " shortfall"
                    : money(sim.available - pay) + " remaining after payment"}
                </strong>
                <p className="mt-4">
                  Assumes no new spending. All tracked bills, including those
                  marked paid, use this budget. Enter any extra payment
                  separately. Closing older accounts can also change credit
                  history. No score prediction or payment is made.
                </p>
              </section>
            </>
          )}
        </div>
        <footer className="row">
          <span>
            {p.sample ? "Demo data" : "Self-reported data"} ·{" "}
            {signedIn
              ? "Supabase"
              : hosted || cloud
                ? "This browser only"
                : "Local demo"}{" "}
            · Illustrative ratings only
          </span>
          <button onClick={() => M("Credit guide")}>
            <Sparkles /> Credit guide
          </button>
        </footer>
      </main>
      {err && (
        <button className="error" onClick={() => E("")}>
          {err} ×
        </button>
      )}
      {modal && (
        <div
          className="overlay"
          onMouseDown={(e) => e.target === e.currentTarget && M("")}
        >
          <section role="dialog" aria-label={modal}>
            <div className="row">
              <h2>{modal}</h2>
              <button aria-label="Close" onClick={() => M("")}>
                <X />
              </button>
            </div>
            {modal === "Sign in" && cloud ? (
              <Sync
                client={cloud}
                finish={async (copy) => {
                  signedIn = true;
                  try {
                    if (copy && !(await api())) await api(p);
                    location.reload();
                  } catch (e) {
                    signedIn = false;
                    await cloud.auth.signOut({ scope: "local" });
                    throw e;
                  }
                }}
              />
            ) : modal === "Ask Kreddo" ? (
              <Coach p={p} />
            ) : modal === "Payday planner" ? (
              <Payday
                p={p}
                apply={(v) => {
                  R(v);
                  C(0);
                  L(0);
                  go(2);
                }}
              />
            ) : edit || fresh ? (
              <form
                key={modal}
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = Object.fromEntries(new FormData(e.currentTarget));
                  const orig = fresh ? initial(false) : p;
                  const scores = f.score
                    ? [
                        ...orig.scores.filter((s) => s.date !== day()),
                        { date: day(), value: +f.score },
                      ]
                    : orig.scores;
                  save(
                    {
                      ...orig,
                      ...Object.fromEntries(
                        Object.keys(fields).map((k) => [k, +f[k]]),
                      ),
                      name: String(f.name).trim(),
                      scores,
                    },
                    true,
                  );
                }}
              >
                {edit && (
                  <button type="button" onClick={() => M("Start fresh")}>
                    Start fresh with my own data <ArrowRight />
                  </button>
                )}
                <p>
                  {fresh ? "Saving replaces all previous entries. " : ""}Use a
                  nickname. Enter your budget before tracked bills. Never enter
                  account numbers. Use fictional data only.
                </p>
                <label>
                  Name
                  <input
                    required
                    maxLength={50}
                    name="name"
                    defaultValue={fresh ? "" : p.name}
                  />
                </label>
                <label>
                  Today’s credit score (optional)
                  <input
                    type="number"
                    min="300"
                    max="900"
                    name="score"
                    placeholder="300–900"
                    defaultValue={
                      !fresh && score?.date === day() ? score.value : ""
                    }
                  />
                </label>
                <div className="grid grid-cols-2 gap-x-3">
                  {Object.entries(fields).map(([k, v]) => (
                    <label key={k}>
                      {v}
                      <input
                        required
                        type="number"
                        min="0"
                        max="999999999"
                        name={k}
                        defaultValue={fresh ? 0 : p[k as keyof typeof fields]}
                      />
                    </label>
                  ))}
                </div>
                <button className="primary" disabled={busy}>
                  Save profile
                </button>
                {edit && (
                  <button
                    type="button"
                    onClick={() =>
                      confirm("Replace all entries with sample data?") &&
                      save(initial(), true)
                    }
                  >
                    Restore demo
                  </button>
                )}
                {signedIn && (
                  <button type="button" onClick={signOut}>
                    Sign out
                  </button>
                )}
              </form>
            ) : modal === "Add payment" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = Object.fromEntries(new FormData(e.currentTarget));
                  save({
                    bills: [
                      ...p.bills,
                      {
                        id: crypto.randomUUID(),
                        name: String(f.name),
                        due: String(f.due),
                        amount: +f.amount,
                        card: !!f.card,
                        paid: false,
                      },
                    ],
                  });
                }}
              >
                <label>
                  Bill or EMI name
                  <input name="name" required maxLength={50} />
                </label>
                <label>
                  Amount (₹)
                  <input
                    name="amount"
                    type="number"
                    required
                    min="1"
                    max="999999999"
                  />
                </label>
                <label>
                  Due date
                  <input required name="due" type="date" defaultValue={day()} />
                </label>
                <label>
                  <input name="card" type="checkbox" /> Card bill
                </label>
                <button className="primary">Save payment</button>
              </form>
            ) : modal === "Reminders" ? (
              <>
                {base.pending
                  .filter((b) => b.due <= day(7))
                  .map((b) => (
                    <p key={b.id}>
                      {b.name} · {money(b.amount)} · {b.due}
                    </p>
                  ))}
                <button onClick={() => go(3)}>
                  Review all payments <ArrowRight />
                </button>
              </>
            ) : modal === "Credit report review" ? (
              <>
                <p>
                  Compare your latest report with your statements. Tick each
                  check after review.
                </p>
                {[
                  "Accounts and ownership",
                  "Balances and credit limits",
                  "Late payment records",
                  "Credit enquiries",
                ].map((t) => (
                  <label key={t}>
                    <input
                      type="checkbox"
                      checked={p.done.includes(t)}
                      onChange={() => toggle(t)}
                    />{" "}
                    {t}
                  </label>
                ))}
                <p>
                  Found an error? Keep your statements and raise a dispute with
                  the lender or bureau.
                </p>
              </>
            ) : (
              <>
                {[
                  [
                    "Why does utilisation matter?",
                    percent(base.usage) +
                      " of your total card credit is in use. Lower balances can reduce reliance on credit. The 30% example is a personal goal.",
                  ],
                  [
                    "What should I prioritise?",
                    base.available < 0
                      ? "Your tracked bills exceed your budget. Review due dates and discuss options with your lender."
                      : "Reserve " +
                        money(base.reserved) +
                        " for bills. Pay on time and in full when possible.",
                  ],
                  [
                    "Can I predict my score?",
                    "Only the bureau calculates your score. Review your report regularly and avoid repeated credit applications.",
                  ],
                ].map(([q, a]) => (
                  <details key={q}>
                    <summary>{q}</summary>
                    <p>{a}</p>
                  </details>
                ))}
              </>
            )}
            {modal.startsWith("Credit") && (
              <a
                href="https://www.cibil.com/faq-brochure"
                target="_blank"
                rel="noreferrer"
              >
                CIBIL guidance and disputes ↗
              </a>
            )}
          </section>
        </div>
      )}
    </>
  );
}
async function boot() {
  const session = cloud ? (await cloud.auth.getSession()).data.session : null;
  signedIn = !!session;
  if (location.search.includes("code=") || location.hash.includes("error=")) {
    history.replaceState(null, "", location.pathname);
    if (!session)
      alert("Sign-in did not complete. You can retry from Sign in.");
  }
  if (session?.user.app_metadata.provider === "google" && !(await api())) {
    const fresh = initial(false);
    fresh.name =
      String(
        session.user.user_metadata.given_name ||
          session.user.user_metadata.full_name ||
          "Member",
      )
        .trim()
        .slice(0, 50) || "Member";
    await api(fresh);
  }
  const p = (await api()) ?? (await api(initial()));
  root.render(<App data={p} />);
}
boot().catch(() =>
  root.render(
    <main>
      Unable to load your profile.{" "}
      <button onClick={() => location.reload()}>Retry</button>
      {signedIn && <button onClick={signOut}>Sign out</button>}
    </main>,
  ),
);
