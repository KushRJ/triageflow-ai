// Hand-rolled canvas charts — no libraries.
const COLORS = ["#38d9a9", "#5b9dff", "#ffb454", "#ff7a93", "#b197fc", "#63e6be", "#ffd43b", "#74c0fc"];
const PRIORITY_COLORS = { P1: "#ff7a93", P2: "#ffb454", P3: "#5b9dff", P4: "#38d9a9" };

function setup(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth || 320;
  const height = canvas.clientHeight || 220;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return { ctx, width, height };
}

export function drawBarChart(canvas, data) {
  // data: [{label, value}]
  const { ctx, width, height } = setup(canvas);
  const entries = data.filter((d) => d.value > 0);
  ctx.font = "12px system-ui, sans-serif";
  if (!entries.length) {
    ctx.fillStyle = "#a7b3c7";
    ctx.fillText("No data yet — run triage to see the breakdown.", 12, 24);
    return;
  }
  const max = Math.max(...entries.map((d) => d.value));
  const labelW = 108, valueW = 34, pad = 10;
  const barH = Math.min(26, (height - pad * 2) / entries.length - 8);
  entries.forEach((d, i) => {
    const y = pad + i * (barH + 8);
    const barW = Math.max(4, ((width - labelW - valueW - pad * 2) * d.value) / max);
    ctx.fillStyle = "#eef2f9";
    ctx.textAlign = "right";
    ctx.fillText(d.label, labelW - 8, y + barH / 2 + 4);
    ctx.fillStyle = COLORS[i % COLORS.length];
    ctx.beginPath();
    ctx.roundRect(labelW, y, barW, barH, 5);
    ctx.fill();
    ctx.fillStyle = "#a7b3c7";
    ctx.textAlign = "left";
    ctx.fillText(String(d.value), labelW + barW + 8, y + barH / 2 + 4);
  });
}

export function drawDonutChart(canvas, data) {
  // data: [{label, value}]
  const { ctx, width, height } = setup(canvas);
  const total = data.reduce((s, d) => s + d.value, 0);
  ctx.font = "12px system-ui, sans-serif";
  if (!total) {
    ctx.fillStyle = "#a7b3c7";
    ctx.fillText("No data yet — run triage to see the breakdown.", 12, 24);
    return;
  }
  const cx = Math.min(width * 0.34, 130), cy = height / 2;
  const radius = Math.min(cx, cy) - 14;
  let angle = -Math.PI / 2;
  data.filter((d) => d.value > 0).forEach((d) => {
    const sweep = (d.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, angle, angle + sweep);
    ctx.closePath();
    ctx.fillStyle = PRIORITY_COLORS[d.label] || "#5b9dff";
    ctx.fill();
    angle += sweep;
  });
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.58, 0, Math.PI * 2);
  ctx.fillStyle = "#121a2a";
  ctx.fill();
  ctx.fillStyle = "#eef2f9";
  ctx.textAlign = "center";
  ctx.font = "bold 20px system-ui, sans-serif";
  ctx.fillText(String(total), cx, cy + 2);
  ctx.font = "11px system-ui, sans-serif";
  ctx.fillStyle = "#a7b3c7";
  ctx.fillText("tickets", cx, cy + 18);

  // Legend
  const legendX = cx + radius + 26;
  let legendY = cy - (data.length * 22) / 2 + 6;
  ctx.textAlign = "left";
  ctx.font = "13px system-ui, sans-serif";
  for (const d of data) {
    ctx.fillStyle = PRIORITY_COLORS[d.label] || "#5b9dff";
    ctx.fillRect(legendX, legendY - 10, 12, 12);
    ctx.fillStyle = "#eef2f9";
    ctx.fillText(`${d.label} — ${d.value} (${Math.round((d.value / total) * 100)}%)`, legendX + 20, legendY);
    legendY += 22;
  }
}
