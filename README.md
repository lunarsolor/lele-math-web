# 乐乐的数学时光机（`math_courseware`）

面向 **5–6 岁（大班 / 幼小衔接）**、**手机竖屏优先** 的 4 幕交互式有声绘本数学微课 Web App。延续 `Topic_boy_edu` 主角「乐乐」与日系吉卜力手绘美术风格，采用数据驱动的可扩展系列架构。

## 线上访问与门禁
- **在线网址（GitHub Pages）**：`https://lunarsolor.github.io/lele-math-web/`
- **统一门牌号**：`404`（免密码，同一设备首次输入后写入 `localStorage` 免重复输入；家长陪学卡内支持退出/重置进度）

## 目录结构
```text
math_courseware/
├── public/
│   ├── images/              # 吉卜力手绘场景插画（无文字无人物）
│   ├── sprites/             # 透明底角色精灵（乐乐 + 少年高斯）
│   └── audio/
│       ├── bgm_orchard.mp3  # 24 秒无缝循环 F 大调吉卜力田园 BGM
│       └── lesson01/        # 35 条 Edge TTS 多角色配音 MP3
├── scripts/
│   ├── generate_audio.py    # 批量合成 Edge TTS + ffmpeg 静音裁剪与响度归一化
│   └── generate_bgm.py      # 程序合成循环竖琴/钢片琴配乐
└── src/
    ├── types/course.ts      # 可扩展课程、教具、题型与进度模型
    ├── data/courses.ts      # 6 节历史数学大师系列地图配置
    ├── data/lesson01.ts     # 第 1 课《星光苹果园的十格木箱》全量脚本与注音
    ├── lib/                 # assets / storage / audioManager / sfx
    └── components/          # LoginGate / CourseMap / StoryAct / TenFrameBoard / PlaygroundAct / QuizAct / ExplainModal / RecapAct / ParentDrawer
```

## 扩展第 2～6 课
1. 在 `src/data/` 新建 `lesson02.ts` 实现 `LessonConfig` 结构，并在 `src/data/lesson01.ts` 的 `LESSONS` 映射中注册（或抽离统一 `src/data/index.ts`）。
2. 在 `src/data/courses.ts` 将对应课程 `unlocked` 改为 `true`。
3. 放入对应场景插画、角色精灵，并复用 `scripts/generate_audio.py` 生成配音。

## 本地开发与构建
```bash
npm install
npm run dev
npm run build
GITHUB_ACTIONS=true npm run build   # GitHub Pages 子路径 /lele-math-web/
```
