import { NextRequest, NextResponse } from 'next/server';
import { ttsAi } from '@/lib/gemini';

function getWavDurationSec(wavBuffer: Buffer): number {
  try {
    if (wavBuffer.length > 44 && wavBuffer.toString('ascii', 0, 4) === 'RIFF') {
      const byteRate = wavBuffer.readUInt32LE(28);
      // Scan chunks for 'data'
      let offset = 12;
      while (offset + 8 <= wavBuffer.length) {
        const chunkId = wavBuffer.toString('ascii', offset, offset + 4);
        const chunkSize = wavBuffer.readUInt32LE(offset + 4);
        if (chunkId === 'data' && byteRate > 0) {
          return Math.max(1.2, Number((chunkSize / byteRate).toFixed(2)));
        }
        offset += 8 + chunkSize;
      }
      if (byteRate > 0) {
        return Math.max(1.2, Number(((wavBuffer.length - 44) / byteRate).toFixed(2)));
      }
    }
  } catch {
    // fallback below
  }
  // Gemini 3.8 TTS default: 24kHz mono 16-bit = 48000 bytes/sec
  return Math.max(1.2, Number((Math.max(0, wavBuffer.length - 44) / 48000).toFixed(2)));
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    const voiceName = typeof body?.voiceName === 'string' ? body.voiceName : 'Puck';
    const language = body?.language === 'english' ? 'english' : 'hinglish';

    if (!text) {
      return NextResponse.json({ error: 'Voiceover text is required.' }, { status: 400 });
    }

    const style =
      language === 'hinglish'
        ? 'Young-adult male tech reel narrator, brisk energetic steady pace, crisp pronunciation of Roman Urdu Hinglish with English tech words, no long pauses'
        : 'Young-adult tech reel narrator, brisk energetic steady pace, crisp pronunciation, no long pauses';

    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text,
              speechMetadata: {
                style,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      return NextResponse.json(
        { error: 'TTS model returned no audio data.' },
        { status: 502 }
      );
    }

    const wavBuffer = Buffer.from(base64Audio, 'base64');
    const durationSec = getWavDurationSec(wavBuffer);

    return NextResponse.json({
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
      durationSec,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'TTS generation failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
