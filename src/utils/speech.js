// Web Speech API Voice Narrator (Bolti Smriti)
// Specially tuned for elderly ears: slower speech rate, clear pronunciation

class SpeechEngine {
  constructor() {
    this.enabled = true;
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  }

  setEnabled(val) {
    this.enabled = val;
    if (!val && this.synth) {
      this.synth.cancel();
    }
  }

  speak(text, lang = 'hi-IN') {
    if (!this.enabled || !this.synth) return;

    try {
      this.synth.cancel(); // Stop any pending speech

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.82; // Comfortably slow pace for elderly patients
      utterance.pitch = 1.0;

      // Select preferred voice if available
      const voices = this.synth.getVoices();
      if (lang.startsWith('hi')) {
        const hindiVoice = voices.find(v => v.lang.includes('hi') || v.lang.includes('IN'));
        if (hindiVoice) utterance.voice = hindiVoice;
        utterance.lang = 'hi-IN';
      } else {
        const engVoice = voices.find(v => v.lang.includes('en-IN') || v.lang.includes('en-GB') || v.lang.includes('en-US'));
        if (engVoice) utterance.voice = engVoice;
        utterance.lang = 'en-IN';
      }

      this.synth.speak(utterance);
    } catch {
      // Graceful fallback if unsupported
    }
  }

  stop() {
    if (this.synth) {
      this.synth.cancel();
    }
  }
}

export const speech = new SpeechEngine();
