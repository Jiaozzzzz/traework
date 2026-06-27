export type ArtStyle = 'pixel' | 'anime' | 'realistic';

export type PixelSize = 64 | 128 | 256 | 512;

export type BackgroundColor = 'green' | 'transparent' | 'white';

export interface ImageProcessConfig {
  pixelate: boolean;
  pixelSize: PixelSize;
  colorReduction: boolean;
  colorLevels: number;
  removeWatermark: boolean;
  outline: boolean;
  outlineWidth: number;
  targetWidth: number;
  targetHeight: number;
  keepAspectRatio: boolean;
}

export interface SpriteAction {
  name: string;
  frames: ImageData[];
  originalFrames: ImageData[];
  fps: number;
}

export interface ApiConfig {
  seedreamApiKey: string;
  seedreamBaseUrl: string;
  seedreamModel: string;
  seedanceApiKey: string;
  seedanceBaseUrl: string;
  seedanceModel: string;
  availableSeedreamModels: string[];
  availableSeedanceModels: string[];
}

export type InputSource = 'prompt' | 'upload_image' | 'upload_video';

export type WorkflowStep = 'input' | 'image_generated' | 'video_generated' | 'frames_extracted';

export interface UploadedMedia {
  type: 'image' | 'video';
  url: string;
  file?: File;
}

export interface ModelInfo {
  id: string;
  name?: string;
}

export const DEFAULT_IMAGE_PROCESS: ImageProcessConfig = {
  pixelate: false,
  pixelSize: 256,
  colorReduction: false,
  colorLevels: 16,
  removeWatermark: false,
  outline: false,
  outlineWidth: 1,
  targetWidth: 512,
  targetHeight: 512,
  keepAspectRatio: true,
};

export const DEFAULT_API_CONFIG: ApiConfig = {
  seedreamApiKey: '',
  seedreamBaseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
  seedreamModel: 'doubao-seedream-4-5-251128',
  seedanceApiKey: '',
  seedanceBaseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
  seedanceModel: 'doubao-seedance-1-5-pro-250928',
  availableSeedreamModels: [],
  availableSeedanceModels: [],
};

export const DEFAULT_ACTION_ID = 'idle';
export const DEFAULT_BG_COLOR: BackgroundColor = 'green';
