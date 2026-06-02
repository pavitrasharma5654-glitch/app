import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'videos');

export function ensureDir() {
  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export function getVideoPath(filename) {
  return path.join(UPLOAD_DIR, filename);
}

export async function saveVideoFile(file, preReadBuffer = null) {
  ensureDir();
  const id = uuidv4();
  const ext = (file.name?.split('.').pop() || 'mp4').toLowerCase();
  const filename = `${id}.${ext}`;
  const filepath = path.join(UPLOAD_DIR, filename);
  const buffer = preReadBuffer || Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(filepath, buffer);
  return {
    id,
    filename,
    size: buffer.length,
    contentType: file.type || 'video/mp4',
    originalName: file.name,
  };
}

export function deleteVideoFile(filename) {
  try {
    const p = path.join(UPLOAD_DIR, filename);
    if (fs.existsSync(p)) fs.unlinkSync(p);
    return true;
  } catch (e) { console.error('delete video error:', e); return false; }
}

export function streamVideo(filename, rangeHeader) {
  const filepath = path.join(UPLOAD_DIR, filename);
  if (!fs.existsSync(filepath)) return null;
  const stat = fs.statSync(filepath);
  const fileSize = stat.size;

  if (rangeHeader) {
    const parts = rangeHeader.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10) || 0;
    const end = parts[1] ? parseInt(parts[1], 10) : Math.min(start + 1024 * 1024 - 1, fileSize - 1);
    const chunkSize = end - start + 1;
    const stream = fs.createReadStream(filepath, { start, end });
    return { stream, start, end, chunkSize, fileSize, partial: true };
  }
  const stream = fs.createReadStream(filepath);
  return { stream, fileSize, partial: false };
}
