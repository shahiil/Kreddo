# Kreddo interview walkthrough

**Start in Payday planner.** The budget allows ₹18,000 over the period. Ask the interviewer if Aarav should pay it all today. Of ₹13,000 available now, the first bill needs ₹8,500. He wants to keep ₹1,000 aside. Show the split of ₹3,500 today and ₹14,500 later. Move payday after the second bill. The buffer and bills now need ₹3,700 more than he has. Change the date back before continuing.

**Explain the AI boundary.** The model identifies the closest supported topic. The calculation engine supplies the amount. Ask an unrelated question to demonstrate the rejection path. A weak match can still select the wrong topic, so the app labels the topic and never executes a transaction.

**Compare a larger payment.** Aarav has ₹39,000 after essentials. Paying ₹30,000 towards his credit card looks responsible. Can he still pay his bills?

**Show Payments.** The three bills add up to ₹20,000. Aarav can spend at most ₹19,000 extra within the entered budget.

**Open Simulator.** Show the ₹18,000 example. Utilisation falls from 42% to 30%. Enter ₹30,000. Utilisation improves further, but the budget falls short by ₹11,000. Change the payment back to ₹18,000 and add a ₹5,000 EMI. Use the available cash button to compare ₹14,000.

**Close with the outcome.** The user can spot a cash shortfall before paying. A follow-up study could measure how many users correctly identify affordable scenarios and whether they report fewer overdue bills.

## Questions to prepare for

**Why avoid a score predictor?** The profile is incomplete and the bureau determines its own score. Balance, limit and cash changes are directly computable.

**Why use rules?** A candidate can reproduce each result by hand. Hypothetical calculations stay in the browser and the user sees immediate feedback.

**What would you build next?** Separate statement and current balances, add recurring billing cycles and model salary dates. Test whether borrowers understand the difference between a payment goal and a guaranteed score outcome.

**Where could the model fail?** Missing bills, stale balances or multiple users editing one profile can distort the result. The current budget covers one manually managed period and assumes no further spending.

## Demonstrate cloud isolation

Use fictional data. Select Cloud sync, create a code privately, and save the demo. Edit the nickname, sign out and open the saved profile in another browser. Keep the credential off screen. Explain that a public client key identifies the app. The signed-in user's ID determines which row Postgres permits them to read or change. Guest access is denied. A copied sync code grants account access, so production would need a recovery and revocation flow.
