// TriageFlow AI — pure core logic. No DOM, no network, no dependencies.
// Rule + statistical (weighted keyword / Naive-Bayes-style log-score) classifier.

export const CATEGORIES = [
  "Billing", "Delivery", "Damaged Item", "Refund",
  "Account", "Technical", "Complaint", "General",
];

export const QUEUES = {
  "Billing": "Finance Ops",
  "Delivery": "Logistics",
  "Damaged Item": "Quality & Returns",
  "Refund": "Finance Ops",
  "Account": "Account Support",
  "Technical": "Tech Support",
  "Complaint": "Customer Care — Escalations",
  "General": "General Support",
};

export const SLA_HOURS = { P1: 4, P2: 8, P3: 24, P4: 72 };

// Weighted keyword lexicon. Higher weight = stronger signal.
// Multi-word phrases are matched before single words and score higher.
const LEXICON = {
  "Billing": [
    ["double charged", 5], ["charged twice", 5], ["duplicate charge", 5],
    ["invoice", 4], ["billing", 4], ["bill", 3], ["charged", 3], ["charge", 2],
    ["payment deducted", 4], ["deducted", 3], ["gst", 4], ["tax invoice", 5],
    ["subscription renewal", 4], ["renewal price", 4], ["overcharged", 5],
    ["price increased", 3], ["emi", 3], ["receipt", 2], ["payment failed", 3],
    ["card charged", 4], ["amount debited", 4], ["debited", 3],
  ],
  "Delivery": [
    ["tracking", 4], ["courier", 4], ["parcel", 3], ["shipment", 4],
    ["out for delivery", 5], ["delivery delayed", 5], ["delayed delivery", 5],
    ["delivered to wrong", 5], ["wrong address", 4], ["package", 2],
    ["not delivered", 5], ["delivery", 3], ["dispatch", 3], ["dispatched", 3],
    ["arriving", 2], ["arrive", 2], ["pincode", 2], ["delivery partner", 4],
    ["stuck in transit", 5], ["in transit", 3],
  ],
  "Damaged Item": [
    ["damaged", 5], ["cracked", 5], ["broken", 4], ["dented", 5],
    ["leaking", 5], ["torn", 4], ["scratched", 4], ["shattered", 5],
    ["defective", 4], ["not working on arrival", 5], ["smashed", 5],
    ["crushed", 5], ["damaged packaging", 5], ["faulty item", 4],
    ["received damaged", 6], ["arrived broken", 6],
  ],
  "Refund": [
    ["refund", 5], ["money back", 5], ["return picked up", 4],
    ["refund not received", 6], ["refund pending", 6], ["cancel and refund", 6],
    ["return the item", 3], ["returned", 3], ["return pickup", 4],
    ["reimburse", 5], ["credit back", 4], ["refund amount", 5],
  ],
  "Account": [
    ["my account", 4], ["account locked", 5], ["locked out", 4],
    ["password reset", 5], ["change my email", 5], ["update my phone", 4],
    ["update my address", 4], ["profile", 3], ["delete my account", 5],
    ["login", 3], ["log in", 3], ["sign in", 3], ["change password", 5],
    ["account details", 4], ["registered email", 4], ["update profile", 5],
  ],
  "Technical": [
    ["app crashes", 5], ["crashes", 4], ["error 500", 6], ["error", 3],
    ["bug", 4], ["page not loading", 5], ["not loading", 4],
    ["upload fails", 5], ["checkout fails", 5], ["glitch", 4],
    ["website down", 5], ["app freezes", 5], ["freezes", 4],
    ["sync fails", 5], ["technical issue", 5], ["button not working", 4],
    ["otp not received", 4],
  ],
  "Complaint": [
    ["complaint", 5], ["rude", 5], ["unprofessional", 5],
    ["terrible service", 6], ["poor service", 5], ["worst service", 6],
    ["escalate", 3], ["manager", 2], ["staff behaviour", 5],
    ["support agent", 3], ["very disappointed", 3], ["disappointed", 2],
    ["no response", 3], ["ignored", 3], ["frustrated", 2], ["angry", 2],
    ["unacceptable", 4],
  ],
  "General": [
    ["enquiry", 4], ["inquiry", 4], ["do you ship", 5], ["store hours", 5],
    ["opening hours", 5], ["gift wrap", 5], ["availability", 3],
    ["in stock", 3], ["question", 2], ["how do i", 2], ["information", 2],
    ["size chart", 4], ["do you deliver internationally", 5],
  ],
};

const POSITIVE = ["thank", "thanks", "great", "excellent", "happy", "pleased", "love", "awesome", "perfect", "helpful", "wonderful", "satisfied", "good"];
const NEGATIVE = ["angry", "frustrated", "terrible", "worst", "disappointed", "unacceptable", "rude", "broken", "damaged", "delayed", "failed", "poor", "horrible", "annoyed", "upset", "never", "useless", "pathetic", "furious"];

function normalise(text) {
  return ` ${String(text ?? "").toLowerCase().replace(/[^a-z0-9₹$@.\- ]+/g, " ").replace(/\s+/g, " ")} `;
}

export function classifyCategory(text) {
  const hay = normalise(text);
  const scores = {};
  for (const cat of CATEGORIES) {
    let score = 0;
    for (const [phrase, weight] of LEXICON[cat]) {
      if (hay.includes(` ${phrase} `) || hay.includes(` ${phrase}`) || hay.includes(`${phrase} `)) {
        // Log-dampened term frequency: repeat mentions help, but with diminishing returns.
        const occurrences = hay.split(phrase).length - 1;
        score += weight * (1 + Math.log1p(occurrences - 1));
      }
    }
    scores[cat] = Math.round(score * 100) / 100;
  }
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [best, bestScore] = ranked[0];
  const secondScore = ranked[1][1];
  if (bestScore === 0) return { category: "General", confidence: 0.34, scores };
  const confidence = Math.min(0.98, Math.max(0.4, bestScore / (bestScore + secondScore + 2)));
  return { category: best, confidence: Math.round(confidence * 100) / 100, scores };
}

export function classifySentiment(text) {
  const hay = normalise(text);
  let pos = 0, neg = 0;
  for (const w of POSITIVE) if (hay.includes(` ${w}`)) pos += 1;
  for (const w of NEGATIVE) if (hay.includes(` ${w}`)) neg += 1;
  const score = pos - neg;
  const sentiment = score > 0 ? "positive" : score < 0 ? "negative" : "neutral";
  return { sentiment, score, positiveHits: pos, negativeHits: neg };
}

const CRITICAL = ["urgent", "emergency", "immediately", "asap", "right now", "legal action", "fraud", "hacked", "chargeback", "stolen", "security breach", "account locked", "locked out", "payment deducted but", "double charged", "charged twice"];
const HIGH = ["escalate", "waiting", "no response", "unusable", "cannot use", "can't use", "still not", "overdue", "furious", "unacceptable", "repeatedly"];
const LOW = ["no rush", "when convenient", "just wondering", "general enquiry", "general inquiry", "enquiry", "inquiry", "question about", "store hours", "gift wrap"];

export function assessPriority(text, { category = "General", sentiment = "neutral", amounts = [] } = {}) {
  const hay = normalise(text);
  let score = 0;
  const reasons = [];
  for (const phrase of CRITICAL) if (hay.includes(phrase)) { score += 4; reasons.push(`critical signal: "${phrase}"`); break; }
  for (const phrase of HIGH) if (hay.includes(phrase)) { score += 2; reasons.push(`urgency signal: "${phrase}"`); break; }
  if (hay.includes("wrong address") || hay.includes("not delivered") || hay.includes("delivered to wrong")) {
    score += 1; reasons.push("parcel lost / mis-delivered");
  }
  const daysMatch = hay.match(/(\d+)\s*(days|day)/);
  if (daysMatch && Number(daysMatch[1]) >= 5) { score += 2; reasons.push(`waiting ${daysMatch[1]} days`); }
  else if (daysMatch && Number(daysMatch[1]) >= 3) { score += 1; reasons.push(`waiting ${daysMatch[1]} days`); }
  const maxAmount = amounts.reduce((m, a) => Math.max(m, a.value || 0), 0);
  if (maxAmount >= 10000) { score += 2; reasons.push("high amount at stake"); }
  else if (maxAmount >= 5000) { score += 1; reasons.push("significant amount at stake"); }
  if (sentiment === "negative") { score += 1; reasons.push("negative sentiment"); }
  if (["Billing", "Refund", "Damaged Item"].includes(category)) { score += 1; reasons.push(`${category} involves money/goods`); }
  for (const phrase of LOW) if (hay.includes(phrase)) { score -= 2; reasons.push("low-urgency enquiry"); break; }

  const priority = score >= 4 ? "P1" : score >= 3 ? "P2" : score >= 1 ? "P3" : "P4";
  return { priority, score, slaHours: SLA_HOURS[priority], reasons };
}

// ---------- PII masking ----------
export function maskEmail(email) {
  const [user, domain] = String(email).split("@");
  if (!domain) return "***";
  return `${user.slice(0, 1)}***@${domain}`;
}
export function maskPhone(phone) {
  const digits = String(phone).replace(/\D/g, "");
  if (digits.length < 4) return "***";
  return `*** *** ${digits.slice(-4)}`;
}
export function maskText(text) {
  return String(text ?? "")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, (m) => maskEmail(m))
    .replace(/(?:\+?\d[\s-]?){10,13}\d/g, (m) => maskPhone(m));
}

// ---------- Entity extraction ----------
export function extractEntities(text) {
  const raw = String(text ?? "");
  const orderIds = [...new Set([
    ...(raw.match(/\bORD[-_ ]?\d{3,}\b/gi) || []),
    ...(raw.match(/\border\s*(?:id|number|no\.?|#)?\s*[:#]?\s*([A-Z]{2,}-?\d{4,}|\d{5,})/gi) || [])
      .map((m) => m.replace(/^order\s*(?:id|number|no\.?|#)?\s*[:#]?\s*/i, "")),
    ...(raw.match(/#\d{5,}\b/g) || []),
  ].map((s) => s.trim().toUpperCase()))];

  const amounts = [];
  const amountRe = /(₹|Rs\.?|INR|\$|USD)\s?([\d,]+(?:\.\d{1,2})?)/gi;
  let m;
  while ((m = amountRe.exec(raw)) !== null) {
    amounts.push({
      raw: m[0].trim(),
      currency: /₹|rs|inr/i.test(m[1]) ? "INR" : "USD",
      value: Number(m[2].replace(/,/g, "")),
    });
  }

  const dates = [...new Set([
    ...(raw.match(/\b\d{4}-\d{2}-\d{2}\b/g) || []),
    ...(raw.match(/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/g) || []),
    ...(raw.match(/\b\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}\b/gi) || []),
  ])];

  const emails = [...new Set((raw.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []))].map(maskEmail);
  const phones = [...new Set((raw.match(/(?:\+?\d[\s-]?){10,13}\d/g) || []))].map(maskPhone);

  return { orderIds, amounts, dates, emails, phones };
}

// ---------- CSV parsing (quoted fields, escaped quotes, CRLF) ----------
export function parseCSV(input) {
  const text = String(input ?? "").replace(/^\uFEFF/, "");
  if (!text.trim()) throw new Error("CSV is empty. Paste rows with a header like: id,subject,body");
  const rows = [];
  let row = [], field = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') { field += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && next === "\n") i++;
      row.push(field); field = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  if (inQuotes) throw new Error("CSV has an unclosed quoted field. Check for a missing closing quote.");
  row.push(field);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  if (rows.length < 2) throw new Error("CSV needs a header row plus at least one ticket row.");

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const idIdx = headers.findIndex((h) => ["id", "ticket_id", "ticket id", "ref"].includes(h));
  const subjectIdx = headers.findIndex((h) => ["subject", "title"].includes(h));
  const bodyIdx = headers.findIndex((h) => ["body", "text", "description", "message", "ticket", "content"].includes(h));
  const labelCatIdx = headers.findIndex((h) => ["label_category", "category_label", "expected_category"].includes(h));
  const labelPriIdx = headers.findIndex((h) => ["label_priority", "priority_label", "expected_priority"].includes(h));
  if (subjectIdx === -1 && bodyIdx === -1) {
    throw new Error(`CSV must include a subject and/or body/text column. Found: ${headers.join(", ") || "(none)"}`);
  }
  return rows.slice(1).map((cells, i) => {
    const subject = subjectIdx >= 0 ? (cells[subjectIdx] || "").trim() : "";
    const body = bodyIdx >= 0 ? (cells[bodyIdx] || "").trim() : "";
    return {
      id: idIdx >= 0 && cells[idIdx]?.trim() ? cells[idIdx].trim() : `T-${i + 1}`,
      subject, body,
      text: [subject, body].filter(Boolean).join(". "),
      labelCategory: labelCatIdx >= 0 ? (cells[labelCatIdx] || "").trim() || null : null,
      labelPriority: labelPriIdx >= 0 ? (cells[labelPriIdx] || "").trim().toUpperCase() || null : null,
    };
  }).filter((t) => t.text.trim() !== "");
}

// ---------- Triage one / many ----------
export function triageTicket(ticket) {
  const text = typeof ticket === "string" ? ticket : (ticket.text || [ticket.subject, ticket.body].filter(Boolean).join(". "));
  if (!text || !text.trim()) throw new Error("Ticket text is empty.");
  const { category, confidence, scores } = classifyCategory(text);
  const { sentiment } = classifySentiment(text);
  const entities = extractEntities(text);
  const { priority, slaHours, reasons } = assessPriority(text, { category, sentiment, amounts: entities.amounts });
  return {
    id: (typeof ticket === "object" && ticket.id) || "T-1",
    subject: (typeof ticket === "object" && ticket.subject) || "",
    text: maskText(text),
    category, confidence, scores, priority, slaHours,
    sentiment, queue: QUEUES[category], entities, priorityReasons: reasons,
    labelCategory: (typeof ticket === "object" && ticket.labelCategory) || null,
    labelPriority: (typeof ticket === "object" && ticket.labelPriority) || null,
  };
}

export function triageBatch(tickets) {
  return tickets.map((t) => triageTicket(t));
}

// ---------- Accuracy vs labels ----------
export function accuracyReport(results) {
  const labelled = results.filter((r) => r.labelCategory);
  if (!labelled.length) return null;
  const catCorrect = labelled.filter((r) => r.category === r.labelCategory).length;
  const priLabelled = labelled.filter((r) => r.labelPriority);
  const priCorrect = priLabelled.filter((r) => r.priority === r.labelPriority).length;
  const confusion = {};
  for (const r of labelled) {
    if (r.category !== r.labelCategory) {
      const key = `${r.labelCategory} → ${r.category}`;
      confusion[key] = (confusion[key] || 0) + 1;
    }
  }
  return {
    total: labelled.length,
    categoryAccuracy: Math.round((catCorrect / labelled.length) * 1000) / 10,
    categoryCorrect: catCorrect,
    priorityAccuracy: priLabelled.length ? Math.round((priCorrect / priLabelled.length) * 1000) / 10 : null,
    priorityCorrect: priCorrect,
    priorityTotal: priLabelled.length,
    confusion: Object.entries(confusion).sort((a, b) => b[1] - a[1]).map(([pair, count]) => ({ pair, count })),
  };
}

export function summarise(results) {
  const byCategory = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
  const byPriority = { P1: 0, P2: 0, P3: 0, P4: 0 };
  const bySentiment = { positive: 0, neutral: 0, negative: 0 };
  for (const r of results) {
    byCategory[r.category] = (byCategory[r.category] || 0) + 1;
    byPriority[r.priority] = (byPriority[r.priority] || 0) + 1;
    bySentiment[r.sentiment] = (bySentiment[r.sentiment] || 0) + 1;
  }
  return { total: results.length, byCategory, byPriority, bySentiment };
}

// ---------- Export helpers ----------
function csvEscape(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export function resultsToCSV(results) {
  const header = ["id", "category", "confidence", "priority", "sla_hours", "queue", "sentiment", "order_ids", "amounts", "dates", "emails_masked", "phones_masked", "text_masked"];
  const lines = results.map((r) => [
    r.id, r.category, r.confidence, r.priority, r.slaHours, r.queue, r.sentiment,
    r.entities.orderIds.join("; "), r.entities.amounts.map((a) => a.raw).join("; "),
    r.entities.dates.join("; "), r.entities.emails.join("; "), r.entities.phones.join("; "), r.text,
  ].map(csvEscape).join(","));
  return [header.join(","), ...lines].join("\n");
}
export function resultsToJSON(results) {
  return JSON.stringify(results.map(({ scores, ...rest }) => rest), null, 2);
}
