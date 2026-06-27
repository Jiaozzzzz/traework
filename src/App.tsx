import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Sparkles,
  Settings,
  Download,
  Play,
  Pause,
  RefreshCw,
  Upload,
  Image as ImageIcon,
  Video as VideoIcon,
  Wand2,
  Scissors,
  Check,
  AlertCircle,
  Palette,
  Layers,
  ChevronRight,
  ImagePlus,
  Film,
  Grid3x3,
  Eye,
  EyeOff,
  Activity
} from 'lucide-react';
import JSZip from 'jszip';
import type { ApiConfig, SpriteAction, InputSource, UploadedMedia, ArtStyle, ImageProcessConfig, WorkflowStep, BackgroundColor } from './types';
import { DEFAULT_API_CONFIG, DEFAULT_IMAGE_PROCESS, DEFAULT_ACTION_ID, DEFAULT_BG_COLOR } from './types';
import {
  callSeedream,
  callSeedance,
  extractFramesFromVideo,
  extractFramesFromVideoElement,
  applyChromaKey,
  processImageFromUrl,
  processFramesBatch,
  type SeedreamSize,
  type SeedanceRatio,
} from './api';
import { buildImagePrompt, buildVideoPrompt, ACTION_PRESETS, buildNegativePrompt } from './prompts';
import { ApiManager } from './ApiManager';

function loadApiConfig(): ApiConfig {
  const stored = localStorage.getItem('spriteforge_api_config');
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      return { ...DEFAULT_API_CONFIG, ...parsed };
    } catch {
      return { ...DEFAULT_API_CONFIG };
    }
  }
  return { ...DEFAULT_API_CONFIG };
}

function loadImageProcessConfig(): ImageProcessConfig {
  const stored = localStorage.getItem('spriteforge_image_process');
  if (stored) {
    try {
      return { ...DEFAULT_IMAGE_PROCESS, ...JSON.parse(stored) };
    } catch {
      return { ...DEFAULT_IMAGE_PROCESS };
    }
  }
  return { ...DEFAULT_IMAGE_PROCESS };
}

const STEPS: { key: WorkflowStep; label: string; icon: typeof Wand2 }[] = [
  { key: 'input', label: '角色设定', icon: Sparkles },
  { key: 'image_generated', label: '生成图片', icon: ImagePlus },
  { key: 'video_generated', label: '生成视频', icon: Film },
  { key: 'frames_extracted', label: '序列帧导出', icon: Grid3x3 },
];

export default function App() {
  const [apiConfig, setApiConfig] = useState<ApiConfig>(() => loadApiConfig());
  const [showApiManager, setShowApiManager] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const [workflowStep, setWorkflowStep] = useState<WorkflowStep>('input');
  const [inputSource, setInputSource] = useState<InputSource>('prompt');
  const [artStyle, setArtStyle] = useState<ArtStyle>('anime');
  const [selectedActionId, setSelectedActionId] = useState(DEFAULT_ACTION_ID);
  const [bgColor, setBgColor] = useState<BackgroundColor>(DEFAULT_BG_COLOR);
  const [prompt, setPrompt] = useState('一个剑士角色，穿着轻甲，正面视角');
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const [uploadedMedia, setUploadedMedia] = useState<UploadedMedia | null>(null);
  const [imageSize, setImageSize] = useState<SeedreamSize>('1:1');
  const [videoRatio, setVideoRatio] = useState<SeedanceRatio>('1:1');
  const [videoDuration, setVideoDuration] = useState<5 | 10>(5);
  const [videoResolution, setVideoResolution] = useState<'480p' | '720p' | '1080p'>('720p');
  const [frameCount, setFrameCount] = useState(8);
  const [fps, setFps] = useState(12);
  const [imageProcess, setImageProcess] = useState<ImageProcessConfig>(() => loadImageProcessConfig());

  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [processedImageUrl, setProcessedImageUrl] = useState<string | null>(null);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);

  const [actions, setActions] = useState<SpriteAction[]>([]);
  const [selectedActionIdx, setSelectedActionIdx] = useState(0);
  const [currentFrameIdx, setCurrentFrameIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [previewScale, setPreviewScale] = useState(4);

  const [cutoutEnabled, setCutoutEnabled] = useState(true);
  const [chromaColor, setChromaColor] = useState('#00ff00');
  const [tolerance, setTolerance] = useState(80);
  const [feather, setFeather] = useState(10);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const hiddenVideoRef = useRef<HTMLVideoElement>(null);
  const playIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const selectedAction = ACTION_PRESETS.find(a => a.id === selectedActionId) || ACTION_PRESETS[0];
  const finalImagePrompt = buildImagePrompt(prompt, artStyle, selectedActionId, bgColor);
  const { prompt: finalVideoPrompt, negativePrompt: videoNegativePrompt } = buildVideoPrompt(prompt, artStyle, selectedActionId, bgColor);
  const imageNegativePrompt = buildNegativePrompt(artStyle);

  const triggerToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    localStorage.setItem('spriteforge_api_config', JSON.stringify(apiConfig));
  }, [apiConfig]);

  useEffect(() => {
    localStorage.setItem('spriteforge_image_process', JSON.stringify(imageProcess));
  }, [imageProcess]);

  useEffect(() => {
    if (selectedAction) {
      setFrameCount(selectedAction.recommendedFrames);
      setFps(selectedAction.recommendedFps);
    }
  }, [selectedActionId, selectedAction]);

  useEffect(() => {
    if (bgColor === 'green') {
      setChromaColor('#00ff00');
      setCutoutEnabled(true);
    } else if (bgColor === 'white') {
      setChromaColor('#ffffff');
      setCutoutEnabled(true);
    } else {
      setCutoutEnabled(false);
    }
  }, [bgColor]);

  useEffect(() => {
    if (!isPlaying || actions.length === 0) {
      if (playIntervalRef.current) {
        clearInterval(playIntervalRef.current);
        playIntervalRef.current = null;
      }
      return;
    }
    const action = actions[selectedActionIdx];
    if (!action) return;
    playIntervalRef.current = setInterval(() => {
      setCurrentFrameIdx(prev => (prev + 1) % action.frames.length);
    }, 1000 / fps);
    return () => {
      if (playIntervalRef.current) clearInterval(playIntervalRef.current);
    };
  }, [isPlaying, selectedActionIdx, actions, fps]);

  useEffect(() => {
    if (actions.length === 0) return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const action = actions[selectedActionIdx];
    if (!action) return;
    const frame = action.frames[currentFrameIdx % action.frames.length];
    if (!frame) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = frame.width;
    tempCanvas.height = frame.height;
    tempCanvas.getContext('2d')!.putImageData(frame, 0, 0);
    ctx.imageSmoothingEnabled = false;
    const displayW = frame.width * previewScale;
    const displayH = frame.height * previewScale;
    ctx.drawImage(tempCanvas, (canvas.width - displayW) / 2, (canvas.height - displayH) / 2, displayW, displayH);
  }, [actions, selectedActionIdx, currentFrameIdx, previewScale]);

  useEffect(() => {
    if (actions.length === 0) return;
    const updated = actions.map(action => {
      let frames = action.originalFrames;
      if (cutoutEnabled) {
        frames = applyChromaKey(frames, chromaColor, tolerance, feather);
      }
      frames = processFramesBatch(frames, imageProcess);
      return { ...action, frames };
    });
    setActions(updated);
    setCurrentFrameIdx(0);
  }, [cutoutEnabled, chromaColor, tolerance, feather, imageProcess]);

  const processAndSetImage = useCallback(async (url: string) => {
    setIsProcessingImage(true);
    try {
      const processed = await processImageFromUrl(url, imageProcess);
      const canvas = document.createElement('canvas');
      canvas.width = processed.width;
      canvas.height = processed.height;
      canvas.getContext('2d')!.putImageData(processed, 0, 0);
      const processedUrl = canvas.toDataURL('image/png');
      setProcessedImageUrl(processedUrl);
    } catch (err) {
      console.error('图片处理失败:', err);
      setProcessedImageUrl(url);
    }
    setIsProcessingImage(false);
  }, [imageProcess]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setUploadedMedia({ type: 'image', url, file });
    setGeneratedImageUrl(url);
    setGeneratedVideoUrl(null);
    setActions([]);
    setProcessedImageUrl(null);
    setWorkflowStep('image_generated');
    triggerToast('图片上传成功！', 'success');
    processAndSetImage(url);
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setUploadedMedia({ type: 'video', url, file });
    setGeneratedVideoUrl(url);
    setGeneratedImageUrl(null);
    setActions([]);
    setProcessedImageUrl(null);
    setWorkflowStep('video_generated');
    triggerToast('视频上传成功！点击"抽帧"提取序列帧', 'info');
  };

  const handleGenerateImage = async () => {
    if (inputSource === 'upload_image' && uploadedMedia?.type === 'image') {
      triggerToast('已使用上传图片，跳过生成', 'info');
      setWorkflowStep('image_generated');
      return;
    }
    setIsGeneratingImage(true);
    triggerToast(`正在生成${artStyle === 'pixel' ? '像素风' : artStyle === 'anime' ? '二次元' : ''}角色图片...`, 'info');
    try {
      const fullPrompt = finalImagePrompt;
      const url = await callSeedream(apiConfig, fullPrompt, imageSize, imageNegativePrompt);
      setGeneratedImageUrl(url);
      setGeneratedVideoUrl(null);
      setActions([]);
      setWorkflowStep('image_generated');
      await processAndSetImage(url);
      triggerToast('角色图片生成完成！', 'success');
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : '生成失败', 'error');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleGenerateVideo = async () => {
    setIsGeneratingVideo(true);
    setVideoProgress(5);
    triggerToast('正在生成角色动画视频...', 'info');
    try {
      let videoUrl: string;
      if (inputSource === 'upload_video' && uploadedMedia?.type === 'video') {
        videoUrl = uploadedMedia.url;
        setGeneratedVideoUrl(videoUrl);
        triggerToast('使用上传的视频', 'info');
      } else {
        const progressTimer = setInterval(() => {
          setVideoProgress(prev => Math.min(prev + Math.random() * 6, 90));
        }, 2000);
        const imageToUse = processedImageUrl || generatedImageUrl;
        const videoPrompt = finalVideoPrompt;
        videoUrl = await callSeedance(apiConfig, videoPrompt, imageToUse || undefined, {
          duration: videoDuration,
          ratio: videoRatio,
          resolution: videoResolution,
        });
        clearInterval(progressTimer);
        setVideoProgress(95);
        setGeneratedVideoUrl(videoUrl);
      }
      setWorkflowStep('video_generated');

      triggerToast('视频准备就绪，开始抽帧...', 'info');
      const frames = await extractFramesFromVideo(videoUrl, frameCount);
      setVideoProgress(100);

      let processedFrames = frames;
      if (cutoutEnabled) {
        processedFrames = applyChromaKey(processedFrames, chromaColor, tolerance, feather);
      }
      processedFrames = processFramesBatch(processedFrames, imageProcess);

      const newAction: SpriteAction = {
        name: selectedAction.label,
        frames: processedFrames,
        originalFrames: frames,
        fps: fps
      };
      setActions([newAction]);
      setSelectedActionIdx(0);
      setCurrentFrameIdx(0);
      setWorkflowStep('frames_extracted');
      triggerToast(`序列帧提取完成！共 ${frameCount} 帧`, 'success');
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : '生成失败', 'error');
    } finally {
      setIsGeneratingVideo(false);
      setVideoProgress(0);
    }
  };

  const handleExtractUploadedVideo = async () => {
    if (!uploadedMedia || uploadedMedia.type !== 'video') return;
    triggerToast('正在从上传视频抽帧...', 'info');
    setIsGeneratingVideo(true);
    try {
      const video = hiddenVideoRef.current;
      if (!video) throw new Error('视频元素不可用');
      video.src = uploadedMedia.url;
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('视频加载超时')), 30000);
        video.onloadeddata = () => { clearTimeout(timer); resolve(); };
        video.onerror = () => { clearTimeout(timer); reject(new Error('视频加载失败')); };
      });
      const frames = await extractFramesFromVideoElement(video, frameCount);

      let processedFrames = frames;
      if (cutoutEnabled) {
        processedFrames = applyChromaKey(processedFrames, chromaColor, tolerance, feather);
      }
      processedFrames = processFramesBatch(processedFrames, imageProcess);

      const newAction: SpriteAction = {
        name: '上传视频序列',
        frames: processedFrames,
        originalFrames: frames,
        fps: fps
      };
      setActions([newAction]);
      setSelectedActionIdx(0);
      setCurrentFrameIdx(0);
      setGeneratedVideoUrl(uploadedMedia.url);
      setWorkflowStep('frames_extracted');
      triggerToast('序列帧提取完成！', 'success');
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : '抽帧失败', 'error');
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  const handleReprocessImage = async () => {
    if (!generatedImageUrl) return;
    await processAndSetImage(generatedImageUrl);
    triggerToast('图片重新处理完成', 'success');
  };

  const handleExport = async () => {
    if (actions.length === 0 || actions[0].frames.length === 0) {
      triggerToast('没有可导出的帧', 'error');
      return;
    }
    triggerToast('正在打包...', 'info');
    const zip = new JSZip();
    const action = actions[selectedActionIdx];
    const folder = zip.folder('sprite_frames')!;

    const frameW = action.frames[0].width;
    const frameH = action.frames[0].height;
    const sheetCanvas = document.createElement('canvas');
    const cols = Math.ceil(Math.sqrt(action.frames.length));
    const rows = Math.ceil(action.frames.length / cols);
    sheetCanvas.width = frameW * cols;
    sheetCanvas.height = frameH * rows;
    const sheetCtx = sheetCanvas.getContext('2d')!;

    for (let i = 0; i < action.frames.length; i++) {
      const frame = action.frames[i];
      const fc = document.createElement('canvas');
      fc.width = frame.width;
      fc.height = frame.height;
      fc.getContext('2d')!.putImageData(frame, 0, 0);
      const col = i % cols;
      const row = Math.floor(i / cols);
      sheetCtx.drawImage(fc, col * frameW, row * frameH);
      const blob: Blob = await new Promise(res => fc.toBlob(b => res(b!), 'image/png'));
      folder.file(`frame_${String(i).padStart(3, '0')}.png`, blob);
    }

    const sheetBlob: Blob = await new Promise(res => sheetCanvas.toBlob(b => res(b!), 'image/png'));
    zip.file('spritesheet.png', sheetBlob);

    const metadata = {
      action: action.name,
      actionId: selectedActionId,
      style: artStyle,
      frameCount: action.frames.length,
      fps: action.fps,
      frameWidth: frameW,
      frameHeight: frameH,
      cols,
      rows,
      imagePrompt: finalImagePrompt,
      videoPrompt: finalVideoPrompt,
      exportedAt: new Date().toISOString()
    };
    zip.file('metadata.json', JSON.stringify(metadata, null, 2));

    const content = await zip.generateAsync({ type: 'blob' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(content);
    link.download = `sprite_${selectedActionId}_${artStyle}.zip`;
    link.click();
    triggerToast('导出完成！', 'success');
  };

  const resetAll = () => {
    setGeneratedImageUrl(null);
    setProcessedImageUrl(null);
    setGeneratedVideoUrl(null);
    setActions([]);
    setUploadedMedia(null);
    setCurrentFrameIdx(0);
    setWorkflowStep('input');
  };

  const getStepStatus = (stepKey: WorkflowStep): 'done' | 'current' | 'pending' => {
    const order: WorkflowStep[] = ['input', 'image_generated', 'video_generated', 'frames_extracted'];
    const currentIdx = order.indexOf(workflowStep);
    const stepIdx = order.indexOf(stepKey);
    if (stepIdx < currentIdx) return 'done';
    if (stepIdx === currentIdx) return 'current';
    return 'pending';
  };

  return (
    <>
      <header className="app-header">
        <a href="#" className="brand glow-text">
          <Sparkles size={20} />
          SPRITEFORGE
        </a>
        <div className="header-actions">
          <button onClick={resetAll} className="icon-btn" title="重置">
            <RefreshCw size={16} />
          </button>
          <button onClick={() => setShowApiManager(true)} className="icon-btn" title="API 配置">
            <Settings size={18} />
          </button>
        </div>
      </header>

      <div className="workflow-steps">
        {STEPS.map((step, i) => {
          const status = getStepStatus(step.key);
          const Icon = step.icon;
          return (
            <div key={step.key} className={`workflow-step ${status}`}>
              <div className="step-indicator">
                {status === 'done' ? <Check size={14} /> : <Icon size={14} />}
              </div>
              <span className="step-label">{step.label}</span>
              {i < STEPS.length - 1 && <ChevronRight size={16} className="step-arrow" />}
            </div>
          );
        })}
      </div>

      <div className="main-container-simple">
        <div className="workspace-simple">
          <div className="panel-left">
            <div className="glass-card">
              <h3 className="section-title">1. 输入方式</h3>
              <div className="source-tabs">
                {[
                  { id: 'prompt' as const, icon: Wand2, label: 'AI 生成' },
                  { id: 'upload_image' as const, icon: ImageIcon, label: '上传图片' },
                  { id: 'upload_video' as const, icon: VideoIcon, label: '上传视频' },
                ].map(s => {
                  const Icon = s.icon;
                  return (
                    <button
                      key={s.id}
                      onClick={() => { setInputSource(s.id); setActions([]); setWorkflowStep('input'); }}
                      className={`source-tab ${inputSource === s.id ? 'active' : ''}`}
                    >
                      <Icon size={16} />
                      {s.label}
                    </button>
                  );
                })}
              </div>

              {inputSource === 'prompt' && (
                <div style={{ marginTop: '16px' }}>
                  <div className="form-group">
                    <label className="form-label">艺术风格</label>
                    <div className="style-selector">
                      {[
                        { id: 'pixel' as ArtStyle, label: '像素风', desc: '16-bit 复古' },
                        { id: 'anime' as ArtStyle, label: '二次元', desc: '2D 动画风格' },
                        { id: 'realistic' as ArtStyle, label: '写实', desc: '高清细节' },
                      ].map(s => (
                        <button
                          key={s.id}
                          onClick={() => setArtStyle(s.id)}
                          className={`style-btn ${artStyle === s.id ? 'active' : ''}`}
                        >
                          <Palette size={14} />
                          <div>
                            <div style={{ fontWeight: 600 }}>{s.label}</div>
                            <div style={{ fontSize: '0.65rem', opacity: 0.7 }}>{s.desc}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label"><Activity size={13} style={{ display: 'inline', marginRight: '4px' }} />动作类型</label>
                    <div className="action-grid">
                      {ACTION_PRESETS.map(a => (
                        <button
                          key={a.id}
                          onClick={() => setSelectedActionId(a.id)}
                          className={`action-btn ${selectedActionId === a.id ? 'active' : ''}`}
                          title={a.description}
                        >
                          {a.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">背景颜色</label>
                    <div className="bg-selector">
                      {[
                        { id: 'green' as BackgroundColor, label: '绿幕', color: '#00ff00' },
                        { id: 'white' as BackgroundColor, label: '白底', color: '#ffffff' },
                        { id: 'transparent' as BackgroundColor, label: '透明', color: 'transparent' },
                      ].map(bg => (
                        <button
                          key={bg.id}
                          onClick={() => setBgColor(bg.id)}
                          className={`bg-btn ${bgColor === bg.id ? 'active' : ''}`}
                        >
                          <span
                            style={{
                              width: '18px',
                              height: '18px',
                              borderRadius: '4px',
                              background: bg.color === 'transparent' ? 'repeating-conic-gradient(#ccc 0% 25%, #fff 0% 50%) 50% / 10px 10px' : bg.color,
                              border: bg.color === '#ffffff' ? '1px solid #555' : 'none',
                              flexShrink: 0,
                            }}
                          />
                          {bg.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">角色描述</label>
                    <textarea
                      value={prompt}
                      onChange={e => setPrompt(e.target.value)}
                      className="textarea-input"
                      rows={3}
                      placeholder="描述角色外观、装备、特征等，如：一个剑士，穿着蓝色轻甲，持有长剑，短发"
                    />
                    <p className="hint-text" style={{ marginTop: '6px' }}>
                      <Check size={11} style={{ display: 'inline', marginRight: '4px', color: '#10b981' }} />
                      系统将自动添加：固定镜头、无相机移动、绿幕/纯色背景、全身正面、居中构图等专业约束
                    </p>
                  </div>

                  <div className="form-group">
                    <button
                      onClick={() => setShowPromptPreview(!showPromptPreview)}
                      className="icon-btn"
                      style={{ width: '100%', padding: '8px', fontSize: '0.8rem', gap: '6px' }}
                    >
                      {showPromptPreview ? <EyeOff size={14} /> : <Eye size={14} />}
                      {showPromptPreview ? '隐藏提示词预览' : '查看生成的完整提示词'}
                    </button>
                    {showPromptPreview && (
                      <div style={{ marginTop: '10px', background: 'rgba(0,0,0,0.3)', borderRadius: '6px', padding: '10px', fontSize: '0.72rem', lineHeight: '1.6', color: 'var(--text-dim)' }}>
                        <div style={{ color: 'var(--accent)', fontWeight: 600, marginBottom: '4px' }}>【图片生成提示词】</div>
                        <div style={{ wordBreak: 'break-word' }}>{finalImagePrompt}</div>
                        <div style={{ color: '#ef4444', fontWeight: 600, marginTop: '8px', marginBottom: '4px' }}>【负向提示词】</div>
                        <div style={{ wordBreak: 'break-word' }}>{imageNegativePrompt}</div>
                        <div style={{ color: 'var(--accent)', fontWeight: 600, marginTop: '8px', marginBottom: '4px' }}>【视频生成提示词】</div>
                        <div style={{ wordBreak: 'break-word' }}>{finalVideoPrompt}</div>
                        <div style={{ color: '#ef4444', fontWeight: 600, marginTop: '8px', marginBottom: '4px' }}>【视频负向提示词】</div>
                        <div style={{ wordBreak: 'break-word' }}>{videoNegativePrompt}</div>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '8px' }}>
                    <div>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>图片比例</label>
                      <select value={imageSize} onChange={e => setImageSize(e.target.value as SeedreamSize)} className="select-input">
                        <option value="1:1">1:1 方形</option>
                        <option value="4:3">4:3</option>
                        <option value="3:4">3:4</option>
                        <option value="16:9">16:9 横屏</option>
                        <option value="9:16">9:16 竖屏</option>
                      </select>
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>视频比例</label>
                      <select value={videoRatio} onChange={e => setVideoRatio(e.target.value as SeedanceRatio)} className="select-input">
                        <option value="1:1">1:1 方形（推荐）</option>
                        <option value="4:3">4:3</option>
                        <option value="3:4">3:4</option>
                        <option value="16:9">16:9 横屏</option>
                        <option value="9:16">9:16 竖屏</option>
                      </select>
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>视频时长</label>
                      <select value={videoDuration} onChange={e => setVideoDuration(Number(e.target.value) as 5 | 10)} className="select-input">
                        <option value={5}>5秒</option>
                        <option value={10}>10秒</option>
                      </select>
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>视频分辨率</label>
                      <select value={videoResolution} onChange={e => setVideoResolution(e.target.value as '480p' | '720p' | '1080p')} className="select-input">
                        <option value="480p">480p（快速）</option>
                        <option value="720p">720p（推荐）</option>
                        <option value="1080p">1080p（高清）</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {inputSource === 'upload_image' && (
                <div style={{ marginTop: '16px' }}>
                  <input ref={imageInputRef} type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
                  <button onClick={() => imageInputRef.current?.click()} className="upload-btn">
                    <Upload size={18} /> 选择图片文件
                  </button>
                  <p className="hint-text">支持 PNG, JPG, WebP 格式</p>
                </div>
              )}

              {inputSource === 'upload_video' && (
                <div style={{ marginTop: '16px' }}>
                  <input ref={videoInputRef} type="file" accept="video/*" onChange={handleVideoUpload} style={{ display: 'none' }} />
                  <button onClick={() => videoInputRef.current?.click()} className="upload-btn">
                    <Upload size={18} /> 选择视频文件
                  </button>
                  <p className="hint-text">支持 MP4, WebM 格式，建议短视频</p>
                </div>
              )}
            </div>

            <div className="glass-card">
              <h3 className="section-title"><Layers size={14} style={{ display: 'inline', marginRight: '6px' }} />图片处理设置</h3>

              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    checked={imageProcess.removeWatermark}
                    onChange={e => setImageProcess({ ...imageProcess, removeWatermark: e.target.checked })}
                  />
                  去除水印
                </label>
              </div>

              <div className="form-group">
                <label className="form-label">
                  目标分辨率: <span className="text-accent">{imageProcess.targetWidth}×{imageProcess.targetHeight}</span>
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <input
                    type="number"
                    value={imageProcess.targetWidth}
                    onChange={e => setImageProcess({ ...imageProcess, targetWidth: Number(e.target.value) })}
                    className="text-input"
                    placeholder="宽度"
                    min={64}
                    max={2048}
                  />
                  <input
                    type="number"
                    value={imageProcess.targetHeight}
                    onChange={e => setImageProcess({ ...imageProcess, targetHeight: Number(e.target.value) })}
                    className="text-input"
                    placeholder="高度"
                    min={64}
                    max={2048}
                  />
                </div>
                <label className="form-label" style={{ fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <input
                    type="checkbox"
                    checked={imageProcess.keepAspectRatio}
                    onChange={e => setImageProcess({ ...imageProcess, keepAspectRatio: e.target.checked })}
                  />
                  保持宽高比
                </label>
                <div style={{ display: 'flex', gap: '4px', marginTop: '6px', flexWrap: 'wrap' }}>
                  {[64, 128, 256, 512, 768, 1024].map(s => (
                    <button
                      key={s}
                      onClick={() => setImageProcess({ ...imageProcess, targetWidth: s, targetHeight: s })}
                      className={`preset-btn ${imageProcess.targetWidth === s && imageProcess.targetHeight === s ? 'active' : ''}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    checked={imageProcess.pixelate}
                    onChange={e => setImageProcess({ ...imageProcess, pixelate: e.target.checked })}
                  />
                  像素化处理
                </label>
                {imageProcess.pixelate && (
                  <div style={{ marginTop: '8px' }}>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>像素块大小: <span className="text-accent">{imageProcess.pixelSize}px</span></label>
                    <div style={{ display: 'flex', gap: '4px', marginTop: '4px' }}>
                      {([64, 128, 256, 512] as const).map(s => (
                        <button
                          key={s}
                          onClick={() => setImageProcess({ ...imageProcess, pixelSize: s })}
                          className={`preset-btn ${imageProcess.pixelSize === s ? 'active' : ''}`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    checked={imageProcess.colorReduction}
                    onChange={e => setImageProcess({ ...imageProcess, colorReduction: e.target.checked })}
                  />
                  颜色量化
                </label>
                {imageProcess.colorReduction && (
                  <div style={{ marginTop: '8px' }}>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>色阶: <span className="text-accent">{imageProcess.colorLevels}</span></label>
                    <input
                      type="range"
                      min={4}
                      max={64}
                      value={imageProcess.colorLevels}
                      onChange={e => setImageProcess({ ...imageProcess, colorLevels: Number(e.target.value) })}
                      className="range-slider"
                    />
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    checked={imageProcess.outline}
                    onChange={e => setImageProcess({ ...imageProcess, outline: e.target.checked })}
                  />
                  添加描边
                </label>
                {imageProcess.outline && (
                  <div style={{ marginTop: '8px' }}>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>描边宽度: <span className="text-accent">{imageProcess.outlineWidth}px</span></label>
                    <input
                      type="range"
                      min={1}
                      max={4}
                      value={imageProcess.outlineWidth}
                      onChange={e => setImageProcess({ ...imageProcess, outlineWidth: Number(e.target.value) })}
                      className="range-slider"
                    />
                  </div>
                )}
              </div>

              {generatedImageUrl && (
                <button
                  onClick={handleReprocessImage}
                  disabled={isProcessingImage}
                  className={`icon-btn ${isProcessingImage ? 'btn-disabled' : ''}`}
                  style={{ width: '100%', padding: '8px', marginTop: '8px' }}
                >
                  <RefreshCw size={14} className={isProcessingImage ? 'spinner' : ''} />
                  {isProcessingImage ? '处理中...' : '应用处理到图片'}
                </button>
              )}
            </div>

            {(inputSource === 'prompt' || inputSource === 'upload_image') && (
              <div className="glass-card">
                <h3 className="section-title">2. 生成角色图片 {generatedImageUrl && <Check size={16} className="text-accent" />}</h3>
                {(processedImageUrl || generatedImageUrl) && (
                  <div className="media-preview">
                    <img
                      src={processedImageUrl || generatedImageUrl!}
                      alt="Generated"
                      style={{ maxWidth: '100%', maxHeight: '200px', borderRadius: '8px', imageRendering: imageProcess.pixelate ? 'pixelated' : 'auto' }}
                    />
                  </div>
                )}
                <button
                  onClick={handleGenerateImage}
                  disabled={isGeneratingImage || (inputSource === 'upload_image' && !!generatedImageUrl)}
                  className={`btn-primary ${isGeneratingImage ? 'btn-disabled' : ''}`}
                  style={{ width: '100%', marginTop: '12px' }}
                >
                  {isGeneratingImage ? <RefreshCw className="spinner" size={16} /> : <ImageIcon size={16} />}
                  {isGeneratingImage ? '生成中...' : generatedImageUrl ? '重新生成图片' : `生成${selectedAction.label}角色图 (Seedream)`}
                </button>
              </div>
            )}

            <div className="glass-card">
              <h3 className="section-title">3. 生成视频 / 抽帧 {generatedVideoUrl && actions.length > 0 && <Check size={16} className="text-accent" />}</h3>
              <div className="form-group">
                <label className="form-label">目标帧数: <span className="text-accent">{frameCount} 帧</span></label>
                <input
                  type="range"
                  min={4}
                  max={30}
                  value={frameCount}
                  onChange={e => setFrameCount(Number(e.target.value))}
                  className="range-slider"
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                  <span>4帧</span><span>30帧</span>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">播放帧率: <span className="text-accent">{fps} FPS</span></label>
                <input
                  type="range"
                  min={1}
                  max={30}
                  value={fps}
                  onChange={e => setFps(Number(e.target.value))}
                  className="range-slider"
                />
              </div>

              {generatedVideoUrl && inputSource !== 'upload_video' && (
                <div className="media-preview">
                  <video src={generatedVideoUrl} controls style={{ maxWidth: '100%', maxHeight: '180px', borderRadius: '8px' }} muted />
                </div>
              )}

              {isGeneratingVideo && videoProgress > 0 && (
                <div className="progress-track" style={{ margin: '10px 0' }}>
                  <div className="progress-fill" style={{ width: `${videoProgress}%` }}></div>
                </div>
              )}

              {inputSource === 'upload_video' && uploadedMedia?.type === 'video' ? (
                <button
                  onClick={handleExtractUploadedVideo}
                  disabled={isGeneratingVideo}
                  className={`btn-primary ${isGeneratingVideo ? 'btn-disabled' : ''}`}
                  style={{ width: '100%', marginTop: '12px' }}
                >
                  {isGeneratingVideo ? <RefreshCw className="spinner" size={16} /> : <Scissors size={16} />}
                  {isGeneratingVideo ? '抽帧中...' : '提取序列帧'}
                </button>
              ) : (
                <button
                  onClick={handleGenerateVideo}
                  disabled={isGeneratingVideo || (inputSource === 'prompt' && !generatedImageUrl)}
                  className={`btn-primary ${isGeneratingVideo ? 'btn-disabled' : ''}`}
                  style={{ width: '100%', marginTop: '12px' }}
                >
                  {isGeneratingVideo ? <RefreshCw className="spinner" size={16} /> : <VideoIcon size={16} />}
                  {isGeneratingVideo ? '生成视频中...' : generatedVideoUrl && actions.length > 0 ? `重新生成${selectedAction.label}视频并抽帧` : `生成${selectedAction.label}视频 (Seedance) + 抽帧`}
                </button>
              )}
            </div>
          </div>

          <div className="panel-right">
            <div className="glass-card">
              <h3 className="section-title">实时预览</h3>
              <div className="preview-area">
                <canvas
                  ref={previewCanvasRef}
                  width={320}
                  height={320}
                  className="preview-canvas"
                  style={{ background: bgColor === 'green' ? '#00ff00' : bgColor === 'white' ? '#ffffff' : 'checkered', imageRendering: 'pixelated' }}
                />
                {actions.length === 0 && (
                  <div className="preview-placeholder">
                    <ImageIcon size={40} style={{ opacity: 0.3 }} />
                    <p>生成或上传媒体后在此预览</p>
                    <p style={{ fontSize: '0.7rem', opacity: 0.5, marginTop: '4px' }}>
                      风格: {artStyle === 'pixel' ? '像素风' : artStyle === 'anime' ? '二次元' : '写实'} · 动作: {selectedAction.label}
                    </p>
                  </div>
                )}
              </div>

              {actions.length > 0 && (
                <>
                  <div className="preview-controls-row">
                    <button onClick={() => setIsPlaying(!isPlaying)} className="icon-btn">
                      {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                    </button>
                    <span className="frame-counter">
                      帧 {currentFrameIdx + 1} / {actions[selectedActionIdx]?.frames.length || 0}
                    </span>
                    <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>缩放</span>
                      {[2, 3, 4, 6].map(s => (
                        <button
                          key={s}
                          onClick={() => setPreviewScale(s)}
                          className={`icon-btn ${previewScale === s ? 'active' : ''}`}
                          style={{ width: '28px', height: '28px', fontSize: '0.7rem', padding: 0 }}
                        >
                          {s}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="frames-strip">
                    {actions[selectedActionIdx]?.frames.map((_, i) => (
                      <div
                        key={i}
                        onClick={() => { setCurrentFrameIdx(i); setIsPlaying(false); }}
                        className={`frame-thumb ${currentFrameIdx === i ? 'selected' : ''}`}
                      >
                        <canvas
                          ref={el => {
                            if (!el) return;
                            const ctx = el.getContext('2d')!;
                            const frame = actions[selectedActionIdx]?.frames[i];
                            if (frame) {
                              el.width = Math.min(frame.width, 64);
                              el.height = Math.min(frame.height, 64);
                              const tc = document.createElement('canvas');
                              tc.width = frame.width; tc.height = frame.height;
                              tc.getContext('2d')!.putImageData(frame, 0, 0);
                              ctx.imageSmoothingEnabled = false;
                              ctx.drawImage(tc, 0, 0, el.width, el.height);
                            }
                          }}
                          style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }}
                        />
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="glass-card">
              <h3 className="section-title">抠图设置</h3>
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    checked={cutoutEnabled}
                    onChange={e => setCutoutEnabled(e.target.checked)}
                  />
                  启用色度抠图 (Chroma Key)
                </label>
              </div>
              {cutoutEnabled && (
                <>
                  <div className="form-group">
                    <label className="form-label">抠图底色</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="color"
                        value={chromaColor}
                        onChange={e => setChromaColor(e.target.value)}
                        style={{ width: '40px', height: '36px', border: 'none', borderRadius: '6px', cursor: 'pointer', background: 'transparent' }}
                      />
                      <input type="text" value={chromaColor} onChange={e => setChromaColor(e.target.value)} className="text-input" />
                    </div>
                    <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                      {['#00ff00', '#0000ff', '#ff00ff', '#00ffff'].map(c => (
                        <button key={c} onClick={() => setChromaColor(c)} style={{ background: c, width: '28px', height: '28px', borderRadius: '4px', border: chromaColor === c ? '2px solid white' : '1px solid #333' }} />
                      ))}
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">容差阈值: <span className="text-accent">{tolerance}</span></label>
                    <input type="range" min={10} max={200} value={tolerance} onChange={e => setTolerance(Number(e.target.value))} className="range-slider" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">边缘羽化: <span className="text-accent">{feather}px</span></label>
                    <input type="range" min={0} max={50} value={feather} onChange={e => setFeather(Number(e.target.value))} className="range-slider" />
                  </div>
                </>
              )}
            </div>

            <button
              onClick={handleExport}
              disabled={actions.length === 0}
              className={`btn-primary btn-export ${actions.length === 0 ? 'btn-disabled' : ''}`}
            >
              <Download size={20} />
              导出 {selectedAction.label} PNG 序列 + Sprite Sheet (ZIP)
            </button>
          </div>
        </div>
      </div>

      <video ref={hiddenVideoRef} style={{ display: 'none' }} muted playsInline crossOrigin="anonymous" />

      {showApiManager && (
        <ApiManager
          config={apiConfig}
          onChange={setApiConfig}
          onClose={() => setShowApiManager(false)}
        />
      )}

      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.type === 'error' ? <AlertCircle size={16} /> : toast.type === 'success' ? <Check size={16} /> : <Sparkles size={16} />}
          {toast.message}
        </div>
      )}
    </>
  );
}
