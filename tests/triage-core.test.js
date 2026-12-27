import { test } from "node:test";
import assert from "node:assert/strict";
import {
  classifyCategory, classifySentiment, assessPriority, extractEntities,
  maskEmail, maskPhone, maskText, parseCSV, triageTicket, triageBatch,
  accuracyReport, summarise, resultsToCSV, resultsToJSON, SLA_HOURS,
} from "../js/triage-core.js";
import { SAMPLE_TICKETS } from "../js/sample-data.js";

test("sample set has 24 labelled tickets", () => {
  assert.equal(SAMPLE_TICKETS.length, 24);
  for (const t of SAMPLE_TICKETS) {
    assert.ok(t.labelCategory && t.labelPriority && t.text.length > 20, t.id);
  }
});

test("classifier achieves >=75% category accuracy on labelled samples", () => {
  const report = accuracyReport(triageBatch(SAMPLE_TICKETS));
  assert.ok(report.categoryAccuracy >= 75, `category accuracy ${report.categoryAccuracy}%`);
});

test("priority rules achieve >=70% accuracy on labelled samples", () => {
  const report = accuracyReport(triageBatch(SAMPLE_TICKETS));
  assert.ok(report.priorityAccuracy >= 70, `priority accuracy ${report.priorityAccuracy}%`);
});

test("classifies clear examples into each major category", () => {
  assert.equal(classifyCategory("I was double charged, check my invoice").category, "Billing");
  assert.equal(classifyCategory("Courier tracking shows parcel stuck in transit").category, "Delivery");
  assert.equal(classifyCategory("Received damaged item, screen is cracked").category, "Damaged Item");
  assert.equal(classifyCategory("Refund not received, money back please").category, "Refund");
  assert.equal(classifyCategory("Account locked, password reset fails, cannot log in").category, "Account");
  assert.equal(classifyCategory("App crashes with error 500, a bug").category, "Technical");
  assert.equal(classifyCategory("Formal complaint, rude and unprofessional, terrible service").category, "Complaint");
  assert.equal(classifyCategory("General enquiry about store hours").category, "General");
});

test("unknown text falls back to General with low confidence", () => {
  const r = classifyCategory("hello there friend");
  assert.equal(r.category, "General");
  assert.ok(r.confidence < 0.5);
});

test("sentiment detection", () => {
  assert.equal(classifySentiment("Thanks, great and helpful service!").sentiment, "positive");
  assert.equal(classifySentiment("Terrible, worst and rude, I am angry").sentiment, "negative");
  assert.equal(classifySentiment("Order ORD-12345 placed on Monday").sentiment, "neutral");
});

test("priority: critical signal is P1 with 4h SLA", () => {
  const r = assessPriority("Urgent: account locked, fix immediately", { category: "Account" });
  assert.equal(r.priority, "P1");
  assert.equal(r.slaHours, SLA_HOURS.P1);
});

test("priority: low-urgency enquiry is P4 with 72h SLA", () => {
  const r = assessPriority("General enquiry about store hours, no rush", { category: "General" });
  assert.equal(r.priority, "P4");
  assert.equal(r.slaHours, 72);
});

test("priority: long wait + escalation raises priority", () => {
  const r = assessPriority("Waiting 7 days with no response, please escalate my refund", { category: "Refund" });
  assert.ok(["P1", "P2"].includes(r.priority));
});

test("entity extraction: order ids, amounts, dates", () => {
  const e = extractEntities("Order ORD-78451 paid ₹2,499 and $20 on 12 Dec 2026, ref #998877");
  assert.ok(e.orderIds.includes("ORD-78451"));
  assert.ok(e.orderIds.includes("#998877"));
  assert.deepEqual(e.amounts.map((a) => a.value), [2499, 20]);
  assert.deepEqual(e.amounts.map((a) => a.currency), ["INR", "USD"]);
  assert.ok(e.dates.includes("12 Dec 2026"));
});

test("PII masking: emails and phones never appear raw", () => {
  assert.equal(maskEmail("priya.sharma@example.com"), "p***@example.com");
  assert.equal(maskPhone("+91 98765 43210"), "*** *** 3210");
  const masked = maskText("Mail priya.sharma@example.com or call +91 98765 43210");
  assert.ok(!masked.includes("priya.sharma"));
  assert.ok(!masked.includes("98765"));
  const e = extractEntities("Reach me at arjun@example.com, +91 98110 22334");
  assert.deepEqual(e.emails, ["a***@example.com"]);
  assert.deepEqual(e.phones, ["*** *** 2334"]);
});

test("triage output masks PII in text and entities", () => {
  const r = triageTicket({ id: "X1", text: "Refund please, contact priya.sharma@example.com or +91 98765 43210" });
  assert.ok(!JSON.stringify(r).includes("priya.sharma"));
  assert.ok(!JSON.stringify(r).includes("98765"));
  assert.equal(r.queue, "Finance Ops");
});

test("CSV parser handles quoted commas, escaped quotes and CRLF", () => {
  const csv = 'id,subject,body\r\nT-1,"Refund, please","He said ""refund ₹500"" for ORD-11111"\r\nT-2,Delivery,"Parcel, delayed"';
  const rows = parseCSV(csv);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].subject, "Refund, please");
  assert.ok(rows[0].body.includes('"refund ₹500"'));
  assert.equal(rows[1].id, "T-2");
});

test("CSV parser accepts a single text column and generates ids", () => {
  const rows = parseCSV("text\nMy invoice is wrong\nParcel delayed in transit");
  assert.equal(rows.length, 2);
  assert.equal(rows[0].id, "T-1");
});

test("CSV parser rejects empty, header-only and wrong-column input", () => {
  assert.throws(() => parseCSV(""), /empty/i);
  assert.throws(() => parseCSV("id,subject,body"), /at least one/i);
  assert.throws(() => parseCSV("foo,bar\n1,2"), /subject and\/or body/i);
  assert.throws(() => parseCSV('id,body\nT-1,"unclosed'), /unclosed/i);
});

test("empty ticket text is rejected", () => {
  assert.throws(() => triageTicket({ id: "X", text: "   " }), /empty/i);
});

test("summary and exports are well-formed and masked", () => {
  const results = triageBatch(SAMPLE_TICKETS);
  const summary = summarise(results);
  assert.equal(summary.total, 24);
  assert.equal(Object.values(summary.byCategory).reduce((a, b) => a + b, 0), 24);
  assert.equal(Object.values(summary.byPriority).reduce((a, b) => a + b, 0), 24);

  const csv = resultsToCSV(results);
  assert.equal(csv.split("\n").length, 25);
  assert.ok(csv.startsWith("id,category,confidence,priority"));
  assert.ok(!csv.includes("priya.sharma"));

  const parsed = JSON.parse(resultsToJSON(results));
  assert.equal(parsed.length, 24);
  assert.ok(parsed[0].queue && parsed[0].slaHours);
});
