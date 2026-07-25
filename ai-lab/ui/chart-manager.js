import { formatTime } from "../core/utils.js";

export class MoistureChart {
  constructor(canvas) {
    this.canvas = canvas;
    this.history = [];
    this.projection = [];
    this.threshold = 35;
    this.resizeObserver = null;
    if (typeof window.ResizeObserver === "function") {
      this.resizeObserver = new ResizeObserver(() => this.draw());
      this.resizeObserver.observe(canvas.parentElement);
    } else {
      window.addEventListener("resize", () => this.draw(), { passive: true });
    }
    window.requestAnimationFrame(() => this.draw());
  }

  update({ history, projection, threshold }) {
    this.history = history || [];
    this.projection = projection || [];
    this.threshold = Number(threshold) || 35;
    this.draw();
  }

  draw() {
    const canvas = this.canvas;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = window.devicePixelRatio || 1;
    const width = rect.width;
    const height = Math.max(260, rect.height || 300);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const padding = { top: 22, right: 18, bottom: 34, left: 42 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    const all = [...this.history, ...this.projection];
    if (all.length < 2) return this.drawEmpty(ctx, width, height);
    const minTime = Math.min(...all.map((point) => point.timestamp));
    const maxTime = Math.max(...all.map((point) => point.timestamp));
    const x = (timestamp) => padding.left + ((timestamp - minTime) / Math.max(1, maxTime - minTime)) * chartWidth;
    const y = (value) => padding.top + chartHeight - (value / 100) * chartHeight;

    ctx.font = "11px Inter, system-ui, sans-serif";
    ctx.textBaseline = "middle";
    [0, 25, 50, 75, 100].forEach((tick) => {
      const yy = y(tick);
      ctx.strokeStyle = "rgba(255,255,255,.065)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padding.left, yy);
      ctx.lineTo(padding.left + chartWidth, yy);
      ctx.stroke();
      ctx.fillStyle = "rgba(155,181,167,.82)";
      ctx.fillText(String(tick), 8, yy);
    });

    const thresholdY = y(this.threshold);
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = "rgba(255,200,87,.72)";
    ctx.beginPath();
    ctx.moveTo(padding.left, thresholdY);
    ctx.lineTo(padding.left + chartWidth, thresholdY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255,200,87,.95)";
    ctx.fillText(`Threshold ${this.threshold}%`, padding.left + 6, thresholdY - 11);

    this.drawArea(ctx, this.history, x, y, padding.top + chartHeight);
    this.drawLine(ctx, this.history, x, y, "#5fda91", 2.6, []);
    if (this.projection.length) {
      const projection = [this.history.at(-1), ...this.projection.slice(1)].filter(Boolean);
      this.drawLine(ctx, projection, x, y, "#70baff", 2.4, [8, 6]);
    }

    const labels = 5;
    for (let index = 0; index < labels; index += 1) {
      const timestamp = minTime + (maxTime - minTime) * (index / (labels - 1));
      const xx = x(timestamp);
      ctx.fillStyle = "rgba(155,181,167,.78)";
      ctx.textAlign = index === 0 ? "left" : index === labels - 1 ? "right" : "center";
      ctx.fillText(formatTime(timestamp), xx, height - 12);
    }
    ctx.textAlign = "left";
  }

  drawArea(ctx, points, x, y, baseline) {
    if (points.length < 2) return;
    const gradient = ctx.createLinearGradient(0, 20, 0, baseline);
    gradient.addColorStop(0, "rgba(95,218,145,.28)");
    gradient.addColorStop(1, "rgba(95,218,145,.015)");
    ctx.beginPath();
    ctx.moveTo(x(points[0].timestamp), baseline);
    points.forEach((point) => ctx.lineTo(x(point.timestamp), y(point.moisture)));
    ctx.lineTo(x(points.at(-1).timestamp), baseline);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
  }

  drawLine(ctx, points, x, y, color, width, dash) {
    if (points.length < 2) return;
    ctx.beginPath();
    points.forEach((point, index) => {
      const xx = x(point.timestamp);
      const yy = y(point.moisture);
      if (index === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawEmpty(ctx, width, height) {
    ctx.fillStyle = "rgba(155,181,167,.75)";
    ctx.font = "13px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Waiting for moisture history", width / 2, height / 2);
    ctx.textAlign = "left";
  }
}
