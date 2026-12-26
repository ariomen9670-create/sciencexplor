/* ScienceXplor — Lightweight Canvas 2D Live Kinematics Graph Plotter (Position, Velocity, Acceleration) */

export function createTelemetryGraph(canvas) {
  const ctx = canvas.getContext('2d');
  const maxSamples = 180;
  let samples = [];

  function reset() {
    samples = [];
    draw('Position', 'Velocity', 'Accel');
  }

  function push(t, pos, vel, acc) {
    samples.push({ t, pos, vel, acc });
    if (samples.length > maxSamples) samples.shift();
  }

  function drawSeries(vals, color, padL, padT, pw, ph) {
    if (vals.length < 2) return;
    let min = Math.min(...vals);
    let max = Math.max(...vals);
    if (Math.abs(max - min) < 1e-4) {
      min -= 1;
      max += 1;
    }
    const span = max - min;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    vals.forEach((v, i) => {
      const x = padL + (i / (vals.length - 1)) * pw;
      const y = padT + ph - ((v - min) / span) * ph;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  function draw(labelP = 'Pos', labelV = 'Vel', labelA = 'Acc') {
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const padL = 12;
    const padR = 12;
    const padT = 22;
    const padB = 12;
    const pw = w - padL - padR;
    const ph = h - padT - padB;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#09111f';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#1e2f4a';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i += 1) {
      const y = padT + (ph * i) / 3;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
    }

    drawSeries(samples.map((s) => s.pos), '#38bdf8', padL, padT, pw, ph);
    drawSeries(samples.map((s) => s.vel), '#10b981', padL, padT, pw, ph);
    drawSeries(samples.map((s) => s.acc), '#f59e0b', padL, padT, pw, ph);

    ctx.font = '10px JetBrains Mono, monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`— ${labelP}`, padL, 14);
    ctx.fillStyle = '#10b981';
    ctx.fillText(`— ${labelV}`, padL + 84, 14);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`— ${labelA}`, padL + 168, 14);
  }

  reset();
  return { reset, push, draw };
}
