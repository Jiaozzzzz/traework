import type { ArtStyle } from './types';

export interface ActionPreset {
  id: string;
  label: string;
  description: string;
  imagePromptAddition: string;
  videoPromptAddition: string;
  recommendedFrames: number;
  recommendedFps: number;
}

export const ACTION_PRESETS: ActionPreset[] = [
  {
    id: 'idle',
    label: '待机',
    description: '角色呼吸、轻微摆动的待机动画循环',
    imagePromptAddition: 'idle standing pose, neutral stance, arms at sides or relaxed, full body front view facing camera',
    videoPromptAddition: 'idle breathing animation loop, subtle chest rise and fall, gentle body sway, hair and clothes moving slightly with breath, natural idle motion, perfectly seamless loop, character stays in place without drifting',
    recommendedFrames: 8,
    recommendedFps: 12,
  },
  {
    id: 'walk',
    label: '行走',
    description: '正面行走循环动画',
    imagePromptAddition: 'walking pose, mid-stride position, one foot forward, arms swinging naturally, full body front view',
    videoPromptAddition: 'walking cycle animation loop, legs alternating steps in natural walking gait, arms swinging in opposition to legs, smooth weight transfer between feet, perfectly seamless loop, character walks in place without moving position in frame, fixed spot walk cycle',
    recommendedFrames: 8,
    recommendedFps: 12,
  },
  {
    id: 'run',
    label: '奔跑',
    description: '快速奔跑动作循环',
    imagePromptAddition: 'running sprint pose, dynamic forward lean, one leg extended forward, arms bent pumping, full body front view',
    videoPromptAddition: 'running cycle animation loop, fast dynamic leg movement, body leaning forward, arms pumping vigorously, speedy motion, powerful stride, seamless loop, character runs in place staying centered in frame',
    recommendedFrames: 6,
    recommendedFps: 15,
  },
  {
    id: 'attack',
    label: '攻击',
    description: '攻击/挥砍/射击动作',
    imagePromptAddition: 'attack combat pose, weapon raised or striking forward, dynamic action stance, full body front view',
    videoPromptAddition: 'attack animation sequence: wind-up preparation, strike/slash/shoot motion, follow-through, recovery to ready stance, weapon swing arc visible, impact pose emphasized, then return to idle stance for loop',
    recommendedFrames: 10,
    recommendedFps: 15,
  },
  {
    id: 'jump',
    label: '跳跃',
    description: '起跳、空中、落地完整动作',
    imagePromptAddition: 'jumping mid-air pose, both feet off ground, arms raised for momentum, full body front view',
    videoPromptAddition: 'jump animation sequence: crouch preparation, explosive launch upward, mid-air apex pose with arms up, landing with bent knees absorbing impact, recovery to standing idle',
    recommendedFrames: 8,
    recommendedFps: 15,
  },
  {
    id: 'cast',
    label: '施法',
    description: '魔法/技能施放动作',
    imagePromptAddition: 'spell casting pose, hands raised forward channeling energy, magical aura around hands, full body front view',
    videoPromptAddition: 'spell casting animation: hands raised gathering energy, magical glow intensifying around hands, casting gesture forward with energy projectile or effect, arms maintaining pose, magical particles emanating, loopable casting channel animation',
    recommendedFrames: 12,
    recommendedFps: 12,
  },
  {
    id: 'hurt',
    label: '受伤',
    description: '受击/击退反应',
    imagePromptAddition: 'hurt reaction pose, recoiling backward slightly, arms up defensively, pained expression, full body front view',
    videoPromptAddition: 'hit reaction animation: sudden flinch backward, body recoiling from impact, brief stagger, pain reaction, then quick recovery back to idle stance, reaction to being struck from front',
    recommendedFrames: 6,
    recommendedFps: 15,
  },
  {
    id: 'dance',
    label: '舞蹈',
    description: '角色舞蹈/庆祝动作',
    imagePromptAddition: 'dancing celebration pose, expressive rhythmic stance, arms in dance gesture, full body front view',
    videoPromptAddition: 'dance animation loop, rhythmic body movement, arms swaying side to side, hips moving to rhythm, bouncing in place, celebratory dance moves, perfectly seamless looping dance cycle, character stays centered',
    recommendedFrames: 12,
    recommendedFps: 15,
  },
];

export const STYLE_BASE_PROMPTS: Record<ArtStyle, {
  characterSheet: string;
  videoBase: string;
  negativePrompt: string;
  backgroundInstructions: {
    green: string;
    white: string;
    transparent: string;
  };
}> = {
  pixel: {
    characterSheet:
      'pixel art game character sprite, 16-bit retro game pixel art style, crisp sharp pixel edges, no anti-aliasing, clean hard-edged pixels, limited retro game color palette, pixel-perfect rendering, classic JRPG and SNES era pixel aesthetic, 16-bit era game graphics quality, clean silhouette, readable at small sizes, professional game asset sprite, cohesive pixel art character design, each pixel intentionally placed',
    videoBase:
      'pixel art sprite animation, 16-bit retro game animation, consistent pixel art style across every frame, sharp pixel edges maintained throughout, no motion blur, no anti-aliasing between frames, crisp clean pixels, retro game console quality animation, consistent character proportions every frame, no style drift between frames, pixel-perfect animation, smooth motion while maintaining pixel integrity, classic game sprite animation',
    negativePrompt:
      'blurry, anti-aliased, smooth gradients, soft edges, out of focus, photorealistic, realistic rendering, 3D render, CGI, high resolution photographic detail, modern digital art, vector art, smooth shading, watercolor, oil painting, anime screenshot, hand-drawn sketch, messy linework, distorted pixels, scaling artifacts, JPEG compression artifacts, blurry motion, extra limbs, deformed anatomy, watermark, text, logo, signature, copyright text, UI overlay, interface elements, multiple characters, group shot, split screen, cropped body, close-up shot, face only portrait, busy background, detailed environment, perspective distortion, complex scene, props other than character weapons/accessories',
    backgroundInstructions: {
      green:
        'solid uniform pure bright green screen background (#00FF00), completely flat and even green across entire background, absolutely no shadows cast on background, character casts no shadow, no ground plane, no floor texture, no environmental objects, no scenery, no props in background, no light falloff or vignette on green, perfectly evenly lit green chroma key backdrop, character completely isolated on pure green, no green spill on character edges',
      white:
        'solid uniform pure white background (#FFFFFF), completely flat and featureless white, no shadows cast on white, no gradients, no vignette, no ground, no environment, character isolated on clean white backdrop, evenly lit pure white',
      transparent:
        'fully transparent background, PNG alpha channel transparency, checkerboard pattern visible through transparent areas, no background elements whatsoever, character fully isolated on clear transparent background, clean alpha edges',
    },
  },
  anime: {
    characterSheet:
      '2D Japanese anime style game character, professional anime cel-shaded art style, clean bold outlines, vibrant saturated anime colors, high quality anime character design illustration, game-ready 2D asset, anime game character sprite art, polished anime aesthetic like Genshin Impact or modern mobile anime games, crisp clean linework, flat cel shading with minimal gradients, expressive anime face design, professional character art for games',
    videoBase:
      '2D anime style character animation, smooth cel-shaded anime art maintained across all frames, clean bold consistent outlines every frame, vibrant consistent colors, no frame-to-frame character design drift, anime character proportions remain identical frame to frame, smooth 2D animation quality, professional anime game animation quality, consistent character appearance throughout',
    negativePrompt:
      '3D render, realistic, photorealistic, live action, photograph, western cartoon style, CGI, claymation, pixel art, chibi deformed, super deformed style, blurry, low quality, JPEG artifacts, deformed anatomy, extra fingers, extra limbs, mutated, distorted face, watermark, text, logo, signature, copyright mark, UI elements, subtitles, multiple characters, group shot, split screen, detailed background, complex environment, perspective distortion, fisheye lens, Dutch angle, extreme camera angle, motion blur, frame rate drop, style inconsistency, character changing appearance',
    backgroundInstructions: {
      green:
        'solid uniform pure bright green screen background (#00FF00), completely flat and even green across entire background, no shadows cast on background, no ground plane, no environment, no scenery, no props, no light falloff, perfectly even chroma key green backdrop, character isolated on clean green screen, no green color spill on character',
      white:
        'solid uniform pure white background (#FFFFFF), completely flat featureless white, no shadows on background, no gradients, evenly lit clean white backdrop, character isolated',
      transparent:
        'fully transparent background, clear alpha channel transparency, no background elements at all, character isolated with clean edges on transparent background',
    },
  },
  realistic: {
    characterSheet:
      'high quality professional game character concept art, detailed 3D rendered game character model look, realistic proportions, PBR texturing quality, modern AAA game character design, clean presentation, game production ready character asset, full body character turnarounds style, detailed character with realistic materials and textures, professional lighting, studio quality render, clean game asset presentation',
    videoBase:
      'high quality realistic character animation, smooth natural motion, professional game cinematic animation quality, consistent character appearance and proportions across all frames, realistic weight and physics in movement, consistent lighting every frame, AAA game quality animation, no visual glitches, no popping artifacts',
    negativePrompt:
      'watermark, text, logo, signature, UI overlay, distorted anatomy, extra limbs, extra fingers, deformed face, mutated proportions, blurry, low resolution, JPEG artifacts, multiple characters, group shot, split screen, first person view, extreme close-up, face only, cropped body parts, cartoon, anime, chibi, stylized rendering, sketch, drawing, painting, concept art sketch lines, wireframe, clay render, motion blur artifacts, frame blending, character changing design, background changing, camera shake artifacts',
    backgroundInstructions: {
      green:
        'solid uniform pure bright green screen background (#00FF00), flat even green chroma key backdrop, no shadows on background, no environmental details, no props, no scenery, clean evenly lit green screen studio background, character isolated, professional VFX green screen',
      white:
        'solid uniform pure white studio background (#FFFFFF), completely flat and even white, no shadows, clean professional photography white backdrop, evenly lit',
      transparent:
        'fully transparent background, alpha channel transparency, completely isolated character on transparent background, no background elements',
    },
  },
};

export const CAMERA_INSTRUCTIONS_IMAGE =
  'fixed locked camera, completely static tripod shot, absolutely no camera movement whatsoever, eye-level straight-on front view, character perfectly centered in frame, full body completely visible from top of head to bottom of feet, character occupies approximately 70-80% of frame height, equal breathing room padding on all sides, character facing directly toward camera, flat studio lighting, no perspective distortion, no rotation, no tilt, head-on orthographic-like view';

export const CAMERA_INSTRUCTIONS_VIDEO =
  'COMPLETELY LOCKED-OFF STATIC CAMERA, ABSOLUTELY ZERO CAMERA MOVEMENT OF ANY KIND, fixed tripod shot, NO zoom in or zoom out, NO panning left or right, NO tilting up or down, NO dolly movement, NO tracking shot, NO camera shake, NO handheld effect, NO rotation, NO perspective change, NO Dutch angle, character remains PERFECTLY CENTERED in frame for the ENTIRE duration, character size and screen position stays IDENTICAL across every single frame, same fixed focal length, same eye-level front view angle throughout entire video, character never drifts or moves position in frame';

export const COMMON_TECHNICAL_CONSTRAINTS_IMAGE =
  'single character only, solo figure, full body completely visible, head to toe entirely in frame, feet flat or in clear pose, no body parts cut off, centered composition, high quality game asset, clean production-ready output';

export const COMMON_TECHNICAL_CONSTRAINTS_VIDEO =
  'single character only, one figure, full body always visible in every frame, head to toe never cropped, character stays centered without drifting left/right/up/down, no position shift in frame, same character design every frame, same colors every frame, seamless loopable motion, smooth consistent animation, professional game animation quality, no teleporting, no flickering, no popping artifacts';

export const NEGATIVE_CAMERA_TERMS =
  'camera shake, camera movement, camera zoom, camera pan, camera tilt, dolly zoom, rotating camera, handheld camera, POV shot, perspective change, angle change, zoom in, zoom out, panning, tracking shot, Dutch angle, lens flare, rack focus, depth of field blur, vignette, fisheye lens, wide angle distortion, low angle, high angle, side angle, back view, three-quarter view';

export const NEGATIVE_VIDEO_ARTIFACTS =
  'motion blur, frame blending, ghosting artifacts, frame rate drop, stuttering, flicker, popping, style change between frames, character appearance change between frames, color shift between frames, character growing or shrinking, character moving out of frame, background changing between frames, new objects appearing, other characters entering, sudden cuts, teleportation, warping, morphing, distorting';

export function buildImagePrompt(
  userDescription: string,
  style: ArtStyle,
  actionId: string,
  bgColor: 'green' | 'transparent' | 'white' = 'green'
): string {
  const styleData = STYLE_BASE_PROMPTS[style];
  const action = ACTION_PRESETS.find(a => a.id === actionId) || ACTION_PRESETS[0];

  const bgKey = bgColor;
  const bgInstruction = styleData.backgroundInstructions[bgKey];

  const parts = [
    styleData.characterSheet,
    action.imagePromptAddition,
    userDescription.trim(),
    CAMERA_INSTRUCTIONS_IMAGE,
    bgInstruction,
    COMMON_TECHNICAL_CONSTRAINTS_IMAGE,
    'professional game development sprite asset',
    'clean edges ready for chroma key compositing',
  ];

  return parts.filter(Boolean).join(', ');
}

export function buildVideoPrompt(
  userDescription: string,
  style: ArtStyle,
  actionId: string,
  bgColor: 'green' | 'transparent' | 'white' = 'green'
): { prompt: string; negativePrompt: string } {
  const styleData = STYLE_BASE_PROMPTS[style];
  const action = ACTION_PRESETS.find(a => a.id === actionId) || ACTION_PRESETS[0];

  const bgInstruction = styleData.backgroundInstructions[bgColor];

  const promptParts = [
    styleData.videoBase,
    action.videoPromptAddition,
    userDescription.trim(),
    CAMERA_INSTRUCTIONS_VIDEO,
    bgInstruction,
    COMMON_TECHNICAL_CONSTRAINTS_VIDEO,
    'same solid background color every single frame',
    'clean edges ready for chroma key processing',
  ];

  const negativePromptParts = [
    styleData.negativePrompt,
    NEGATIVE_CAMERA_TERMS,
    NEGATIVE_VIDEO_ARTIFACTS,
  ];

  const negativePrompt = negativePromptParts.filter(Boolean).join(', ');

  const fullPromptWithNegatives = promptParts.filter(Boolean).join(', ') +
    '. IMPORTANT NEGATIVE CONSTRAINTS - DO NOT GENERATE: ' + negativePrompt;

  return {
    prompt: fullPromptWithNegatives,
    negativePrompt,
  };
}

export function buildNegativePrompt(style: ArtStyle): string {
  const styleData = STYLE_BASE_PROMPTS[style];
  return [
    styleData.negativePrompt,
    NEGATIVE_CAMERA_TERMS,
    'complex background, detailed scene, environment elements, shadows cast on background, ground plane, floor texture',
  ].filter(Boolean).join(', ');
}

export interface StylePreset {
  id: ArtStyle;
  label: string;
  description: string;
  icon: string;
}

export const STYLE_PRESETS: StylePreset[] = [
  { id: 'pixel', label: '像素风', description: '16-bit 复古游戏像素风，适合独立游戏、RPG Maker', icon: '🎮' },
  { id: 'anime', label: '二次元', description: '2D 日式动漫风格，适合手游、视觉小说', icon: '✨' },
  { id: 'realistic', label: '写实风', description: '高品质 3D 写实风格，适合 AAA 游戏', icon: '🎬' },
];
