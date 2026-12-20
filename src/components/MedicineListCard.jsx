import { useRef, useState } from 'react';
import {
  MED_SLOTS,
  addPatientMedicine,
  deletePatientMedicine,
  updatePatientMedicine
} from '../utils/patientProgress';
import { sound } from '../utils/audio';

function compressStripImage(file, maxSize = 420, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width >= height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('invalid_image'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('read_failed'));
    reader.readAsDataURL(file);
  });
}

const EMPTY_MED_FORM = {
  name: '',
  dosage: '',
  slot: 'morning',
  scheduledTime: '08:00 AM',
  instructions: '',
  stripImageData: ''
};

// Reusable Medicine List & Pill Strip Card
// editable=true in CaregiverPortal; read-only in PatientDashboard, DoctorDashboard & Super Admin Reports
export default function MedicineListCard({
  patientId,
  patientName,
  medicines = [],
  lang = 'en',
  editable = false,
  addedBy = 'Caregiver',
  compact = false,
  onChanged
}) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_MED_FORM);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const compressed = await compressStripImage(file, 420, 0.72);
      setForm((prev) => ({ ...prev, stripImageData: compressed }));
    } catch {
      setError(lang === 'hi' ? 'कृपया सही JPG या PNG तस्वीर चुनें।' : 'Please choose a valid JPG or PNG strip photo.');
    }
  };

  const handleSlotChange = (slotKey) => {
    const meta = MED_SLOTS.find((s) => s.key === slotKey) || MED_SLOTS[0];
    setForm((prev) => ({
      ...prev,
      slot: slotKey,
      scheduledTime: prev.scheduledTime || meta.defaultTime
    }));
  };

  const handleStartAdd = () => {
    sound.playCardFlip();
    setEditingId(null);
    setForm(EMPTY_MED_FORM);
    setError('');
    setFeedback('');
    setShowForm(true);
  };

  const handleStartEdit = (med) => {
    sound.playCardFlip();
    setEditingId(med.id);
    setForm({
      name: med.name || '',
      dosage: med.dosage || '',
      slot: med.slot || 'morning',
      scheduledTime: med.scheduledTime || '08:00 AM',
      instructions: med.instructions || '',
      stripImageData: med.stripImageData || ''
    });
    setError('');
    setFeedback('');
    setShowForm(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) {
      setError(lang === 'hi' ? 'कृपया दवा का नाम लिखें।' : 'Please enter the medicine name.');
      return;
    }
    const payload = {
      name: form.name.trim(),
      dosage: form.dosage.trim(),
      slot: form.slot,
      scheduledTime: form.scheduledTime.trim(),
      instructions: form.instructions.trim(),
      stripImageData: form.stripImageData,
      addedBy
    };
    if (editingId) {
      updatePatientMedicine(patientId, editingId, payload);
      setFeedback(lang === 'hi' ? 'दवा की जानकारी अपडेट की गई!' : 'Medicine updated and saved!');
    } else {
      addPatientMedicine(patientId, payload);
      setFeedback(lang === 'hi' ? 'नई दवा सूची में जोड़ दी गई!' : 'Medicine & strip photo added to list!');
    }
    sound.playMatchSuccess();
    setEditingId(null);
    setForm(EMPTY_MED_FORM);
    setShowForm(false);
    if (fileRef.current) fileRef.current.value = '';
    if (onChanged) onChanged();
    setTimeout(() => setFeedback(''), 3500);
  };

  const handleDelete = (medId) => {
    sound.playCardFlip();
    deletePatientMedicine(patientId, medId);
    if (editingId === medId) {
      setEditingId(null);
      setForm(EMPTY_MED_FORM);
      setShowForm(false);
    }
    setFeedback(lang === 'hi' ? 'दवा सूची से हटा दी गई।' : 'Medicine removed from list.');
    if (onChanged) onChanged();
    setTimeout(() => setFeedback(''), 3000);
  };

  return (
    <div style={{
      backgroundColor: 'white',
      borderRadius: compact ? '20px' : '24px',
      padding: compact ? '18px 20px' : '26px 28px',
      boxShadow: 'var(--shadow-sm)',
      border: editable ? '2px solid #C4B5FD' : '1.5px solid #E2E8F0',
      display: 'flex',
      flexDirection: 'column',
      gap: '14px'
    }}>
      {/* Card Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: compact ? '17px' : '20px', color: 'var(--primary-purple)', fontWeight: '800' }}>
            💊 {lang === 'hi' ? 'दवाइयों की सूची एवं पट्टी की तस्वीर' : 'Medicine List & Pill Strip Photos'}
          </h3>
          <p style={{ margin: '3px 0 0', fontSize: 'calc(13px * var(--font-scale))', color: 'var(--text-muted)' }}>
            {editable
              ? (lang === 'hi'
                  ? `${patientName || patientId} की सभी दवाएं, खुराक और असली पट्टी की तस्वीर जोड़ें व संपादित करें।`
                  : `Add, edit, and attach real pill strip photos for ${patientName || patientId}. Visible to patient, family & doctor.`)
              : (lang === 'hi'
                  ? 'रोगी, परिवार और डॉक्टर की जांच के लिए सहेजी गई दवा सूची (सिर्फ़ देखने हेतु)।'
                  : 'Verified medicine list with strip photos for patient, family & doctor check (read-only).')}
          </p>
        </div>

        {editable && (
          <button
            type="button"
            onClick={showForm ? () => { setShowForm(false); setEditingId(null); } : handleStartAdd}
            className="elder-btn"
            style={{
              backgroundColor: showForm ? '#E2E8F0' : 'var(--primary-purple)',
              color: showForm ? '#1E293B' : 'white',
              fontSize: 'calc(13px * var(--font-scale))',
              padding: '9px 16px',
              minHeight: '40px'
            }}
          >
            {showForm ? (lang === 'hi' ? '✕ बंद करें' : '✕ Close') : (lang === 'hi' ? '➕ दवा जोड़ें' : '➕ Add Medicine')}
          </button>
        )}
      </div>

      {feedback && (
        <div style={{ backgroundColor: 'var(--success-green-light)', color: 'var(--success-green)', border: '1.5px solid var(--success-green)', borderRadius: '12px', padding: '8px 12px', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700' }}>
          ✅ {feedback}
        </div>
      )}
      {error && (
        <div style={{ backgroundColor: '#FEF2F2', color: '#B91C1C', border: '1.5px solid #FCA5A5', borderRadius: '12px', padding: '8px 12px', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700' }}>
          ⚠️ {error}
        </div>
      )}

      {/* Caregiver Add / Edit Form */}
      {editable && showForm && (
        <form
          onSubmit={handleSave}
          style={{
            backgroundColor: '#F8F6FC',
            border: '2px dashed var(--primary-purple-light)',
            borderRadius: '16px',
            padding: '18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}
        >
          <div style={{ fontWeight: '800', fontSize: 'calc(15px * var(--font-scale))', color: 'var(--primary-purple)' }}>
            {editingId
              ? (lang === 'hi' ? '✏️ दवा विवरण संपादित करें' : '✏️ Edit Medicine Details')
              : (lang === 'hi' ? '📤 नई दवा व पट्टी की तस्वीर जोड़ें' : '📤 Add Medicine & Attach Pill Strip Photo')}
          </div>

          <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{
              width: '96px',
              height: '72px',
              borderRadius: '12px',
              border: '2px solid var(--primary-purple)',
              backgroundColor: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              flexShrink: 0
            }}>
              {form.stripImageData ? (
                <img src={form.stripImageData} alt="Pill strip preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span style={{ fontSize: 'calc(26px * var(--font-scale))', opacity: 0.45 }}>💊</span>
              )}
            </div>

            <div style={{ flex: '1 1 220px' }}>
              <label style={labelStyle}>{lang === 'hi' ? 'दवा की पट्टी / बोतल की तस्वीर (वैकल्पिक)' : 'Attach Pill Strip / Bottle Photo (Optional)'}</label>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                style={{ ...inputStyle, backgroundColor: 'white', cursor: 'pointer' }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
            <div>
              <label style={labelStyle}>{lang === 'hi' ? 'दवा का नाम *' : 'Medicine Name *'}</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Donepezil (Aricept)"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>{lang === 'hi' ? 'खुराक (Dosage)' : 'Dosage'}</label>
              <input
                type="text"
                value={form.dosage}
                onChange={(e) => setForm((p) => ({ ...p, dosage: e.target.value }))}
                placeholder="e.g. 5mg • 1 Tablet"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>{lang === 'hi' ? 'समय वर्ग (Slot)' : 'Time Slot'}</label>
              <select value={form.slot} onChange={(e) => handleSlotChange(e.target.value)} style={inputStyle}>
                {MED_SLOTS.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.icon} {lang === 'hi' ? s.labelHi : s.labelEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle}>{lang === 'hi' ? 'निर्धारित समय' : 'Scheduled Time'}</label>
              <input
                type="text"
                value={form.scheduledTime}
                onChange={(e) => setForm((p) => ({ ...p, scheduledTime: e.target.value }))}
                placeholder="e.g. 08:00 AM"
                style={inputStyle}
              />
            </div>
          </div>

          <div>
            <label style={labelStyle}>{lang === 'hi' ? 'निर्देश (खाने के बाद / पहले)' : 'Instructions (e.g. After Breakfast, With Warm Water)'}</label>
            <input
              type="text"
              value={form.instructions}
              onChange={(e) => setForm((p) => ({ ...p, instructions: e.target.value }))}
              placeholder={lang === 'hi' ? 'जैसे: नाश्ते के बाद पानी के साथ' : 'e.g. Take after lunch with warm water'}
              style={inputStyle}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => { setShowForm(false); setEditingId(null); }}
              style={{ padding: '8px 16px', borderRadius: '10px', border: '1px solid #CBD5E1', backgroundColor: 'white', fontWeight: '700', cursor: 'pointer', fontSize: 'calc(13px * var(--font-scale))' }}
            >
              {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="elder-btn"
              style={{ backgroundColor: 'var(--success-green)', color: 'white', fontSize: 'calc(13px * var(--font-scale))', padding: '8px 20px', minHeight: '40px' }}
            >
              💾 {editingId ? (lang === 'hi' ? 'बदलाव सेव करें' : 'Save Changes') : (lang === 'hi' ? 'दवा सेव करें' : 'Save Pill Photo')}
            </button>
          </div>
        </form>
      )}

      {/* Medicine List Display */}
      {medicines.length === 0 ? (
        <div style={{
          backgroundColor: '#F8FAFC',
          borderRadius: '14px',
          padding: '18px',
          textAlign: 'center',
          border: '1.5px dashed #CBD5E1',
          color: 'var(--text-muted)',
          fontSize: 'calc(14px * var(--font-scale))'
        }}>
          {editable
            ? (lang === 'hi' ? 'अभी कोई दवा सूचीबद्ध नहीं है। ऊपर "➕ दवा जोड़ें" बटन दबाएं।' : 'No medicines added yet. Click "➕ Add Medicine" above to add tablets & strip photos.')
            : (lang === 'hi' ? 'देखभालकर्ता द्वारा अभी कोई दवा सूची नहीं जोड़ी गई है।' : 'No medicines have been listed by the caregiver yet.')}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: compact ? '1fr' : 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
          {medicines.map((med) => {
            const slotMeta = MED_SLOTS.find((s) => s.key === med.slot) || MED_SLOTS[0];
            return (
              <div
                key={med.id}
                style={{
                  borderRadius: '16px',
                  border: '1.5px solid #E2E8F0',
                  backgroundColor: '#FAFAFA',
                  padding: '12px',
                  display: 'flex',
                  gap: '12px',
                  alignItems: 'flex-start'
                }}
              >
                {/* Pill Strip Thumbnail */}
                <div style={{
                  width: compact ? '56px' : '74px',
                  height: compact ? '56px' : '74px',
                  borderRadius: '12px',
                  border: '1.5px solid #CBD5E1',
                  backgroundColor: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  flexShrink: 0
                }}>
                  {med.stripImageData ? (
                    <img
                      src={med.stripImageData}
                      alt={med.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <span style={{ fontSize: compact ? '22px' : '28px' }}>💊</span>
                  )}
                </div>

                {/* Medicine Details */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '4px' }}>
                    <span className="tag-badge" style={{ backgroundColor: '#EDE9FE', color: 'var(--primary-purple)', fontSize: 'calc(10px * var(--font-scale))', padding: '2px 8px' }}>
                      {slotMeta.icon} {lang === 'hi' ? slotMeta.labelHi : slotMeta.labelEn} • {med.scheduledTime || slotMeta.defaultTime}
                    </span>
                  </div>
                  <div style={{ fontWeight: '800', fontSize: compact ? '14px' : '15px', color: 'var(--text-dark)', wordBreak: 'break-word' }}>
                    {med.name}
                  </div>
                  {med.dosage && (
                    <div style={{ fontSize: 'calc(12px * var(--font-scale))', fontWeight: '700', color: '#475569', marginTop: '2px' }}>
                      {med.dosage}
                    </div>
                  )}
                  {med.instructions && (
                    <div style={{ fontSize: 'calc(12px * var(--font-scale))', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {med.instructions}
                    </div>
                  )}

                  {editable && (
                    <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(med)}
                        style={{ padding: '4px 10px', borderRadius: '8px', border: '1px solid var(--primary-purple)', backgroundColor: 'white', color: 'var(--primary-purple)', fontWeight: '700', fontSize: 'calc(11px * var(--font-scale))', cursor: 'pointer' }}
                      >
                        ✏️ {lang === 'hi' ? 'संपादित' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(med.id)}
                        style={{ padding: '4px 10px', borderRadius: '8px', border: '1px solid #FCA5A5', backgroundColor: '#FEF2F2', color: '#B91C1C', fontWeight: '700', fontSize: 'calc(11px * var(--font-scale))', cursor: 'pointer' }}
                      >
                        🗑️
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const labelStyle = { display: 'block', fontSize: 'calc(12px * var(--font-scale))', fontWeight: '700', color: 'var(--primary-purple)', marginBottom: '4px' };
const inputStyle = { width: '100%', padding: '8px 10px', borderRadius: '10px', border: '1.5px solid #CBD5E1', fontSize: 'calc(13px * var(--font-scale))', fontFamily: 'inherit', boxSizing: 'border-box' };
