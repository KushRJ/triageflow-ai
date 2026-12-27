import {
  CATEGORIES, parseCSV, triageBatch, triageTicket,
  accuracyReport, summarise, resultsToCSV, resultsToJSON,
} from "./triage-core.js";
import { SAMPLE_TICKETS } from "./sample-data.js";
import { drawBarChart, drawDonutChart } from "./charts.js";

const $ = (id) => document.getElementById(id);
let results = [];

const categoryFilter = $("filter-category");
for (const c of CATEGORIES) {
  const opt = document.createElement("option");
  opt.textContent = c;
  categoryFilter.append(opt);
}

// Tabs (keyboard accessible: arrow keys move between tabs)
const tabs = [$("tab-single"), $("tab-batch")];
function selectTab(tab) {
  for (const t of tabs) {
    const selected = t === tab;
    t.setAttribute("aria-selected", String(selected));
    t.tabIndex = selected ? 0 : -1;
    $(t.getAttribute("aria-controls")).hidden = !selected;
  }
}
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => selectTab(tab));
  tab.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      selectTab(next);
      next.focus();
    }
  });
});

function setError(message) {
  const el = $("error");
  el.textContent = message || "";
  el.hidden = !message;
}
function setStatus(message) { $("status").textContent = message; }

function run(fn, label) {
  setError("");
  try {
    results = fn();
    if (!results.length) throw new Error("No tickets found. Add some text and try again.");
    render();
    setStatus(`${label}: triaged ${results.length} ticket${results.length === 1 ? "" : "s"}. PII masked in all outputs.`);
  } catch (err) {
    setError(err.message || "Something went wrong. Check your input and try again.");
    setStatus("");
  }
}

$("run-single").addEventListener("click", () => {
  const text = $("single-input").value.trim();
  if (!text) { setError("Paste a ticket first — the box is empty."); $("single-input").focus(); return; }
  run(() => [triageTicket({ id: "T-1", text })], "Single ticket");
});

$("run-batch").addEventListener("click", () => {
  const text = $("csv-input").value.trim();
  if (!text) { setError("Paste CSV first, upload a .csv file, or load the samples."); $("csv-input").focus(); return; }
  run(() => triageBatch(parseCSV(text)), "CSV batch");
});

$("csv-file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    $("csv-input").value = text;
    run(() => triageBatch(parseCSV(text)), `File "${file.name}"`);
  } catch (err) {
    setError(`Could not read that file: ${err.message}`);
  } finally {
    e.target.value = "";
  }
});

$("load-samples").addEventListener("click", () =>
  run(() => triageBatch(SAMPLE_TICKETS), "Bundled samples"));

$("clear-all").addEventListener("click", () => {
  results = [];
  $("single-input").value = "";
  $("csv-input").value = "";
  $("filter-search").value = "";
  categoryFilter.value = "";
  $("filter-priority").value = "";
  setError("");
  setStatus("Cleared.");
  render();
});

for (const id of ["filter-search", "filter-category", "filter-priority"]) {
  $(id).addEventListener("input", renderTable);
}

function download(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
$("export-csv").addEventListener("click", () => download("triageflow-results.csv", resultsToCSV(results), "text/csv"));
$("export-json").addEventListener("click", () => download("triageflow-results.json", resultsToJSON(results), "application/json"));

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function render() {
  const has = results.length > 0;
  $("empty-state").hidden = has;
  $("dashboard").hidden = !has;
  $("export-csv").disabled = !has;
  $("export-json").disabled = !has;
  if (!has) { renderTable(); return; }

  const summary = summarise(results);
  const p1 = summary.byPriority.P1;
  const negative = summary.bySentiment.negative;
  $("stats").innerHTML = [
    ["Tickets", summary.total],
    ["P1 · 4h SLA", p1],
    ["Negative sentiment", negative],
    ["Queues used", new Set(results.map((r) => r.queue)).size],
  ].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");

  drawBarChart($("category-chart"),
    Object.entries(summary.byCategory).map(([label, value]) => ({ label, value })));
  drawDonutChart($("priority-chart"),
    Object.entries(summary.byPriority).map(([label, value]) => ({ label, value })));

  const report = accuracyReport(results);
  const acc = $("accuracy");
  if (report) {
    acc.hidden = false;
    acc.innerHTML = `
      <h3>Accuracy vs bundled labels (${report.total} tickets)</h3>
      <p>Category accuracy: <strong>${report.categoryAccuracy}%</strong> (${report.categoryCorrect}/${report.total}) ·
         Priority accuracy: <strong>${report.priorityAccuracy}%</strong> (${report.priorityCorrect}/${report.priorityTotal})</p>
      <p>${report.confusion.length
        ? "Confusions: " + report.confusion.map((c) => `${esc(c.pair)} ×${c.count}`).join("; ")
        : "No category confusions on this set."}</p>
      <p>Note: these samples are deliberately clear-cut, so treat this as a sanity check, not a production benchmark.</p>`;
  } else {
    acc.hidden = true;
    acc.innerHTML = "";
  }
  renderTable();
}

function renderTable() {
  const query = $("filter-search").value.trim().toLowerCase();
  const cat = categoryFilter.value;
  const pri = $("filter-priority").value;
  const visible = results.filter((r) =>
    (!cat || r.category === cat) &&
    (!pri || r.priority === pri) &&
    (!query || [r.id, r.text, r.category, r.queue, r.priority, ...r.entities.orderIds]
      .join(" ").toLowerCase().includes(query)));

  $("results-table").hidden = visible.length === 0;
  $("results-empty").hidden = visible.length > 0;
  $("results-empty").textContent = results.length
    ? "No tickets match the current filters. Try clearing the search."
    : "Results will appear here. PII is masked before display and export.";

  $("results-body").innerHTML = visible.map((r) => {
    const entities = [
      r.entities.orderIds.length && `Orders: ${r.entities.orderIds.join(", ")}`,
      r.entities.amounts.length && `Amounts: ${r.entities.amounts.map((a) => a.raw).join(", ")}`,
      r.entities.dates.length && `Dates: ${r.entities.dates.join(", ")}`,
      r.entities.emails.length && `Email: ${r.entities.emails.join(", ")}`,
      r.entities.phones.length && `Phone: ${r.entities.phones.join(", ")}`,
    ].filter(Boolean).map((s) => `<span>${esc(s)}</span>`).join("") || "<span>—</span>";
    return `<tr>
      <td>${esc(r.id)}</td>
      <td class="ticket">${esc(r.text)}</td>
      <td>${esc(r.category)}<span class="conf">${Math.round(r.confidence * 100)}% confidence</span></td>
      <td><span class="pill ${r.priority}" title="${esc(r.priorityReasons.join("; ") || "standard priority")}">${r.priority}</span></td>
      <td>${esc(r.sentiment)}</td>
      <td>${esc(r.queue)}<span class="conf">SLA ${r.slaHours}h</span></td>
      <td class="entities">${entities}</td>
    </tr>`;
  }).join("");
}

window.addEventListener("resize", () => { if (results.length) render(); });
render();
