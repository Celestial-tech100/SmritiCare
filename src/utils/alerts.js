// Zero-cost WhatsApp & SMS Alert Templates (Hindi / English)
// Uses standard wa.me and sms: deep links — no external API keys required.

export function normalizePhoneForWhatsApp(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function normalizePhoneForSms(rawPhone) {
  const cleaned = String(rawPhone || '').replace(/[^\d+]/g, '');
  return cleaned;
}

export function getWhatsAppUrl(phone, message) {
  const waDigits = normalizePhoneForWhatsApp(phone);
  const encoded = encodeURIComponent(String(message || ''));
  return waDigits ? `https://wa.me/${waDigits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function getSmsUrl(phone, message) {
  const smsNum = normalizePhoneForSms(phone);
  const encoded = encodeURIComponent(String(message || ''));
  return `sms:${smsNum}?body=${encoded}`;
}

export function buildMedicineReminderMsg({ patientName = 'Patient', slotLabel = 'Medicine', scheduledTime = '', medNames = [], lang = 'en' }) {
  const listStr = medNames.length ? medNames.join(', ') : '';
  if (lang === 'hi') {
    return `🙏 नमस्ते ${patientName} जी,\nयह SmritiCare दवा रिमाइंडर है।\n💊 समय: ${slotLabel}${scheduledTime ? ` (${scheduledTime})` : ''}${listStr ? `\nदवाइयाँ: ${listStr}` : ''}\nकृपया समय पर दवा लेकर पानी पिएं।`;
  }
  return `SmritiCare Medicine Reminder\nHello ${patientName},\nIt is time for your ${slotLabel}${scheduledTime ? ` (${scheduledTime})` : ''}.${listStr ? `\nMedicines: ${listStr}` : ''}\nPlease take your dose with water and mark it done in SmritiCare.`;
}

export function buildMissedDoseMsg({ patientName = 'Patient', slotLabel = 'Medicine', scheduledTime = '', medNames = [], lang = 'en' }) {
  const listStr = medNames.length ? medNames.join(', ') : '';
  if (lang === 'hi') {
    return `⚠️ SmritiCare छूटी हुई दवा अलर्ट\nरोगी: ${patientName}\n${slotLabel}${scheduledTime ? ` (${scheduledTime})` : ''} अभी तक दर्ज नहीं हुई है।${listStr ? `\nदवाइयाँ: ${listStr}` : ''}\nकृपया तुरंत रोगी से जांच करें।`;
  }
  return `⚠️ SmritiCare Missed Dose Alert\nPatient: ${patientName}\n${slotLabel}${scheduledTime ? ` (${scheduledTime})` : ''} has not been marked taken yet.${listStr ? `\nMedicines: ${listStr}` : ''}\nPlease check in with the patient promptly.`;
}

export function buildSafeZoneBreachMsg({ patientName = 'Patient', distanceLabel = '', mapsUrl = '', lang = 'en' }) {
  if (lang === 'hi') {
    return `🚨 SmritiCare सुरक्षित क्षेत्र अलर्ट!\nरोगी: ${patientName} सभी सुरक्षित स्थानों (घर/अस्पताल/मंदिर) से बाहर हैं${distanceLabel ? ` (दूरी: ${distanceLabel})` : ''}।${mapsUrl ? `\n📍 लाइव लोकेशन: ${mapsUrl}` : ''}\nकृपया तुरंत संपर्क करें।`;
  }
  return `🚨 SmritiCare Safe-Zone Alert!\nPatient: ${patientName} is currently outside all configured safe zones${distanceLabel ? ` (distance: ${distanceLabel})` : ''}.${mapsUrl ? `\n📍 Live Map Pin: ${mapsUrl}` : ''}\nPlease check on the patient immediately.`;
}

export function buildSosAlertMsg({ patientName = 'Patient', mapsUrl = '', lang = 'en' }) {
  if (lang === 'hi') {
    return `🚨 आपातकालीन SOS — SmritiCare!\n${patientName} को तुरंत मदद की आवश्यकता है।${mapsUrl ? `\n📍 लाइव लोकेशन: ${mapsUrl}` : ''}\nकृपया तुरंत कॉल करें या पहुँचें।`;
  }
  return `🚨 EMERGENCY SOS — SmritiCare!\n${patientName} needs immediate assistance.${mapsUrl ? `\n📍 Live Location: ${mapsUrl}` : ''}\nPlease call or reach out immediately.`;
}
