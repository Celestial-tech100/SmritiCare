// Pure-browser A4 PDF Receipt Generator (Canvas -> JPEG -> valid PDF 1.4 binary)
// Supports Rupee symbol (₹), Hindi Devanagari, and crisp card layout with zero external dependencies.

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

function renderReceiptCanvas({ invoice, patientName, payeeName, payeeUpi }) {
  const width = 1240;
  const height = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Outer white sheet
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Outer receipt border card
  const pad = 44;
  drawRoundedRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#4A2882';
  ctx.stroke();

  // Header band
  ctx.save();
  drawRoundedRect(ctx, pad, pad, width - pad * 2, 170, 24);
  ctx.clip();
  ctx.fillStyle = '#4A2882';
  ctx.fillRect(pad, pad, width - pad * 2, 170);
  ctx.fillStyle = '#E89C19';
  ctx.fillRect(pad, pad + 162, width - pad * 2, 8);
  ctx.restore();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 42px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SmritiCare', pad + 44, pad + 78);

  ctx.fillStyle = '#E9D5FF';
  ctx.font = '600 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Official Fee & Consultation Payment Receipt', pad + 44, pad + 122);

  // PAID Pill Badge
  drawRoundedRect(ctx, width - pad - 210, pad + 54, 168, 56, 28);
  ctx.fillStyle = '#DCFCE7';
  ctx.fill();
  ctx.fillStyle = '#166534';
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAID', width - pad - 126, pad + 92);
  ctx.textAlign = 'left';

  // Gold Amount Summary Box
  const boxY = pad + 206;
  drawRoundedRect(ctx, pad + 40, boxY, width - pad * 2 - 80, 128, 18);
  ctx.fillStyle = '#FFFBEB';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#E89C19';
  ctx.stroke();

  ctx.fillStyle = '#92400E';
  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('TOTAL AMOUNT PAID', pad + 72, boxY + 42);

  ctx.fillStyle = '#1E293B';
  ctx.font = '600 24px "Segoe UI", Arial, sans-serif';
  const serviceLines = wrapLines(ctx, invoice.service || 'SmritiCare Service', 620);
  ctx.fillText(serviceLines[0], pad + 72, boxY + 86);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#4A2882';
  ctx.font = 'bold 54px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`₹${invoice.amount}`, width - pad - 72, boxY + 84);
  ctx.textAlign = 'left';

  // Invoice Key-Value Rows
  const rows = [
    ['Invoice ID', invoice.id || '—'],
    ['Patient Name & ID', `${patientName || invoice.patientId} (${invoice.patientId})`],
    ['Service Category', invoice.category || 'Care Fee'],
    ['Payment Method', invoice.method || 'UPI'],
    ['UPI / UTR Reference', invoice.txnId || '—'],
    ['Paid Timestamp', invoice.paidAt || invoice.date || '—'],
    ['Received By (Payee)', `${payeeName} (${payeeUpi})`]
  ];

  let rowY = boxY + 186;
  const rowGap = 72;
  rows.forEach(([label, value], idx) => {
    if (idx > 0) {
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pad + 44, rowY - 40);
      ctx.lineTo(width - pad - 44, rowY - 40);
      ctx.stroke();
    }
    ctx.fillStyle = '#64748B';
    ctx.font = '600 24px "Segoe UI", Arial, sans-serif';
    ctx.fillText(label, pad + 48, rowY);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 25px "Segoe UI", Arial, sans-serif';
    ctx.fillText(String(value), width - pad - 48, rowY);
    ctx.textAlign = 'left';
    rowY += rowGap;
  });

  // Footer
  const footerY = height - pad - 46;
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad + 44, footerY - 34);
  ctx.lineTo(width - pad - 44, footerY - 34);
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '500 20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SmritiCare Elderly Cognitive Care Platform • Digitally Generated Receipt • © 2026 Divya H Kishore', pad + 48, footerY);

  return canvas;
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
  const encoder = new TextEncoder();
  const pageW = 595.28; // A4 width in pt
  const pageH = 841.89; // A4 height in pt
  const margin = 36;
  const drawW = pageW - margin * 2;
  const drawH = drawW * (imgPixelH / imgPixelW);
  const drawX = margin;
  const drawY = pageH - margin - drawH;

  const chunks = [];
  let byteOffset = 0;
  const pushBytes = (arr) => {
    chunks.push(arr);
    byteOffset += arr.length;
  };
  const pushStr = (str) => pushBytes(encoder.encode(str));

  // Header + binary marker
  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const offsets = [0]; // Object 0 is free

  offsets.push(byteOffset);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets.push(byteOffset);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  offsets.push(byteOffset);
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] ` +
    `/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  offsets.push(byteOffset);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgPixelW} /Height ${imgPixelH} ` +
    `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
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

/** Generate an A4 .pdf Blob for a SmritiCare payment receipt. */
export function createReceiptPdfBlob({ invoice, patientName, payeeName, payeeUpi }) {
  const canvas = renderReceiptCanvas({ invoice, patientName, payeeName, payeeUpi });
  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const base64 = dataUrl.split(',')[1];
  const jpegBytes = base64ToUint8Array(base64);
  const pdfBytes = buildSingleImagePdf(jpegBytes, canvas.width, canvas.height);
  return new Blob([pdfBytes], { type: 'application/pdf' });
}

/** Generate and download an A4 .pdf payment receipt file in the browser. */
export function downloadReceiptPdf(params) {
  const blob = createReceiptPdfBlob(params);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `SmritiCare-Receipt-${params.invoice.id}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** Open the A4 .pdf receipt in a new printable browser tab (avoids WebView print-preview blocks). */
export function openReceiptPdfForPrint(params) {
  const blob = createReceiptPdfBlob(params);
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return Boolean(win);
}
