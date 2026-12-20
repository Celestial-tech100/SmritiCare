// Bundled offline-ready soothing devotional MP3 tracks (served from /public/audio/).

export const BHAJAN_TRACKS = [
  {
    id: 'om_chanting',
    src: '/audio/om-chanting.mp3',
    icon: '🪔',
    titleEn: 'Om Chanting',
    titleHi: 'ॐ शांति जप',
    descEn: 'Peaceful Om chanting for deep calm, relaxation & sleep',
    descHi: 'मन की शांति और गहरी नींद के लिए पावन ॐ जप',
    accent: '#4A2882',
    bg: '#F3E8FF',
    border: '#D8B4FE'
  },
  {
    id: 'achyutam_keshavam',
    src: '/audio/achyutam-keshavam.mp3',
    icon: '🪈',
    titleEn: 'Achyutam Keshavam',
    titleHi: 'अच्युतम केशवम भजन',
    descEn: 'Beloved soothing Krishna bhajan ideal for evening calm',
    descHi: 'शाम के सुकून और शांति के लिए मधुर कृष्ण भजन',
    accent: '#0288D1',
    bg: '#E0F2FE',
    border: '#7DD3FC'
  },
  {
    id: 'aanand_srot',
    src: '/audio/aanand-srot-bhajan.mp3',
    icon: '🌸',
    titleEn: 'Aanand Srot Bah Raha',
    titleHi: 'आनंद स्रोत बह रहा भजन',
    descEn: 'Warm devotional bhajan to lift mood and bring comfort',
    descHi: 'प्रसन्नता और आत्मिक सुकून के लिए मधुर भक्ति भजन',
    accent: '#B45309',
    bg: '#FEF3C7',
    border: '#FCD34D'
  }
];

class BhajanAudioEngine {
  constructor() {
    this.audio = null;
    this.currentTrack = null;
    this.volume = 0.65;
  }

  setVolume(vol) {
    const clamped = Math.max(0, Math.min(1, Number(vol)));
    this.volume = clamped;
    if (this.audio) {
      this.audio.volume = clamped;
    }
  }

  stop() {
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.audio.src = '';
      this.audio = null;
    }
    this.currentTrack = null;
  }

  start(trackId, volume = this.volume) {
    const track = BHAJAN_TRACKS.find((t) => t.id === trackId);
    if (!track) return false;
    this.stop();
    const audio = new Audio(track.src);
    audio.loop = true;
    audio.volume = Math.max(0, Math.min(1, Number(volume)));
    audio.preload = 'auto';
    this.audio = audio;
    this.currentTrack = trackId;
    audio.play().catch(() => {
      // Browser autoplay/file error handled gracefully by UI state
    });
    return true;
  }
}

export const bhajanAudio = new BhajanAudioEngine();
