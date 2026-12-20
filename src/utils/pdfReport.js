// Pure-browser A4 PDF Patient Progress Report Generator (Canvas -> JPEG -> PDF 1.4 binary)
// Zero external dependencies; matches SmritiCare's Golden Memories clinical theme.

function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapLines(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

function base64ToUint8Array(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function buildSingleImagePdf(jpegBytes, imgPixelW, imgPixelH) {
  const pageW = 595.28; // A4 pt
  const pageH = 841.89;
  const margin = 18;
  const maxW = pageW - margin * 2;
  const maxH = pageH - margin * 2;
  const scale = Math.min(maxW / imgPixelW, maxH / imgPixelH);
  const drawW = imgPixelW * scale;
  const drawH = imgPixelH * scale;
  const drawX = (pageW - drawW) / 2;
  const drawY = pageH - drawH - margin;

  const encoder = new TextEncoder();
  const chunks = [];
  let byteOffset = 0;

  const pushBytes = (arr) => { chunks.push(arr); byteOffset += arr.length; };
  const pushStr = (str) => pushBytes(encoder.encode(str));

  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  const offsets = [0];

  offsets.push(byteOffset);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets.push(byteOffset);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  offsets.push(byteOffset);
  pushStr(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);

  offsets.push(byteOffset);
  pushStr(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgPixelW} /Height ${imgPixelH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`);
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  const contentStream = `q\n${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${drawX.toFixed(2)} ${drawY.toFixed(2)} cm\n/Im0 Do\nQ\n`;
  const contentBytes = encoder.encode(contentStream);
  offsets.push(byteOffset);
  pushStr(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushStr('endstream\nendobj\n');

  const xrefOffset = byteOffset;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const chunk of chunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  return out;
}

function renderReportCanvas({ patient, stats, progress, caregiverName, gamesCatalog }) {
  const width = 1240;
  const height = 1754; // A4 proportion
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  const pad = 42;
  drawRoundedRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 26);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#4A2882';
  ctx.stroke();

  // Header band
  ctx.save();
  drawRoundedRect(ctx, pad, pad, width - pad * 2, 160, 22);
  ctx.clip();
  ctx.fillStyle = '#4A2882';
  ctx.fillRect(pad, pad, width - pad * 2, 160);
  ctx.fillStyle = '#E89C19';
  ctx.fillRect(pad, pad + 152, width - pad * 2, 8);
  ctx.restore();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 42px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SmritiCare Clinical Progress Report', pad + 40, pad + 72);
  ctx.fillStyle = '#E9D5FF';
  ctx.font = '600 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`Patient: ${patient.name} (${patient.id})  •  Generated ${new Date().toLocaleDateString()}`, pad + 40, pad + 116);

  // Patient Details Strip
  let y = pad + 190;
  drawRoundedRect(ctx, pad + 34, y, width - pad * 2 - 68, 96, 16);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  ctx.fillStyle = '#1E293B';
  ctx.font = '600 21px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`Age: ${patient.age || '—'}  |  Blood Group: ${patient.bloodGroup || '—'}  |  City: ${patient.city || 'North India'}`, pad + 60, y + 38);
  ctx.fillText(`Caregiver: ${caregiverName || 'Unassigned'}  |  Emergency: ${patient.emergencyContactPhone || '—'}`, pad + 60, y + 72);

  // Tenure & Overall Improvement Boxes
  y += 122;
  const boxW = (width - pad * 2 - 68 - 36) / 4;
  const kpis = [
    { label: 'DAYS W/ SMRITICARE', val: `${stats.daysWithSmritiCare} Day(s)`, sub: `Since ${stats.joinedDate}`, color: '#4A2882' },
    { label: 'NET IMPROVEMENT', val: `${stats.improvementDelta >= 0 ? '+' : ''}${stats.improvementDelta}% pts`, sub: `${stats.baselineHealth}% → ${stats.currentHealth}%`, color: '#15803D' },
    { label: 'OVERALL MEDS', val: `${stats.overallAdherencePercent}%`, sub: `${stats.totalTakenDoses}/${stats.totalScheduledDoses} doses`, color: '#B45309' },
    { label: 'GAME WINS / TIER', val: `${stats.totalGameWins} Wins`, sub: `Tier ${stats.unlockedLevel}/5 Unlocked`, color: '#0369A1' }
  ];
  kpis.forEach((k, idx) => {
    const bx = pad + 34 + idx * (boxW + 12);
    drawRoundedRect(ctx, bx, y, boxW, 118, 16);
    ctx.fillStyle = '#FAF7F2';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = k.color;
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
    ctx.fillText(k.label, bx + 18, y + 30);
    ctx.fillStyle = k.color;
    ctx.font = 'bold 30px "Segoe UI", Arial, sans-serif';
    ctx.fillText(k.val, bx + 18, y + 70);
    ctx.fillStyle = '#475569';
    ctx.font = '500 16px "Segoe UI", Arial, sans-serif';
    ctx.fillText(k.sub, bx + 18, y + 98);
  });

  // 1. 5-Tier Cognitive Game Progress
  y += 160;
  ctx.fillStyle = '#4A2882';
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillText('1. 5-Tier Cognitive Game Progress', pad + 40, y);
  y += 18;
  (gamesCatalog || []).forEach((g) => {
    y += 34;
    const unlocked = g.id <= stats.unlockedLevel;
    const wins = progress.winsByGame?.[g.id] || 0;
    ctx.fillStyle = '#1E293B';
    ctx.font = '600 20px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`• ${g.titleEn} (${g.tierLabelEn}): ${unlocked ? `Unlocked — ${wins} win(s)` : 'Locked'}`, pad + 54, y);
  });

  // 2. Medicine List
  y += 58;
  ctx.fillStyle = '#4A2882';
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillText('2. Prescribed Medicine List', pad + 40, y);
  y += 18;
  const medsList = Array.isArray(progress.medicines) ? progress.medicines : [];
  if (medsList.length === 0) {
    y += 34;
    ctx.fillStyle = '#64748B';
    ctx.font = 'italic 20px "Segoe UI", Arial, sans-serif';
    ctx.fillText('No named medicines added to the list yet.', pad + 54, y);
  } else {
    medsList.slice(0, 8).forEach((m) => {
      y += 34;
      ctx.fillStyle = '#1E293B';
      ctx.font = '600 20px "Segoe UI", Arial, sans-serif';
      const line = `• ${m.name}${m.dosage ? ` (${m.dosage})` : ''} — ${m.slot.toUpperCase()} @ ${m.scheduledTime || '—'}${m.instructions ? ` | ${m.instructions}` : ''}`;
      ctx.fillText(line.slice(0, 92), pad + 54, y);
    });
  }

  // 3. Recent Medicine History
  y += 58;
  ctx.fillStyle = '#4A2882';
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`3. Recent Medicine History (${stats.overallAdherencePercent}% across ${stats.totalTrackedDays} day(s))`, pad + 40, y);
  y += 28;
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 18px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Date', pad + 54, y);
  ctx.fillText('Morning', pad + 290, y);
  ctx.fillText('Afternoon', pad + 480, y);
  ctx.fillText('Night', pad + 690, y);
  ctx.fillText('Taken', pad + 880, y);
  (stats.allMedHistoryDays || []).slice(0, 10).forEach((d) => {
    y += 30;
    ctx.fillStyle = '#1E293B';
    ctx.font = '500 18px "Segoe UI", Arial, sans-serif';
    ctx.fillText(String(d.label), pad + 54, y);
    ctx.fillText(d.morning ? `Taken ${d.morningTime || ''}` : 'Missed', pad + 290, y);
    ctx.fillText(d.afternoon ? `Taken ${d.afternoonTime || ''}` : 'Missed', pad + 480, y);
    ctx.fillText(d.night ? `Taken ${d.nightTime || ''}` : 'Missed', pad + 690, y);
    ctx.fillText(`${d.takenCount}/3`, pad + 880, y);
  });

  // 4. Doctor's Remarks Box
  y += 60;
  const remarksBoxH = 170;
  drawRoundedRect(ctx, pad + 34, y, width - pad * 2 - 68, remarksBoxH, 16);
  ctx.fillStyle = '#F0F9FF';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#0288D1';
  ctx.stroke();

  ctx.fillStyle = '#0369A1';
  ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText("4. Doctor's Remarks", pad + 60, y + 36);
  const remarkText = progress.doctorRemarks?.text || 'No doctor remarks added yet.';
  const rLines = wrapLines(ctx, remarkText, width - pad * 2 - 128);
  ctx.fillStyle = '#1E293B';
  ctx.font = '500 20px "Segoe UI", Arial, sans-serif';
  rLines.slice(0, 3).forEach((line, idx) => {
    ctx.fillText(line, pad + 60, y + 72 + idx * 28);
  });
  if (progress.doctorRemarks?.updatedAt) {
    ctx.fillStyle = '#64748B';
    ctx.font = 'italic 16px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`Signed: ${progress.doctorRemarks.author || 'Doctor'} • ${progress.doctorRemarks.updatedAt}`, pad + 60, y + remarksBoxH - 18);
  }

  // 5. Recent Sundowning & Behavior Log Summary
  const behaviorLogs = Array.isArray(progress.behaviorLogs) ? progress.behaviorLogs : [];
  if (behaviorLogs.length > 0) {
    const bY = y + remarksBoxH + 26;
    const sundownCount = behaviorLogs.filter((b) => b.isSundowning || b.timeOfDay === 'evening_sundowning').length;
    ctx.fillStyle = '#92400E';
    ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`5. Behavior & Sundowning Log (${behaviorLogs.length} total, ${sundownCount} sundowning)`, pad + 40, bY);
    behaviorLogs.slice(0, 2).forEach((b, idx) => {
      ctx.fillStyle = '#334155';
      ctx.font = '500 16px "Segoe UI", Arial, sans-serif';
      const summaryLine = `• ${b.date} ${b.time} [${b.sleepQuality}/${b.mealQuality}]: Trigger: ${b.trigger || '—'} → ${b.behavior || '—'} | Helped: ${b.whatHelped || '—'}`;
      ctx.fillText(summaryLine.slice(0, 108), pad + 54, bY + 26 + idx * 24);
    });
  }

  // Footer
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 17px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SmritiCare Cognitive Care & Memory Assistance Platform • © 2026 Divya H Kishore', pad + 40, height - pad - 24);

  return canvas;
}

export function createPatientReportPdfBlob(params) {
  const canvas = renderReportCanvas(params);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  const base64 = dataUrl.split(',')[1];
  const jpegBytes = base64ToUint8Array(base64);
  const pdfBytes = buildSingleImagePdf(jpegBytes, canvas.width, canvas.height);
  return new Blob([pdfBytes], { type: 'application/pdf' });
}

export function downloadPatientReportPdf(params) {
  const blob = createPatientReportPdfBlob(params);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `SmritiCare-Report-${params.patient.id}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
