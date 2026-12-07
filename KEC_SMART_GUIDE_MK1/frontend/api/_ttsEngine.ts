/**
 * Multi-Provider Neural Text-to-Speech Engine (/api/tts)
 * Priority:
 *  1. OpenAI TTS (`OPENAI_API_KEY`, `tts-1`, voice `nova`) if configured
 *  2. ElevenLabs (`ELEVENLABS_API_KEY`) if configured
 *  3. Gemini Neural TTS (`GEMINI_API_KEY`, `gemini-2.5-flash-preview-tts`, voice `Aoede`)
 *     Converts 24kHz 16-bit signed LE PCM into standard WAV so any browser <audio> plays it.
 */

export interface TtsEngineEnv {
  GEMINI_API_KEY?: string;
  OPENAI_API_KEY?: string;
  ELEVENLABS_API_KEY?: string;
  ELEVENLABS_VOICE_ID?: string;
}

export interface TtsEngineResult {
  statusCode: number;
  contentType: string;
  audioBuffer?: Buffer;
  error?: string;
}

function pcm16ToWav(pcmBuffer: Buffer, sampleRate = 24000, channels = 1): Buffer {
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * channels * 2;
  const blockAlign = channels * 2;

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // Linear PCM
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34); // Bits per sample
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);

  return Buffer.concat([header, pcmBuffer]);
}

export async function runNeuralTts(
  textRaw: string,
  languageRaw: string | undefined,
  env: TtsEngineEnv
): Promise<TtsEngineResult> {
  const cleanText = textRaw.replace(/[*_`#]/g, '').trim().slice(0, 1400);
  if (!cleanText) {
    return { statusCode: 400, contentType: 'application/json', error: 'Text is required.' };
  }

  // 1. OpenAI Natural Voice (if configured)
  if (env.OPENAI_API_KEY?.trim()) {
    try {
      const resp = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.OPENAI_API_KEY.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'tts-1',
          voice: 'nova',
          input: cleanText,
        }),
      });
      if (resp.ok) {
        const arr = await resp.arrayBuffer();
        return {
          statusCode: 200,
          contentType: 'audio/mpeg',
          audioBuffer: Buffer.from(arr),
        };
      }
    } catch {
      // Fall through to next provider
    }
  }

  // 2. ElevenLabs Natural Voice (if configured)
  if (env.ELEVENLABS_API_KEY?.trim()) {
    try {
      const voiceId = env.ELEVENLABS_VOICE_ID?.trim() || '21m00Tcm4TlvDq8ikWAM';
      const resp = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: {
          'xi-api-key': env.ELEVENLABS_API_KEY.trim(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: cleanText,
          model_id: 'eleven_multilingual_v2',
        }),
      });
      if (resp.ok) {
        const arr = await resp.arrayBuffer();
        return {
          statusCode: 200,
          contentType: 'audio/mpeg',
          audioBuffer: Buffer.from(arr),
        };
      }
    } catch {
      // Fall through to Gemini TTS
    }
  }

  // 3. Gemini Neural TTS (works directly with GEMINI_API_KEY!)
  if (env.GEMINI_API_KEY?.trim()) {
    try {
      const voiceName = languageRaw === 'ta' ? 'Kore' : 'Aoede';
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(
          env.GEMINI_API_KEY.trim()
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: cleanText }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
            },
          }),
        }
      );

      if (resp.ok) {
        const data = (await resp.json()) as {
          candidates?: Array<{
            content?: {
              parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }>;
            };
          }>;
        };
        const inline = data.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        if (inline?.data) {
          const pcm = Buffer.from(inline.data, 'base64');
          const wav = pcm16ToWav(pcm, 24000, 1);
          return {
            statusCode: 200,
            contentType: 'audio/wav',
            audioBuffer: wav,
          };
        }
      }
    } catch {
      // Fall through to unconfigured
    }
  }

  return {
    statusCode: 503,
    contentType: 'application/json',
    error: 'Neural TTS unavailable; use browser SpeechSynthesis fallback.',
  };
}
