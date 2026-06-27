import type { ApiConfig, ImageProcessConfig } from './types';

const IS_DEV = import.meta.env.DEV;
const VOLC_PROXY_PATH = '/api/volc';
const VOLC_DIRECT_BASE = 'https://ark.cn-beijing.volces.com/api/v3';

export type SeedreamSize = '1:1' | '16:9' | '9:16' | '4:3' | '3:4';
export type SeedanceRatio = '1:1' | '16:9' | '9:16' | '4:3' | '3:4' | '21:9';

const SEEDREAM_SIZE_MAP: Record<SeedreamSize, string> = {
  '1:1': '2048x2048',
  '4:3': '2304x1728',
  '3:4': '1728x2304',
  '16:9': '2848x1600',
  '9:16': '1600x2848',
};

function resolveApiBase(configuredBase: string): string {
  if (IS_DEV) {
    return VOLC_PROXY_PATH;
  }
  if (!configuredBase || configuredBase.trim() === '') {
    return VOLC_DIRECT_BASE;
  }
  return configuredBase.replace(/\/+$/, '');
}

function getSeedreamBase(config: ApiConfig): string {
  return resolveApiBase(config.seedreamBaseUrl);
}

function getSeedanceBase(config: ApiConfig): string {
  return resolveApiBase(config.seedanceBaseUrl);
}

async function pollTask(
  getUrl: string,
  headers: Record<string, string>,
  maxAttempts = 180,
  intervalMs = 2000
): Promise<string> {
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
    const response = await fetch(getUrl, { headers });
    if (!response.ok) throw new Error(`轮询失败: ${response.status}`);
    const status = await response.json();
    if (status.status === 'succeeded') {
      const videoUrl = status.content?.video_url
        || status.output?.video_url
        || status.video_url
        || status.output?.video?.url
        || status.videos?.[0]?.url
        || status.data?.video_url;
      if (typeof videoUrl === 'string' && videoUrl) return videoUrl;
      if (status.content?.video_url) return status.content.video_url;
    }
    if (status.status === 'failed' || status.status === 'expired' || status.error) {
      const errMsg = status.error?.message || status.error || status.failure_reason || '未知错误';
      throw new Error(`任务失败: ${errMsg}`);
    }
  }
  throw new Error('生成超时，请稍后重试');
}

export async function fetchAvailableModels(
  baseUrl: string,
  apiKey: string,
  type: 'image' | 'video'
): Promise<string[]> {
  const resolvedBase = IS_DEV ? VOLC_PROXY_PATH : (baseUrl || VOLC_DIRECT_BASE).replace(/\/+$/, '');
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    const response = await fetch(`${resolvedBase}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!response.ok) {
      return type === 'image'
        ? ['doubao-seedream-4-5-251128', 'doubao-seedream-4-0-250828', 'doubao-seedream-3-0-t2i-250415']
        : ['doubao-seedance-1-5-pro-250928', 'doubao-seedance-1-0-pro-250528', 'doubao-seedance-1-0-pro-fast-251015'];
    }
    const data = await response.json();
    const models: string[] = [];
    if (data.data) {
      for (const m of data.data) {
        if (m.id) models.push(m.id);
      }
    }
    if (models.length === 0) {
      return type === 'image'
        ? ['doubao-seedream-4-5-251128', 'doubao-seedream-4-0-250828', 'doubao-seedream-3-0-t2i-250415']
        : ['doubao-seedance-1-5-pro-250928', 'doubao-seedance-1-0-pro-250528', 'doubao-seedance-1-0-pro-fast-251015'];
    }
    return models;
  } catch {
    return type === 'image'
      ? ['doubao-seedream-4-5-251128', 'doubao-seedream-4-0-250828', 'doubao-seedream-3-0-t2i-250415']
      : ['doubao-seedance-1-5-pro-250928', 'doubao-seedance-1-0-pro-250528', 'doubao-seedance-1-0-pro-fast-251015'];
  }
}

export async function callSeedream(
  config: ApiConfig,
  prompt: string,
  aspectRatio: SeedreamSize = '1:1',
  negativePrompt?: string
): Promise<string> {
  if (!config.seedreamApiKey) throw new Error('请先配置 Seedream API Key');
  const base = getSeedreamBase(config);
  const sizeValue = SEEDREAM_SIZE_MAP[aspectRatio] || '2048x2048';
  const body: Record<string, unknown> = {
    model: config.seedreamModel,
    prompt,
    size: sizeValue,
    response_format: 'url',
    watermark: false,
    sequential_image_generation: 'disabled',
  };
  if (negativePrompt && negativePrompt.trim()) {
    body.negative_prompt = negativePrompt;
  }
  const response = await fetch(`${base}/images/generations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.seedreamApiKey}`,
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Seedream API 错误: ${response.status} ${errText.slice(0, 300)}`);
  }
  const data = await response.json();
  const url = data.data?.[0]?.url || data.images?.[0]?.url;
  if (!url) throw new Error('Seedream 未返回图片地址');
  return url;
}

export interface SeedanceOptions {
  duration?: 5 | 10;
  ratio?: SeedanceRatio;
  resolution?: '480p' | '720p' | '1080p';
}

export async function callSeedance(
  config: ApiConfig,
  prompt: string,
  imageRef?: string,
  options: SeedanceOptions = {}
): Promise<string> {
  if (!config.seedanceApiKey) throw new Error('请先配置 Seedance API Key');
  const base = getSeedanceBase(config);
  const { duration = 5, ratio = '1:1', resolution = '720p' } = options;

  const content: Array<Record<string, unknown>> = [
    { type: 'text', text: prompt },
  ];
  if (imageRef) {
    content.unshift({
      type: 'image_url',
      image_url: { url: imageRef },
      role: 'first_frame',
    });
  }

  const body: Record<string, unknown> = {
    model: config.seedanceModel,
    content,
    duration,
    ratio,
    resolution,
    camera_fixed: true,
    generate_audio: false,
    watermark: false,
  };

  const createResponse = await fetch(`${base}/contents/generations/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.seedanceApiKey}`,
    },
    body: JSON.stringify(body),
  });
  if (!createResponse.ok) {
    const errText = await createResponse.text().catch(() => '');
    throw new Error(`Seedance API 错误: ${createResponse.status} ${errText.slice(0, 300)}`);
  }
  const task = await createResponse.json();
  const taskId = task.id;
  if (!taskId) throw new Error('Seedance 未返回任务ID');
  return pollTask(
    `${base}/contents/generations/tasks/${taskId}`,
    { Authorization: `Bearer ${config.seedanceApiKey}` }
  );
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图片加载失败'));
    img.src = url;
  });
}

function imageDataToCanvas(imageData: ImageData): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = imageData.width;
  canvas.height = imageData.height;
  const ctx = canvas.getContext('2d')!;
  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

function canvasToImageData(canvas: HTMLCanvasElement): ImageData {
  return canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
}

export function resizeImageData(imageData: ImageData, targetW: number, targetH: number): ImageData {
  const src = imageDataToCanvas(imageData);
  const dst = document.createElement('canvas');
  dst.width = targetW;
  dst.height = targetH;
  const ctx = dst.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0, targetW, targetH);
  return canvasToImageData(dst);
}

export function pixelateImageData(imageData: ImageData, pixelSize: number): ImageData {
  const w = imageData.width;
  const h = imageData.height;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.putImageData(imageData, 0, 0);

  const smallCanvas = document.createElement('canvas');
  smallCanvas.width = pixelSize;
  smallCanvas.height = pixelSize;
  const smallCtx = smallCanvas.getContext('2d')!;
  smallCtx.imageSmoothingEnabled = false;
  smallCtx.drawImage(canvas, 0, 0, pixelSize, pixelSize);

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(smallCanvas, 0, 0, w, h);

  return canvasToImageData(canvas);
}

export function quantizeColors(imageData: ImageData, levels: number): ImageData {
  const data = new Uint8ClampedArray(imageData.data);
  const step = 255 / (levels - 1);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 10) continue;
    data[i] = Math.round(data[i] / step) * step;
    data[i + 1] = Math.round(data[i + 1] / step) * step;
    data[i + 2] = Math.round(data[i + 2] / step) * step;
  }
  return new ImageData(data, imageData.width, imageData.height);
}

export function addOutline(imageData: ImageData, width: number, color: [number, number, number] = [0, 0, 0]): ImageData {
  const w = imageData.width;
  const h = imageData.height;
  const src = imageData.data;
  const dst = new Uint8ClampedArray(src);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      if (src[idx + 3] > 20) continue;

      let isEdge = false;
      for (let dy = -width; dy <= width && !isEdge; dy++) {
        for (let dx = -width; dx <= width && !isEdge; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const nIdx = (ny * w + nx) * 4;
          if (src[nIdx + 3] > 50) {
            isEdge = true;
          }
        }
      }

      if (isEdge) {
        dst[idx] = color[0];
        dst[idx + 1] = color[1];
        dst[idx + 2] = color[2];
        dst[idx + 3] = 255;
      }
    }
  }
  return new ImageData(dst, w, h);
}

export function removeWatermark(imageData: ImageData): ImageData {
  const w = imageData.width;
  const h = imageData.height;
  const data = new Uint8ClampedArray(imageData.data);
  const watermarkHeight = Math.floor(h * 0.08);
  const watermarkWidth = Math.floor(w * 0.4);
  const startY = h - watermarkHeight;
  const startX = w - watermarkWidth;

  for (let y = startY; y < h; y++) {
    for (let x = startX; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const isLight = r > 200 && g > 200 && b > 200;
      const isSemiTransparent = data[idx + 3] < 200 && data[idx + 3] > 30;
      if (isLight || isSemiTransparent) {
        let sampleR = 0, sampleG = 0, sampleB = 0, count = 0;
        for (let dy = -3; dy <= 3; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            const nx = x + dx;
            const ny = y + dy - watermarkHeight;
            if (ny >= 0 && ny < h && nx >= 0 && nx < w) {
              const sIdx = (ny * w + nx) * 4;
              if (data[sIdx + 3] > 200) {
                sampleR += data[sIdx];
                sampleG += data[sIdx + 1];
                sampleB += data[sIdx + 2];
                count++;
              }
            }
          }
        }
        if (count > 0) {
          data[idx] = sampleR / count;
          data[idx + 1] = sampleG / count;
          data[idx + 2] = sampleB / count;
          data[idx + 3] = 255;
        }
      }
    }
  }
  return new ImageData(data, w, h);
}

export function processImageData(imageData: ImageData, config: ImageProcessConfig): ImageData {
  let result = imageData;

  if (config.removeWatermark) {
    result = removeWatermark(result);
  }

  let targetW = config.targetWidth;
  let targetH = config.targetHeight;
  if (config.keepAspectRatio) {
    const ratio = imageData.width / imageData.height;
    if (targetW / targetH > ratio) {
      targetW = Math.round(targetH * ratio);
    } else {
      targetH = Math.round(targetW / ratio);
    }
  }
  if (targetW !== result.width || targetH !== result.height) {
    result = resizeImageData(result, targetW, targetH);
  }

  if (config.pixelate) {
    result = pixelateImageData(result, config.pixelSize);
  }

  if (config.colorReduction) {
    result = quantizeColors(result, config.colorLevels);
  }

  if (config.outline) {
    result = addOutline(result, config.outlineWidth);
  }

  return result;
}

export async function processImageFromUrl(url: string, config: ImageProcessConfig): Promise<ImageData> {
  const img = await loadImage(url);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return processImageData(imageData, config);
}

export async function extractFramesFromVideo(
  videoUrl: string,
  targetFrameCount: number
): Promise<ImageData[]> {
  const video = document.createElement('video');
  video.crossOrigin = 'anonymous';
  video.src = videoUrl;
  video.muted = true;
  video.playsInline = true;

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('视频加载超时')), 30000);
    video.addEventListener('loadeddata', () => { clearTimeout(timer); resolve(); }, { once: true });
    video.addEventListener('error', () => { clearTimeout(timer); reject(new Error('视频加载失败')); }, { once: true });
  });

  await new Promise<void>((resolve) => {
    const t = setTimeout(resolve, 500);
    video.addEventListener('canplaythrough', () => { clearTimeout(t); resolve(); }, { once: true });
  });

  const w = video.videoWidth;
  const h = video.videoHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法创建Canvas上下文');

  const frames: ImageData[] = [];
  const duration = Math.min(video.duration || 3, 10);
  const interval = duration / targetFrameCount;

  for (let i = 0; i < targetFrameCount; i++) {
    video.currentTime = Math.min(i * interval + 0.01, duration - 0.05);
    await new Promise<void>((resolve) => {
      const onSeeked = () => { video.removeEventListener('seeked', onSeeked); resolve(); };
      video.addEventListener('seeked', onSeeked);
      setTimeout(resolve, 500);
    });
    ctx.drawImage(video, 0, 0, w, h);
    frames.push(ctx.getImageData(0, 0, w, h));
  }

  video.src = '';
  return frames;
}

export async function extractFramesFromVideoElement(
  video: HTMLVideoElement,
  targetFrameCount: number
): Promise<ImageData[]> {
  const w = video.videoWidth;
  const h = video.videoHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法创建Canvas上下文');

  const frames: ImageData[] = [];
  const duration = Math.min(video.duration || 3, 10);
  const interval = duration / targetFrameCount;

  for (let i = 0; i < targetFrameCount; i++) {
    video.currentTime = Math.min(i * interval + 0.01, duration - 0.05);
    await new Promise<void>((resolve) => {
      const onSeeked = () => { video.removeEventListener('seeked', onSeeked); resolve(); };
      video.addEventListener('seeked', onSeeked);
      setTimeout(resolve, 300);
    });
    ctx.drawImage(video, 0, 0, w, h);
    frames.push(ctx.getImageData(0, 0, w, h));
  }

  return frames;
}

export function applyChromaKey(
  frames: ImageData[],
  keyColor: string,
  tolerance: number,
  feather: number
): ImageData[] {
  const hex = keyColor.replace('#', '');
  const keyR = parseInt(hex.slice(0, 2), 16);
  const keyG = parseInt(hex.slice(2, 4), 16);
  const keyB = parseInt(hex.slice(4, 6), 16);

  return frames.map((frame) => {
    const canvas = document.createElement('canvas');
    canvas.width = frame.width;
    canvas.height = frame.height;
    const ctx = canvas.getContext('2d')!;
    ctx.putImageData(frame, 0, 0);
    const imgData = ctx.getImageData(0, 0, frame.width, frame.height);
    const data = imgData.data;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const dist = Math.sqrt(
        Math.pow(r - keyR, 2) + Math.pow(g - keyG, 2) + Math.pow(b - keyB, 2)
      );
      if (dist < tolerance) {
        if (feather > 0 && dist > tolerance - feather) {
          const ratio = (dist - (tolerance - feather)) / feather;
          data[i + 3] = Math.min(data[i + 3], ratio * 255);
        } else {
          data[i + 3] = 0;
        }
      }
    }
    return imgData;
  });
}

export function processFramesBatch(frames: ImageData[], config: ImageProcessConfig): ImageData[] {
  return frames.map(frame => processImageData(frame, config));
}

async function testEndpoint(base: string, apiKey: string, label: string): Promise<{ ok: boolean; message: string }> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    const response = await fetch(`${base}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (response.ok || response.status === 401 || response.status === 403) {
      if (response.ok) return { ok: true, message: `${label} API 连接成功` };
      return { ok: false, message: `认证失败: HTTP ${response.status}，请检查 API Key` };
    }
    return { ok: false, message: `连接失败: HTTP ${response.status}` };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes('abort') || msg.includes('timeout')) {
      return { ok: false, message: '连接超时，请检查网络或端点' };
    }
    if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
      return { ok: false, message: `网络错误: ${msg}（开发环境请确认Vite代理已启动）` };
    }
    return { ok: false, message: `网络错误: ${msg}` };
  }
}

export async function testSeedreamConfig(config: ApiConfig): Promise<{ ok: boolean; message: string }> {
  if (!config.seedreamApiKey) return { ok: false, message: '请输入 API Key' };
  const base = getSeedreamBase(config);
  return testEndpoint(base, config.seedreamApiKey, 'Seedream');
}

export async function testSeedanceConfig(config: ApiConfig): Promise<{ ok: boolean; message: string }> {
  if (!config.seedanceApiKey) return { ok: false, message: '请输入 API Key' };
  const base = getSeedanceBase(config);
  return testEndpoint(base, config.seedanceApiKey, 'Seedance');
}
