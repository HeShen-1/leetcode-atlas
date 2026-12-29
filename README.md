# LeetCode Atlas

> 把每一道算法题，拆成看得见的直觉。基于 Astro 5 + React 19 构建的纯静态 LeetCode 算法精讲与单步调试图谱。

线上站点：**[https://atlas.riverkits.com](https://atlas.riverkits.com)**

## 特性亮点

- **白纸制图设计语言（v2）**：见 [DESIGN.md](./DESIGN.md)。全站采用高对比度排版目录、斜线制图边距轨、克制浅/深石墨主题与精准算法语义色（天蓝增益 / 粉红冲突 / 翠绿确认）。
- **零外部 CDN 运行时依赖**：本地打包 `@fontsource/inter`、`@fontsource/jetbrains-mono`、`katex` 样式与字体、`@xyflow/react` 样式、Shiki 语法高亮，以及全部 162 道交互式演示与题面配图。
- **十三道标杆题原生单步调试工作台（#1 / #3 / #209 / #1658 / #32 / #2104 / #704 / #115 / #1202 / #3530 / #2262 / #1254 / #1140）**：
  - 覆盖 11 大高频面试核心可视化引擎：哈希互补查找（#1）、双指针滑动窗口（#3 / #209 / #1658 逆向思维）、下标栈与哨兵（#32）、单调栈极值贡献（#2104）、二分搜索空间（#704）、二维序列 DP（#115）、并查集连通分量（#1202）、DAG 拓扑状压 DP（#3530）、线性贡献递推（#2262）、二维网格波前洪泛（#1254）、区间博弈二维 DP（#1140）。
  - 顶部提炼单句「题干信号」（KaTeX 公式），直指识别题型的核心条件反射。
  - Stage `04` 宽屏左右分栏：左侧实时互动动画（支持自定义输入与预设），右侧 JetBrains New UI + One Dark Pro 同步单步调试器（默认 Go，支持 Go / Python / C++ / Java 四语言、关键行断点、变量监视、时间轴拖拽与键盘单步）。
  - 底部按需展开 `01 → 03` 推演阶梯、原题描述、边界与易错点、完整学习笔记，以及基于 React Flow 的本地关联题目图谱。
- **关联题目知识图谱（`@xyflow/react`）**：每道有前置/衍生关联的题目页和具备内部关联边的算法模型页（`/tags/<tag>/`）均内嵌轻量可点击知识图谱，支持明暗主题联动与页面自然滚动不劫持。
- **全局命令面板（`⌘K` / `/`）与题库目录**：按需加载静态 `/search-index.json`，支持检索全部题目与全部算法模型；首页支持按模型标签、难度、掌握状态筛选，以及按题号 / 收录时间 / 难度排序。
- **本地学习进度追踪与备份**：支持标记「未学 / 待复习 / 已掌握」，保存在浏览器 `localStorage` 中，支持随机复习（待复习优先）与 JSON 导入导出。
- **算法模型图谱（`/tags/` 与 `/tags/<tag>/`）**：汇总全部算法模型的题量、难度分布与实时掌握进度条。
- **普通题精讲与可折叠演示（`/problems/<id>/`）**：
  - `remark-math` + `rehype-katex` 渲染行内与块级 LaTeX 数学公式。
  - 自定义 `rehype-pedagogy` 自动聚合多语言代码为 JetBrains 风格 Tabs，支持一键复制与记忆常用语言，并高亮「核心思路」与「易错点 / 边界」区块。
  - 交互式演示支持宽屏展开、高度自适应、明暗主题同步与新窗口打开。

## 技术栈与目录结构

- **框架**：Astro 5（纯静态输出 `output: 'static'`）+ React 19 + Tailwind CSS v4 + TypeScript
- **交互组件**：Radix UI（Dialog / Collapsible / Slider）、`@xyflow/react`、`cmdk`、`lucide-react`
- **数学与代码**：`remark-math`、`rehype-katex`、本地 `katex`、Shiki (`one-dark-pro`)、自定义 `rehype-pedagogy`
- **站点增强**：`@astrojs/sitemap`（`/sitemap-index.xml`）、`@astrojs/rss`（`/rss.xml`）、`/search-index.json`、`public/robots.txt`、`public/_headers`

```text
leetcode-atlas/
├── DESIGN.md                  # v2 白纸制图视觉与调试器设计规范
├── astro.config.mjs           # Astro 静态构建、KaTeX 与 Rehype 插件配置
├── scripts/
│   └── sync-obsidian.mjs      # Obsidian 笔记、配图与演示增量同步脚本
├── public/
│   ├── _headers               # Cloudflare Pages 缓存与安全响应头
│   ├── robots.txt             # 搜索引擎爬取与 Sitemap 声明
│   ├── assets/problems/<id>/  # 精讲笔记本地配图
│   └── demos/<id>/            # 单文件交互式分步演示及其配图
└── src/
    ├── content.config.ts      # Astro Content Collection Schema
    ├── content/problems/      # 同步后的标准化 Markdown 精讲内容
    ├── data/                  # problems.json (162题) / tags.json (64模型) / graph.json / flagships/
    ├── layouts/DraftingLayout.astro
    ├── components/            # CommandPalette / HomeDirectory / debugger / flagships / ui
    ├── lib/                   # traces / shiki-highlight / rehype-pedagogy / progress / types
    ├── pages/                 # 首页、算法模型、题目精讲、search-index.json、RSS、404
    └── styles/global.css      # 浅色制图纸 / 深色石墨主题与排版样式
```

## 本地开发

环境要求：Node.js >= 20、`pnpm` >= 9。

```bash
# 1. 安装依赖
pnpm install

# 2. 启动本地开发服务器
pnpm dev

# 3. 类型检查与生产静态构建
pnpm check
pnpm build

# 4. 本地预览生产构建产物
pnpm preview
```

## 后续新增题目的增量同步工作流

新增或修订题解（`.md`）、配图（`assets/`）或交互演示（`.html`）后，请指定**完整题库的根目录**。脚本会读取所有 `题号-标题/` 子目录，重新生成题解、演示、配图和索引。

```bash
# 默认读取 $HOME/ObsidianNote/work/leetcode
pnpm sync

# 也可以显式指定源目录（环境变量或 CLI 参数二选一）
OBSIDIAN_LEETCODE_DIR=/path/to/your/obsidian/leetcode pnpm sync
pnpm sync -- --source /path/to/your/obsidian/leetcode

# 验证类型与静态构建
pnpm check && pnpm build
```

### 删除保护与恢复

1. 新增和原位修订可直接同步。空目录、没有可用题目、题号重复或生成失败时，脚本会报错退出，保留原产物。
2. 缺少旧题、演示或任一配图时，默认停止并列出题号和文件。配图改名涉及的旧路径也会列入删除清单。先核对源目录是否完整，误选目录时修正路径再运行。
3. 确认要删除清单中的**全部**内容后，复制终端给出的 `pnpm sync -- --source ... --allow-delete=...` 命令。源路径、待删清单或待删文件内容变化后需重新核对。即使提供确认码也不能清空题库。
4. 脚本先在项目内的 `.sync-obsidian/next/` 生成并校验，再逐项替换。替换报错会尝试逆序恢复。多路径替换无法保证断电或强制终止时自动恢复。若临时目录残留，先确认没有同步进程，再对照 `.sync-obsidian/previous/` 中的原件检查并恢复受影响的路径，确认完整后再移走临时目录。

运行 `node --test tests/sync-obsidian.test.mjs` 可在临时项目中验证同步保护，仅使用合成题目。

### 内容处理

- 自动跳过非数字题号目录（例如 `nowcoder`）。
- 自动清洗损坏的 YAML 关联列表、归一化同义标签（如 `堆` → `堆（优先队列）`）、清洗核心直觉中的 LaTeX 符号，并构建准确无误导的双向关联。
- 自动将题目配图同时同步到 `public/assets/problems/<id>/` 与 `public/demos/<id>/assets/`。

## 部署到 Cloudflare Pages（绑定 `atlas.riverkits.com`）

1. 在 Cloudflare Dashboard 创建 Pages 项目并连接 GitHub 仓库 `main` 分支。
2. 构建命令填写 `pnpm build`，输出目录填写 `dist`，环境变量配置 `NODE_VERSION=22` 与 `SITE_URL=https://atlas.riverkits.com`。
3. 在 Custom domains 绑定 `atlas.riverkits.com`。
4. 部署后验证（当前收录 162 题 / 64 个算法模型 / 13 道 v2 标杆精讲）：`/`、`/tags/`、`/problems/1/`、`/problems/3/`、`/problems/209/`、`/problems/1658/`、`/problems/32/`、`/problems/2104/`、`/problems/704/`、`/problems/115/`、`/problems/1202/`、`/problems/3530/`、`/problems/2262/`、`/problems/1254/`、`/problems/1140/`、`/search-index.json`、`/sitemap-index.xml`、`/rss.xml`。
