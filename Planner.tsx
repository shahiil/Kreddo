import { useState } from "react";
import { ArrowRight, CalendarDays, Sparkles } from "lucide-react";
import { analyse, day, runway, type Profile } from "./engine";
const rupees = (n: number) =>
  n.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
const when = (d: string) =>
  new Date(d + "T12:00:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
export function Coach({ p }: { p: Profile }) {
  const [question, Q] = useState(""),
    [index, I] = useState(-2),
    [busy, B] = useState(false);
  const a = analyse(p),
    next = a.pending[0];
  const replies = [
    [
      a.available < 0 ? "Bills exceed the budget" : "Room for extra repayments",
      a.available < 0
        ? "You are short by " +
          rupees(-a.available) +
          ". Review the due dates and contact lenders before missing payments."
        : rupees(a.available) +
          " remains after " +
          rupees(a.reserved) +
          " in tracked bills. Check Payday planner before committing it.",
    ],
    [
      "Card utilisation",
      a.usage === null
        ? "Add a card limit to calculate utilisation."
        : rupees(p.balance) +
          " divided by " +
          rupees(p.limit) +
          " gives " +
          a.usage +
          "%. " +
          (a.target
            ? "An extra " +
              rupees(a.target) +
              " would reach the example 30% goal. Check your budget first."
            : "You are already within the example 30% goal."),
    ],
    [
      "Payment schedule",
      next
        ? next.name +
          " · " +
          rupees(next.amount) +
          (next.due < day() ? " was due " : " is due ") +
          when(next.due) +
          ". Confirm the exact amount on your statement."
        : "No unpaid bills recorded. Add upcoming payments to see them here.",
    ],
    [
      "Report review",
      "Compare accounts, enquiries and repayment dates with your statements. Keep evidence and contact the lender or bureau to dispute discrepancies.",
    ],
    [
      "Closing a card",
      "Even a zero-balance card contributes to your limit. Removing it can raise utilisation. Try the limit removed field in Simulator.",
    ],
    [
      "Score factors",
      "Pay bills on time, keep utilisation low and check for reporting errors. Only a bureau can issue a new score. Your latest entry is " +
        (p.scores.at(-1)?.value ?? "unavailable") +
        ".",
    ],
    [
      "New borrowing",
      "You recorded " +
        p.applications +
        " recent applications. Multiple applications can affect credit. Test the monthly payment in Simulator before applying.",
    ],
  ];
  async function ask(q: string) {
    if (!q.trim() || busy) return;
    Q(q);
    B(true);
    I(-2);
    try {
      I(await (await import("./semantic")).classify(q));
    } catch (e) {
      console.error(e);
      I(-3);
    } finally {
      B(false);
    }
  }
  return (
    <div className="coach">
      <p>
        Ask about your bills, limits or report. MiniLM matches your question to
        a topic on this device. Kreddo calculates the answer. First use
        downloads about 45 MB of model files and runtime.
      </p>
      {[
        "How much can I repay?",
        "Which bill is due first?",
        "How can I reduce utilisation?",
      ].map((q) => (
        <button className="chip" key={q} onClick={() => ask(q)}>
          {q}
        </button>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
      >
        <input
          aria-label="Credit question"
          value={question}
          onChange={(e) => Q(e.target.value)}
          placeholder="Ask about your credit…"
          maxLength={240}
        />
        <button className="primary" disabled={busy}>
          {busy ? "Running MiniLM locally…" : "Ask Kreddo"}
        </button>
      </form>
      {index >= 0 ? (
        <article role="status">
          <strong>{replies[index][0]}</strong>
          <p>{replies[index][1]}</p>
        </article>
      ) : index === -1 ? (
        <p>I couldn’t match that question. Try one of the topics above.</p>
      ) : index === -3 ? (
        <p>
          The model could not load. Check your connection or use the Credit
          guide.
        </p>
      ) : null}
    </div>
  );
}
export function Payday({
  p,
  apply,
}: {
  p: Profile;
  apply: (value: number) => void;
}) {
  const a = analyse(p);
  const [cash, C] = useState(Math.max(0, Math.floor(p.cash / 3))),
    [date, D] = useState(day(5)),
    [buffer, F] = useState(1000);
  const [delay, setDelay] = useState(0);
  const actual = new Date(Date.parse(date) + delay * 86400000)
    .toISOString()
    .slice(0, 10);
  const baseline = runway(p, cash, date, buffer);
  const plan = runway(p, cash, actual, buffer);
  const crossed = a.pending.filter((b) => b.due > date && b.due <= actual);
  const field = (
    name: string,
    value: number,
    set: (v: number) => void,
    max: number,
  ) => (
    <label>
      {name}
      <input
        type="number"
        min="0"
        max={max}
        value={value}
        onChange={(e) =>
          set(Math.max(0, Math.min(max, Math.floor(+e.target.value))))
        }
      />
    </label>
  );
  return (
    <div className="planner">
      <p>
        Split your {rupees(p.cash)} budget into money available at the start and
        money arriving on payday. Bills due on payday come first.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {field("Starting cash (₹)", cash, C, p.cash)}
        <label>
          Payday
          <input
            type="date"
            min={day()}
            value={date}
            onChange={(e) => e.target.value >= day() && D(e.target.value)}
          />
        </label>
      </div>
      {field("Cash to keep aside (₹)", buffer, F, 999999999)}
      <div className="stress">
        <strong>What if salary arrives late?</strong>
        <div className="flex gap-2">
          {[0, 3, 7].map((n) => (
            <button
              key={n}
              aria-pressed={n === delay}
              onClick={() => setDelay(n)}
            >
              {n ? "+" + n + " days" : "On time"}
            </button>
          ))}
        </div>
        {delay > 0 && (
          <p role="status">
            Payday shifts to {when(actual)}.{" "}
            {crossed.length
              ? crossed.map((x) => x.name).join(", ") +
                " now due before the deposit."
              : "No additional bills fall before payday."}{" "}
            On time, you could pay {rupees(baseline.now)} today.
          </p>
        )}
      </div>
      <article>
        <p>Extra card payment possible today</p>
        <h1>{rupees(plan.now)}</h1>
        <p>
          {plan.gap
            ? "Before payday, you need " +
              rupees(plan.gap) +
              " more to cover bills and your buffer."
            : "After payday, up to " +
              rupees(plan.later) +
              " more could go toward the 30% goal."}
        </p>
      </article>
      {plan.events.map((x, i) => (
        <div className="item row" key={i}>
          <small>{when(x.date)}</small>
          <strong className="grow">{x.label}</strong>
          <span className={x.balance < buffer ? "urgent" : ""}>
            {rupees(x.balance)}
          </span>
        </div>
      ))}
      <p>
        Running cash after the proposed payment today. Paid bills count as
        already spent. Payday adds the rest of the budget once.{" "}
        {a.target > plan.now + plan.later
          ? "The 30% goal needs another " +
            rupees(a.target - plan.now - plan.later) +
            "."
          : ""}
      </p>
      <button className="primary" onClick={() => apply(plan.now)}>
        Simulate today’s payment <ArrowRight />
      </button>
    </div>
  );
}
export function Tools({ open }: { open: (s: string) => void }) {
  return (
    <div className="extras">
      <button onClick={() => open("Payday planner")}>
        <CalendarDays />
        Payday planner
      </button>
      <button onClick={() => open("Ask Kreddo")}>
        <Sparkles />
        Ask Kreddo
      </button>
    </div>
  );
}
