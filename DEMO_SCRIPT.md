# VF Demo Script

Non-shipped reference for demoing every edge case from the process-flow doc's
Section 11 against the actual build. Numbers match that doc's numbering
(11.1–11.7, items 1–32).

All logins are mock — no passwords. `/login` lists the 7 internal roles;
`/seller/login` is separate (Decision #2). The floating clock widget
(bottom-right on every internal/seller page) drives the 5-day reminder
cadence via **+5 days** / **+1 day** / **Run reminders**.

Seeded accounts: Ava Chen (Admin), Priya Kapoor (Procurement Manager),
Marcus Webb (Finance Manager), Elena Ruiz (HR Manager), Tom Baxter / Nadia
Farouk (HR Officers), Daniel Osei (Legal Manager), Grace Lin / Victor Amaro
(Legal Officers). Seeded vendors: Acme Logistics, Brightline Consulting.

---

## 11.1 System Admin

**1. Admin rejects a CUD request → manager revises and resubmits.**
Log in as Elena Ruiz → `/hr/cud-requests/new` → raise a CREATE request for a
new officer. Log in as Ava Chen → `/admin/cud-requests` → Reject with a note.
Log in as Elena Ruiz → `/hr/cud-requests` → edit the draft → resubmit → log in
as Ava Chen → Approve.

**2. Deleted officer's items reassign to their manager; manager escalates to Admin.**
Get an officer partway through a review (seller uploads 1–2 HR docs, officer
marks some items). Log in as Ava Chen → `/admin/users/[officerId]` → Delete —
the button now cascades instead of blocking. Log in as the officer's manager
→ `/hr/queue` (or `/legal/queue`) → "Inherited from a deleted officer"
section shows the item with the exact partial marks intact. Click **Delegate**
(hands it to a named active officer, same team) or **Escalate to Admin**. If
escalated, log in as Ava Chen → `/admin/escalations` — a bare entry (team +
count, no document/vendor detail per Decision #7) with a **Reassign** picker.

**3. Duplicate email/username blocked at user creation.**
Log in as Ava Chen → `/admin/users/new` → enter `tom.baxter@vf.internal` as
the email → submit → inline error, no user created.

---

## 11.2 Procurement Manager

**4. PM rejects a Finance-created request → Finance revises and resubmits.**
Log in as Marcus Webb → `/finance/requests/new` → create a request. Log in as
Priya Kapoor → `/procurement/approvals` → Reject with a note. Log in as
Marcus Webb → `/finance/rfps` → edit budget/timeline/scope → resubmit → log
in as Priya Kapoor → Approve (this also sends the invite).

**5. Status-aware duplicate check, same vendor can hold multiple concurrent RFPs.**
Create a request for Acme Logistics + `RFP-X` (either creation path). Try
creating Acme Logistics + `RFP-X` again → blocked with an inline error
(Decision #17 — hard block, no resolution flow at this checkpoint). Now
create Acme Logistics + a **different** RFP code → succeeds, proving the
block is per vendor+RFP pair, not per vendor.

**6. Closure gate is 2-of-2 (HR+Legal); Finance is informational only.**
On any request with HR/Legal not both approved: `/procurement/rfps/[id]` —
the Finance row is labeled "Informational" and the gate stays locked purely
on HR/Legal status, regardless of Finance's involvement.

**7. Reopening after PO issuance reverts the PO and renotifies everyone.**
Get HR and Legal both to APPROVED on a request, issue the PO from
`/procurement/rfps/[id]`. Log in as either team's manager → `/hr/approve/[id]`
or `/legal/approve/[id]` → **Reopen Approval**. Back on the RFP detail page:
PO number/date are cleared, gate re-locks, status reverts to IN_REVIEW.

**8/10. 3 unanswered reminders → PM escalation → explicit "Reject – No Response".**
Create a request (invite sent, seller never logs in — same mechanic covers
an unanswered query, item 8, and a no-login seller, item 10). Hit **+5 days**
on the clock widget three times. After the 3rd, `/procurement/escalations`
shows it under "No response" with a **Reject — No Response** button — a
manual PM action, never a silent auto-reject.

**9. Seller-login-time duplicate-active-conflict escalation.**
This state is normally unreachable once intake-time blocking works (item 5),
so it's seeded directly: `/procurement/escalations` → **Demo: seed
duplicate-conflict scenario** button → creates two active requests for the
same vendor+RFP. They appear under "Duplicate active conflicts" as a pair;
PM must explicitly click **Close this request** on one — no silent override,
and the other stays active.

**11. "Needs More Info" on the closure gate notifies all stakeholders.**
`/procurement/rfps/[id]` → **Needs More Info** with a message → creates a
`team: PROCUREMENT` query, visible on the seller's Active Queries panel
alongside any HR/Legal queries, un-merged.

---

## 11.3 Finance Manager

**12. Same duplicate check applies at Finance-manager creation.** Covered by
item 5 — repeat via `/finance/requests/new` instead of the Procurement path.

**13. Finance gets active notifications, not manual polling.**
As the creator of a request, Marcus Webb is in `notifyAllStakeholders`'s
fixed recipient set — check the bell icon in the top nav after any status
change on a request he created.

---

## 11.4 HR Officer / HR Manager

**14. HR queue auto-populates on the first HR document upload — no submit step.**
As the seller, upload just the Statement of Work (not all 4 items) →
log in as the round-robin-assigned HR officer → `/hr/queue` shows it
immediately as PENDING, with Legal still untouched.

**15. HR and Legal run fully independently, in parallel.**
On the same request, upload only HR docs → confirm the seller portal shows
HR as PENDING/APPROVED while Legal Documents has no status badge at all
(still NOT_STARTED).

**16. A vendor's response routes back to whoever raised it (officer or manager).**
Officer-raised: officer marks a FAIL → query appears on seller's Active
Queries → seller replies → still owned by that officer (`/hr/queue` as the
officer, not the manager). Manager-raised: get a clean review to the
manager stage → **Request Clarification** on `/hr/approve/[id]` → seller
replies → still owned by that manager.

**17. HR manager approval notifies the seller and other teams.**
Approve on `/hr/approve/[id]` → check the bell icon for the seller, the
request's creator, and the current Legal owner.

**18. Reopen moves status back to pending, can revert an issued PO, renotifies.**
Covered by item 7.

**19. Any single FAIL counts as "issues found" — no partial-pass threshold.**
Mark 3 of 4 HR items PASS and 1 FAIL → submit → outcome is NEEDS_INFO, not a
partial pass.

**20. Stale-data guard: new documents mid-review require a refresh, block acting on stale data.**
Officer opens `/hr/review/[id]` (loads current doc versions). In another
tab, seller re-uploads one of those documents. Officer submits with the
stale version numbers still in the form → only that one item is flagged
"Stale — refresh" and discarded; the other items' marks save normally
(Decision #14, per-item not whole-review).

---

## 11.5 Legal Officer / Legal Manager

**21/22/24. Same routing, notification, reopen, and single-failure/stale rules as HR.**
Repeat items 16–20 on `/legal/review/[id]` and `/legal/approve/[id]` — same
mechanics, 8-item checklist instead of 4.

**23. Overlapping "needs info" states from different raisers coexist, not merged.**
Get an officer-raised query open (unresolved) on a request. Have the officer
do a clean re-review to route to the manager while the seller hasn't
resolved the first query in a way that changes anything else — or more
simply: raise a manager query on a *different* team's checklist item after
the officer's is still open. The seller's Active Queries panel lists both as
separate entries, not merged into one.

---

## 11.6 Seller

**25. 5-day reminders on an unanswered query; a partial response doesn't reset the clock; 3 reminders then escalate.**
Officer raises a query. Seller replies once (status → PARTIALLY_RESPONDED).
Advance the clock 5 days — a reminder still fires (the response didn't reset
`lastReminderAt`). Two more +5-day advances → 3rd reminder escalates
(QUERY_TIMEOUT), surfacing on `/procurement/escalations`.

**26. Seller can only edit/resubmit in response to a specific query — not self-initiated.**
**Known deviation:** this build lets the seller re-upload any document at
any time via the "Re-upload" control (Decision #12's "no submit gate"
extends to re-uploads too) — it is not gated behind an open query. Worth
flagging if a stricter build is wanted later.

**27. Duplicate check runs at seller login, before the form is usable; a different RFP for the same seller is allowed through.**
Covered by items 5 and 9.

**28. Same seller onboarded again for a 2nd RFP must re-upload — no document reuse.**
Log in as an existing seller with an approved/closed request, open a
*different* active RFP for the same vendor → every checklist item shows "No
document uploaded," even ones that were approved on the earlier RFP.

**29. Each team's "needs info" is shown separately — no combined cross-team view.**
On the seller portal, HR Documents and Legal Documents carry independent
status badges; Active Queries entries are labeled per team (HR/LEGAL/
PROCUREMENT).

**30. A full response routes to whoever currently owns the request, reflecting reassignment.**
Delete an officer with an open query still assigned to them → the query's
owner is reassigned to their manager in the same pass
(`cascadeReassignOfficerReviews`) → seller's reply now reaches the manager,
not a ghost officer.

---

## 11.7 Cross-Team / System-Wide

**31. PO issuance notifies all stakeholders.**
Issue a PO from `/procurement/rfps/[id]` → check the bell icon for the
seller, the creator, and the Procurement Lead.

**32. The old finance PR-approval gate doesn't exist in this build.** N/A — never built, nothing to demo.

---

## Known gaps / deliberate simplifications

- Item 26 (seller re-upload gating) — see above.
- Admin's "pick a different manager" (Decision #7's literal wording) isn't
  reachable with seed data (only 1 manager per team, and CUD requests can
  only create officers per Decision #4) — the built Admin escalation action
  instead reassigns to a different **officer**, which is reachable and
  covers the same underlying need.
