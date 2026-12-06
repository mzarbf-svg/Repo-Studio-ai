import { NextRequest, NextResponse } from 'next/server';
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export async function POST(req: NextRequest) {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'reporeel-'));
  const inputPath = path.join(tmpDir, 'input.webm');
  const outputPath = path.join(tmpDir, 'output.mp4');

  try {
    const formData = await req.formData();
    const file = formData.get('video');

    if (!(file instanceof Blob)) {
      return NextResponse.json({ error: 'Missing recorded video file.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(inputPath, buffer);

    await execFileAsync(
      'ffmpeg',
      [
        '-y',
        '-i',
        inputPath,
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-crf',
        '19',
        '-pix_fmt',
        'yuv420p',
        '-r',
        '30',
        '-vf',
        'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-movflags',
        '+faststart',
        outputPath,
      ],
      { timeout: 120000 }
    );

    const mp4Buffer = await fs.readFile(outputPath);

    return new NextResponse(mp4Buffer, {
      status: 200,
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Disposition': 'attachment; filename="repo-reel-1080x1920.mp4"',
        'Content-Length': String(mp4Buffer.length),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'MP4 conversion failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}
