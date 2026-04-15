// Kokoro TTS Worker - ESM module for generating speech
// Called by server.js as a subprocess

import { KokoroTTS } from 'kokoro-js';

// WAV encoding helper
function float32ToWav(samples, sampleRate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  // WAV header
  const writeString = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeString(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  // Convert float32 to int16
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    offset += 2;
  }

  return Buffer.from(buffer);
}

// Read input from stdin
let inputData = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', d => inputData += d);
process.stdin.on('end', async () => {
  try {
    const { text, voice, speed, action } = JSON.parse(inputData);

    const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
      dtype: 'q8',
      device: 'cpu',
    });

    if (action === 'voices') {
      process.stdout.write(JSON.stringify({ success: true, voices: tts.voices }));
      process.exit(0);
      return;
    }

    // Generate speech
    const audio = await tts.generate(text, {
      voice: voice || 'af_heart',
      speed: speed || 1,
    });

    // Convert to WAV buffer
    const wavBuffer = float32ToWav(audio.audio, audio.sampling_rate);

    process.stdout.write(JSON.stringify({
      success: true,
      audio: wavBuffer.toString('base64'),
      sampleRate: audio.sampling_rate,
    }));
    process.exit(0);
  } catch (err) {
    process.stderr.write(err.stack || err.message);
    process.stdout.write(JSON.stringify({ success: false, error: err.message }));
    process.exit(1);
  }
});
