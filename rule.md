# SpriteForge 灵锻 — 模型操作规则（rule.md）

> 本文件用于规定 SpriteForge 中 AI 模型（Gemini 规格化模型 / Mock 本地模型 / 程序化帧生成器）的操作行为约束。
> 任何模型调用、Mock 回退、程序化绘制分支都必须遵守以下规则，确保「不同创意提示词 → 不同视觉产出」。

---

## 一、核心原则（不可违反）

1. **提示词驱动原则**：用户的创意提示词（`userPrompt`）必须实质性地影响最终生成的视觉资产，而不仅是改变 `name` 或 `description` 字段。
2. **可观测差异原则**：两个语义不同的提示词（如「红色斗篷剑士」vs「蓝色机械枪手」）必须产出在配色、武器、体型、配件、动作轨迹上肉眼可辨的差异化帧。
3. **规格书完整性原则**：Mock 模式生成的 `CharacterSpec` 必须从提示词中解析出配色、武器、原型、配件等字段，禁止直接复用预设的全部视觉参数。
4. **帧生成响应原则**：程序化帧生成器 `createProceduralFrames` 必须读取 `spec.style`、`spec.description`、`spec.weaponType`、`act.prompt` 等字段，并据此切换体型模板、配件、动作轨迹。

---

## 二、Gemini 规格化模型规则（Step 02）

### 2.1 输入契约
模型接收：`userPrompt`（用户创意）、`assetType`（资产类别）、`styleSelect`（美术风格）、`primaryColor`（主色调）。

### 2.2 输出契约
必须返回严格 JSON，字段含义与约束如下：

| 字段 | 约束 |
|------|------|
| `name` | 中英文代号，需呼应提示词核心意象 |
| `type` | 必须等于输入的 `assetType` |
| `style` | 必须等于输入的 `styleSelect` |
| `themeColor` | 必须等于输入的 `primaryColor` |
| `clothingColor` | 必须从提示词中提取或推断（如「红色大衣」→ `#8b1a1a`），不得使用固定默认值 |
| `eyeColor` | 必须从提示词中提取（如「机械眼罩」→ `#00d4ff`），不得使用固定默认值 |
| `hairColor` | 必须从提示词中提取（如「金色长发」→ `#fde047`），不得使用固定默认值 |
| `weaponType` | 必须从提示词中提取武器类型（剑/刀/弓/枪/斧/杖/锤/双枪/无），含中英文标注 |
| `description` | 详细视觉外观描述，需包含提示词中的关键特征 |
| `actions[].prompt` | 每个动作的英文文生图提示词，**必须以提示词中的角色核心描述开头**，再拼接动作语义 |

### 2.3 动作提示词规则
- 每个 `actions[].prompt` 必须包含角色原型的关键特征词（如 `robot`、`elf`、`mage`、`warrior`），不得使用与提示词无关的通用描述。
- 5 个动作固定为：待机(Idle,6帧)、行走(Walk,6帧)、攻击(Attack,8帧)、受击(Hurt,4帧)、死亡(Die,8帧)。

---

## 三、Mock 规格生成规则（离线/演示模式）

当 `useMock === true` 或未配置 Gemini Key 时，由本地 `generateSpecFromPrompt` 生成规格书，必须遵守：

### 3.1 禁止行为
- ❌ 禁止直接 `...preset` 复用预设的全部字段后仅覆盖 `name`/`description`。
- ❌ 禁止让 `actions` 数组保留预设的英文提示词（这些提示词与用户输入无关）。

### 3.2 必须行为
- ✅ 必须调用提示词解析函数，从 `userPrompt` 中提取：
  - **配色关键词**：红/蓝/绿/黑/白/金/银/紫/橙/青/粉 → 映射到 `themeColor`/`clothingColor`/`hairColor`/`eyeColor`
  - **武器关键词**：剑/刀/弓/枪/斧/杖/锤/双枪/拳/无 → 映射到 `weaponType`
  - **原型关键词**：机械/机器人/精灵/法师/战士/盗贼/龙/史莱姆/骷髅/恶魔 → 决定体型模板
  - **配件关键词**：斗篷/披风/帽子/兜帽/盔甲/翅膀/角/眼罩 → 决定配件绘制
- ✅ 必须基于解析结果生成 5 个动作的英文提示词，且每个提示词以角色原型英文标识开头（如 `Robot gunslinger with...`）。
- ✅ 当提示词无法解析出某字段时，可使用合理默认值，但不得让两个字段同时回退到同一预设值。

---

## 四、程序化帧生成器规则（`createProceduralFrames`）

### 4.1 必须读取的字段
帧生成器必须读取并响应以下字段：

| 字段 | 用途 |
|------|------|
| `spec.style` | 切换绘制比例（pixel=标准、chibi=大头、cartoon=粗线条、realistic=细节多） |
| `spec.type` | 切换体型模板（character/monster/weapon/prop） |
| `spec.description` | 解析关键词决定原型（robot/elf/mage/warrior/slime/dragon...）与配件（cape/hood/wings/horn...） |
| `spec.weaponType` | 切换武器绘制（sword/bow/gun/axe/staff/hammer/fist/none） |
| `spec.themeColor` | 主配色（披风/主体） |
| `spec.clothingColor` | 服装/盔甲配色 |
| `spec.hairColor` | 头发配色 |
| `spec.eyeColor` | 眼睛/发光部位配色 |
| `act.prompt` | 解析动作语义关键词，微调动作轨迹（如 `leap` 跳跃攻击、`spin` 旋转攻击） |

### 4.2 原型模板分支
必须至少支持以下原型分支，且每个分支在体型、配件、武器上有可辨识差异：

- **warrior（战士）**：方形盔甲、大剑/斧、头盔
- **archer（弓手）**：轻甲、长弓、兜帽
- **mage（法师）**：长袍、法杖、尖帽
- **robot（机械）**：金属质感、机械眼、枪/能量武器
- **slime（史莱姆）**：半圆体、皇冠、无腿
- **dragon（龙）**：翅膀、长尾、角

### 4.3 配件绘制规则
当 `spec.description` 包含以下关键词时，必须绘制对应配件：

| 关键词 | 配件 |
|--------|------|
| 斗篷/披风/cape | 背后披风（使用 `themeColor`） |
| 帽子/兜帽/hood/hat | 头部帽兜（使用 `clothingColor`） |
| 翅膀/wing | 两侧翅膀（使用 `hairColor`） |
| 角/horn | 头顶双角（使用 `clothingColor`） |
| 眼罩/eyepatch | 单眼机械罩（使用 `eyeColor` 发光） |

### 4.4 动作轨迹规则
`act.prompt` 中的关键词必须影响动画参数：

| 关键词 | 动作调整 |
|--------|---------|
| leap/jump/跳 | 攻击帧增加 Y 轴跳跃位移 |
| spin/旋转 | 攻击帧增加旋转角度 |
| charge/蓄力 | 攻击前 2 帧缩小后爆发 |
| dash/冲刺 | 行走帧增加 X 轴位移 |

---

## 五、违规检测清单

修改代码后，必须用以下提示词对验证「不同输入 → 不同输出」：

1. 「一个穿着红色大衣的未来赛博枪手，带着机械眼罩，武器是发光的双枪」
   - 期望：robot 原型、双枪、眼罩发光、红色大衣、机械质感
2. 「一个身穿墨绿色斗篷的精灵弓箭手，金色长发，拉弓时箭矢闪烁绿光」
   - 期望：archer 原型、长弓、兜帽、绿色披风、金色头发
3. 「一只巨大的蓝色半透明史莱姆，头顶戴着一顶镶有红色宝石的黄金皇冠」
   - 期望：slime 原型、皇冠、蓝色半透明主体、无腿
4. 「一个穿着黑色长袍的死灵法师，手持骨杖，头顶双角」
   - 期望：mage 原型、骨杖、黑色长袍、双角、无武器刀剑

若以上 4 组输入产出的帧在视觉上无法区分，则判定为违规，必须修复。

---

## 六、完整工作流规则（7 步管线）

### 6.1 工作流步骤
| 步骤 | 名称 | 使用 API | 说明 |
|------|------|----------|------|
| 0 | 输入创意 (INPUT) | — | 用户输入提示词 + 选择风格预设 |
| 1 | 角色规格化 (NORMALIZE) | 提示词 API | 从提示词生成 CharacterSpec JSON |
| 2 | 设定图生成 (DESIGN) | 生图 API | 基于规格书生成角色设定参考图 |
| 3 | 视频生成与抽帧 (GENERATE) | 生视频 API | 为每个动作生成动画视频并抽帧 |
| 4 | 时序裁剪与预览 (CROP) | — | 帧采样与循环时序控制 |
| 5 | 自动背景抠图 (CUTOUT) | — | Chroma Key 色度抠图 |
| 6 | 资产交付导出 (EXPORT) | — | ZIP 打包 PNG 序列 + 雪碧图 + JSON |

### 6.2 API 管理规则
- 必须支持三类 API：提示词 API、生图 API、生视频 API
- 每类 API 可配置多个 Provider，用户可选择当前激活的 Provider
- 支持的 Provider：
  - 提示词：Gemini、OpenAI、Mock（离线解析）
  - 生图：Pollinations（免费）、Gemini Image、Mock（程序化绘制）
  - 生视频：Replicate（SVD）、Mock（程序化动画）
- 当激活 Provider 为 Mock 或 API 调用失败时，必须回退到本地程序化生成，不得中断工作流

### 6.3 风格预设规则
必须提供以下 4 种风格预设，每种预设包含完整的生图提示词模板和生视频提示词模板：

| 预设 | 风格 | 默认 FPS | 默认帧数 |
|------|------|----------|----------|
| 复古像素 (Pixel Art) | pixel | 8 | 6 |
| 二头身Q版 (Chibi Anime) | chibi | 12 | 8 |
| 写实概念 (Realistic) | realistic | 24 | 12 |
| 美式卡通 (Cartoon) | cartoon | 12 | 8 |

- `imagePrompt(description)` 必须将角色描述嵌入风格化的生图提示词中
- `videoPrompt(description, actionPrompt)` 必须将角色描述 + 动作提示词嵌入风格化的生视频提示词中
- 生视频提示词必须包含 `green screen background #00ff00` 以确保后续 Chroma Key 抠图可用

### 6.4 视频生成与抽帧规则
- 视频生成时，必须将设定图 URL（Step 2 产出）作为 `imageRef` 传入视频 API
- 抽帧数量必须与 `act.frameCount` 一致
- 抽帧失败时，必须回退到 `createProceduralFrames` 程序化生成
- 抽帧的 FPS 必须使用风格预设的 `defaultFps`

---

## 七、版本与维护

- 版本：v2.0
- 生效范围：`src/App.tsx`、`src/types.ts`、`src/stylePresets.ts`、`src/api.ts`、`src/ApiManager.tsx`
- 修改本规则文件后，必须同步更新代码实现，不得让规则与实现脱节
