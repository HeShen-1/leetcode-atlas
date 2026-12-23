# LeetCode Atlas

> 鞭辟入里、通俗易懂的 LeetCode 中文算法精讲与交互式分步演示图谱。

线上站点：**[https://atlas.riverkits.com](https://atlas.riverkits.com)**

## 特性亮点

- **零外部 CDN 运行时依赖**：KaTeX 数学公式样式与字体、代码高亮样式、全部交互式分步演示 HTML 与题面配图均随站点本地打包，国内与全球访问均快速稳定。
- **学习控制台与即时检索（`/`）**：支持按题号、中英文标题、算法标签、核心直觉关键词即时搜索（快捷键 `/`），结合难度、算法标签、来源、掌握状态多维筛选与排序。
- **本地学习进度追踪与备份**：支持标记「未学 / 待复习 / 已掌握」与「收藏」，数据安全保存在浏览器 `localStorage` 中，并支持一键导出 / 导入 JSON 跨设备迁移。
- **算法考点图谱（`/tags/` 与 `/tags/<tag>/`）**：自动汇总全部算法考点、难度配比与单考点实时掌握进度条，内置「随机抽题（待复习优先）」主动回忆入口。
- **沉浸式精讲与分步动画双视图（`/problems/<id>/`）**：
  - 站内一键切换「深度精讲笔记」与「交互式分步演示」，并支持新窗口全屏打开。
  - 主站与内嵌演示 iframe 自动同步明暗主题（共享 `lc-theme` 状态）。
  - `remark-math` + `rehype-katex` 渲染行内与块级 LaTeX 数学公式。
  - 连续多语言代码（Python / Java / C++ / Go）自动聚合为交互式语言切换 Tabs，支持一键复制与记忆常用语言。
  - 突出呈现「核心思路」与「易错点 / 边界」区块，桌面端配备跟随滚动的目录（TOC）。
  - 自动解析 Obsidian `[[...]]` 双向关联链接，生成站内可直达的「相关题目与关联脉络」卡片区。

## 技术栈与目录结构

- **框架**：Astro 5（纯静态输出 `output: 'static'`）+ Tailwind CSS v4 + TypeScript
- **数学与代码**：`remark-math`、`rehype-katex`、本地 `katex`、Shiki 双主题高亮、自定义 `rehype-pedagogy` 插件
- **站点增强**：`@astrojs/sitemap`（`/sitemap-index.xml`）、`@astrojs/rss`（`/rss.xml`）、`public/_headers`

```text
leetcode-atlas/
├── astro.config.mjs           # Astro 静态构建、KaTeX 与自定义 Rehype 插件配置
├── scripts/
│   └── sync-obsidian.mjs      # Obsidian 笔记、配图与交互演示增量同步脚本
├── public/
│   ├── _headers               # Cloudflare Pages 缓存与安全响应头
│   ├── assets/problems/<id>/  # 精讲笔记使用的本地配图
│   └── demos/<id>/            # 单文件交互式分步演示及其配图
└── src/
    ├── content.config.ts      # Astro Content Collection Schema
    ├── content/problems/      # 同步后的标准化 Markdown 精讲内容
    ├── data/                  # problems.json / tags.json / graph.json 索引数据
    ├── layouts/BaseLayout.astro
    ├── lib/                   # rehype-pedagogy.mjs、progress.ts、types.ts
    ├── pages/                 # 首页、考点图谱、题目精讲、RSS、404
    └── styles/global.css      # 暖纸浅色 / 护眼深色主题与排版样式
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

当你在本机 Obsidian 题解目录中新增或修订了某道 LeetCode 题目的笔记（`.md`）、配图（`assets/`）或交互演示（`.html`）后，按以下步骤即可增量同步并发布：

```bash
# 默认读取 $HOME/ObsidianNote/work/leetcode
pnpm sync

# 也可以显式指定源目录（环境变量或 CLI 参数二选一）
OBSIDIAN_LEETCODE_DIR=/path/to/your/obsidian/leetcode pnpm sync
pnpm sync -- --source /path/to/your/obsidian/leetcode

# 验证类型与静态构建
pnpm check && pnpm build

# 提交并推送到 GitHub，触发 Cloudflare Pages 自动重新部署
git add .
git commit -m "content: sync latest leetcode problems"
git push origin main
```

### 删除保护与恢复

1. 新增和原位修订可直接同步。空目录、没有可用题目、题号重复或生成失败时，脚本会报错退出，保留原产物。
2. 缺少旧题、演示或任一配图时，默认停止并列出题号和文件。配图改名涉及的旧路径也会列入删除清单。先核对源目录是否完整，误选目录时修正路径再运行。
3. 确认要删除清单中的**全部**内容后，复制终端给出的 `pnpm sync -- --source ... --allow-delete=...` 命令。源路径、待删清单或待删文件内容变化后需重新核对。即使提供确认码也不能清空题库。
4. 脚本先在项目内的 `.sync-obsidian/next/` 生成并校验，再逐项替换。替换报错会尝试逆序恢复。多路径替换无法保证断电或强制终止时自动恢复。若临时目录残留，先确认没有同步进程，再对照 `.sync-obsidian/previous/` 中的原件检查并恢复受影响的路径，确认完整后再移走临时目录。

运行 `node --test tests/sync-obsidian.test.mjs` 可在临时项目中验证同步保护，仅使用合成题目。

### 内容处理

- 自动跳过非数字题号目录（例如 `nowcoder`），不会中断流程。
- 自动清洗损坏的 YAML 关联列表并构建双向关联图谱，去除正文中的原始 `[[...]]` 语法。
- 自动将题目配图同时同步到 `public/assets/problems/<id>/` 与 `public/demos/<id>/assets/`。
- 仅同步公开算法题解数据，绝不引入本地个人路径或私人学习计划文件。

## 部署到 Cloudflare Pages（绑定 `atlas.riverkits.com`）

推荐直接通过 **Cloudflare Pages GitHub 集成** 自动构建部署：

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)，进入 **Workers & Pages → Create → Pages → Connect to Git**。
2. 选择 GitHub 仓库 `HeShen-1/leetcode-atlas`，分支选择 `main`。
3. 填写构建配置：
   - **Framework preset**：`Astro`（或 `None`）
   - **Build command**：`pnpm build`
   - **Build output directory**：`dist`
   - **Environment variables（环境变量）**：
     - `NODE_VERSION` = `22`
     - `SITE_URL` = `https://atlas.riverkits.com`（默认值已是此域名，显式配置可确保预览/生产一致）
4. 点击 **Save and Deploy**，等待首次构建完成（约 1 分钟内）。
5. 绑定自定义子域名 `atlas.riverkits.com`：
   - 进入该 Pages 项目的 **Custom domains → Set up a custom domain**。
   - 输入 `atlas.riverkits.com` 并确认；如果 `riverkits.com` 的 DNS 托管在 Cloudflare，系统会自动创建对应的 CNAME 记录并签发 HTTPS 证书。
   - 若 DNS 托管在其他服务商，按 Cloudflare 页面提示添加一条 `atlas` 指向 `<project>.pages.dev` 的 CNAME 记录即可。
6. 部署生效后验证：
   - `https://atlas.riverkits.com/`
   - `https://atlas.riverkits.com/tags/`
   - `https://atlas.riverkits.com/problems/2262/`
   - `https://atlas.riverkits.com/sitemap-index.xml`
   - `https://atlas.riverkits.com/rss.xml`
