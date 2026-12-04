import { MediaAsset } from '@/types/video';

// Generate a synthetic WAV file using Web Audio API
export async function generateSyntheticAudio(type: 'synthwave' | 'ambient' | 'impact'): Promise<Blob> {
  const sampleRate = 44100;
  let duration = 6; // seconds
  if (type === 'impact') duration = 2.5;

  const offlineCtx = new OfflineAudioContext(2, sampleRate * duration, sampleRate);

  if (type === 'synthwave') {
    // Synth chord progression + bassline
    const chords = [
      [220, 261.63, 329.63], // Am
      [174.61, 220, 261.63], // F
      [196, 246.94, 293.66], // G
      [164.81, 196, 246.94], // Em
    ];

    chords.forEach((chord, chordIdx) => {
      const startTime = chordIdx * 1.5;
      chord.forEach((freq) => {
        const osc = offlineCtx.createOscillator();
        const gain = offlineCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(0.08, startTime + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 1.45);

        osc.connect(gain);
        gain.connect(offlineCtx.destination);
        osc.start(startTime);
        osc.stop(startTime + 1.5);
      });

      // Simple Kick beat
      const kick = offlineCtx.createOscillator();
      const kickGain = offlineCtx.createGain();
      kick.frequency.setValueAtTime(150, startTime);
      kick.frequency.exponentialRampToValueAtTime(30, startTime + 0.2);
      kickGain.gain.setValueAtTime(0.4, startTime);
      kickGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.3);
      kick.connect(kickGain);
      kickGain.connect(offlineCtx.destination);
      kick.start(startTime);
      kick.stop(startTime + 0.35);
    });
  } else if (type === 'ambient') {
    // Dreamy pad
    const freqs = [130.81, 164.81, 196.00, 246.94, 293.66];
    freqs.forEach((f, i) => {
      const osc = offlineCtx.createOscillator();
      const gain = offlineCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, 0);

      gain.gain.setValueAtTime(0, 0);
      gain.gain.linearRampToValueAtTime(0.06, 1.5 + i * 0.2);
      gain.gain.linearRampToValueAtTime(0.06, 4.0);
      gain.gain.exponentialRampToValueAtTime(0.001, duration);

      osc.connect(gain);
      gain.connect(offlineCtx.destination);
      osc.start(0);
      osc.stop(duration);
    });
  } else {
    // Cinematic Whoosh + Impact
    const noiseBuffer = offlineCtx.createBuffer(1, sampleRate * 1.5, sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseBuffer.length; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = offlineCtx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    const filter = offlineCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(200, 0);
    filter.frequency.exponentialRampToValueAtTime(2500, 1.0);
    filter.frequency.exponentialRampToValueAtTime(100, 1.5);

    const noiseGain = offlineCtx.createGain();
    noiseGain.gain.setValueAtTime(0.01, 0);
    noiseGain.gain.linearRampToValueAtTime(0.3, 1.0);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, 1.5);

    whiteNoise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(offlineCtx.destination);
    whiteNoise.start(0);

    // Deep sub-drop
    const sub = offlineCtx.createOscillator();
    const subGain = offlineCtx.createGain();
    sub.frequency.setValueAtTime(110, 1.0);
    sub.frequency.exponentialRampToValueAtTime(35, 2.4);
    subGain.gain.setValueAtTime(0.5, 1.0);
    subGain.gain.exponentialRampToValueAtTime(0.001, 2.5);
    sub.connect(subGain);
    subGain.connect(offlineCtx.destination);
    sub.start(1.0);
    sub.stop(2.5);
  }

  const renderedBuffer = await offlineCtx.startRendering();
  return bufferToWave(renderedBuffer, renderedBuffer.length);
}

// Convert AudioBuffer to WAV Blob
function bufferToWave(abuffer: AudioBuffer, len: number): Blob {
  const numOfChan = abuffer.numberOfChannels;
  const length = len * numOfChan * 2 + 44;
  const out = new DataView(new ArrayBuffer(length));
  const channels: Float32Array[] = [];
  let sample: number;
  let offset = 0;
  let pos = 0;

  function setUint16(data: number) {
    out.setUint16(pos, data, true);
    pos += 2;
  }

  function setUint32(data: number) {
    out.setUint32(pos, data, true);
    pos += 4;
  }

  // write WAVE header
  setUint32(0x46464952); // "RIFF"
  setUint32(length - 8); // file length - 8
  setUint32(0x45564157); // "WAVE"

  setUint32(0x20746d66); // "fmt " chunk
  setUint32(16); // length = 16
  setUint16(1); // PCM (uncompressed)
  setUint16(numOfChan);
  setUint32(abuffer.sampleRate);
  setUint32(abuffer.sampleRate * 2 * numOfChan); // avg. bytes/sec
  setUint16(numOfChan * 2); // block-align
  setUint16(16); // 16-bit

  setUint32(0x61746164); // "data" - chunk
  setUint32(length - pos - 4); // chunk length

  for (let i = 0; i < abuffer.numberOfChannels; i++) {
    channels.push(abuffer.getChannelData(i));
  }

  while (pos < length) {
    for (let i = 0; i < numOfChan; i++) {
      sample = Math.max(-1, Math.min(1, channels[i][offset]));
      sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0;
      out.setInt16(pos, sample, true);
      pos += 2;
    }
    offset++;
  }

  return new Blob([out.buffer], { type: 'audio/wav' });
}

// Generate animated video loop via canvas stream & MediaRecorder
export async function generateSyntheticVideo(theme: 'neon' | 'sunset' | 'matrix'): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d')!;

  const drawFrame = (frame: number, fps: number) => {
    const t = frame / fps;

    // Draw frame based on theme
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (theme === 'neon') {
      // Glowing animated grid & horizon sun
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, '#0f172a');
      gradient.addColorStop(0.6, '#3b0764');
      gradient.addColorStop(1, '#020617');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Synth Sun
      const sunY = 160 + Math.sin(t * 1.5) * 10;
      const sunGrad = ctx.createRadialGradient(320, sunY, 10, 320, sunY, 80);
      sunGrad.addColorStop(0, '#f43f5e');
      sunGrad.addColorStop(0.8, '#ec4899');
      sunGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(320, sunY, 70, 0, Math.PI * 2);
      ctx.fill();

      // Perspective grid lines
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = -200; x <= 840; x += 60) {
        ctx.moveTo(320, 200);
        ctx.lineTo(x + (x - 320) * 1.2, 360);
      }
      for (let y = 200; y < 360; y += 20) {
        const py = y + ((frame * 2) % 20);
        if (py < 360) {
          ctx.moveTo(0, py);
          ctx.lineTo(640, py);
        }
      }
      ctx.stroke();

      // Label
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('NEON HORIZON', 320, 70);
    } else if (theme === 'sunset') {
      // Warm cinematic gradient
      const bg = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      const shift = Math.sin(t * 1.2) * 0.2;
      bg.addColorStop(0, `rgb(${Math.round(240 + shift * 10)}, ${Math.round(110 + shift * 20)}, 60)`);
      bg.addColorStop(0.5, '#7c2d12');
      bg.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Rolling wave hills
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      ctx.moveTo(0, 360);
      for (let x = 0; x <= 640; x += 10) {
        const y = 240 + Math.sin(x * 0.015 + t * 2) * 25 + Math.cos(x * 0.03 - t) * 15;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(640, 360);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GOLDEN HOUR SCENE', 320, 80);
    } else {
      // Digital cyber wave
      ctx.fillStyle = '#030712';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < 40; i++) {
        const x = (i * 16 + frame * 3) % 640;
        const h = 40 + Math.sin(i * 0.4 + t * 4) * 35;
        ctx.fillStyle = i % 2 === 0 ? '#3b82f6' : '#10b981';
        ctx.fillRect(x, 180 - h / 2, 8, h);
      }

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DIGITAL FREQUENCY', 320, 80);
    }
  };

  const fps = 30;
  // Render initial frame before starting capture
  drawFrame(0, fps);

  const mimeCandidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ];
  const selectedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

  const stream = canvas.captureStream(fps);
  const mediaRecorder = new MediaRecorder(stream, {
    mimeType: selectedMime,
    videoBitsPerSecond: 2500000,
  });

  const chunks: Blob[] = [];
  mediaRecorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve) => {
    mediaRecorder.onstop = () => {
      const outputType = mediaRecorder.mimeType || selectedMime;
      resolve(new Blob(chunks, { type: outputType }));
    };

    mediaRecorder.start(100);

    const totalFrames = fps * 4; // 4 seconds video clip
    let frame = 0;

    const interval = setInterval(() => {
      frame++;
      drawFrame(frame, fps);

      if (frame >= totalFrames) {
        clearInterval(interval);
        if (mediaRecorder.state !== 'inactive') {
          mediaRecorder.stop();
        }
      }
    }, 1000 / fps);
  });
}

// Generate sample static high-res graphic image
export function generateSampleGraphic(title: string, sub: string, color1: string, color2: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1920, 1080);
  grad.addColorStop(0, color1);
  grad.addColorStop(1, color2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1920, 1080);

  // Subtle geometric background circles
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(960, 540, 420, 0, Math.PI * 2);
  ctx.arc(960, 540, 260, 0, Math.PI * 2);
  ctx.stroke();

  // Glass card
  ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
  ctx.beginPath();
  ctx.roundRect(460, 360, 1000, 360, 32);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Typography
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 72px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 960, 520);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.font = '500 36px sans-serif';
  ctx.fillText(sub, 960, 600);

  return canvas.toDataURL('image/jpeg', 0.92);
}
