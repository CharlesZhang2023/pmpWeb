<a id="top"></a>

<div align="center">

# pmpWeb · HKUST 新生 12 组

### “12”生笑！· Meet Group 12

一份写给 HKUST 新生 12 组的手绘校园纪念册<br />
A hand-drawn digital yearbook for HKUST freshman Group 12

**[中文](#zh-cn) · [English](#english-version)**

[线上网站 / Live Site](https://hkust-group-12-2030.charles2023.chatgpt.site)

</div>

![HKUST 新生 12 组网站首页截图](docs/site-preview.png)

---

<a id="zh-cn"></a>

## 中文

### 关于项目

pmpWeb 是一个展示 HKUST 新生 12 组的组家长与组仔女的单页网站。项目将 20 位组 mentor/helper 和 23 位新生的自我介绍整理成可浏览的兴趣档案，并以横线本、手写字、贴纸、胶带和错落照片构成校园手账风格。

网站的目标很简单：让大家在正式见面之前，先通过城市、专业和兴趣找到彼此的共同点。

### 功能特色

- 展示 20 位组家长与 23 位新生的照片、身份、专业背景、兴趣标签与个人简介
- 按音乐、运动、探索、创作和游戏筛选成员
- 点击成员卡片查看完整介绍和原始自我介绍页面
- 响应式布局，适配桌面与移动设备
- 支持键盘焦点、`Esc` 关闭详情和减少动画偏好
- 手绘校园纪念册视觉与专属社交分享封面

### 技术栈

- React 19 + TypeScript
- vinext + Vite
- Tailwind CSS 4 基础设施与项目自定义 CSS
- OpenAI Sites / Cloudflare Workers 部署

### 本地运行

需要 Node.js `>=22.13.0`。

```bash
git clone https://github.com/CharlesZhang2023/pmpWeb.git
cd pmpWeb
npm install
npm run dev
```

添加或替换成员图片后，可以重新生成卡片缩略图：

```bash
npm run images:thumbs
```

打开终端显示的本地地址即可预览。生产构建：

```bash
npm run build
```

构建会同时生成可直接托管的静态产物 `dist/client`。如需打包为轻量静态容器：

```bash
docker build -f Dockerfile.static -t pmpweb-static .
```

### 主要目录

```text
app/
├── layout.tsx          # 页面元数据与全局布局
├── page.tsx            # 成员数据、筛选与详情交互
└── globals.css         # 手绘纪念册视觉与响应式样式
public/
├── members/            # 成员介绍图片
└── og.png              # 社交分享封面
docs/
└── site-preview.png    # README 网站截图
```

### 隐私说明

本项目包含小组成员的照片和个人介绍，仅应用于小组展示与交流。复制、公开或二次传播相关内容前，请先获得成员同意。线上网站目前采用私密访问。

<p align="right"><a href="#top">返回顶部 ↑</a></p>

---

<a id="english-version"></a>

## English

### About

pmpWeb is a single-page showcase for the Group 12 family at HKUST. It turns introductions from 20 group mentors/helpers and 23 freshmen into a browsable collection of profiles, presented as a hand-drawn campus scrapbook with ruled paper, marker lettering, stickers, tape, and casually arranged photo cards.

Its purpose is simple: help everyone discover shared cities, programs, and interests before meeting on campus.

### Highlights

- Profiles for 20 group mentors/helpers and 23 freshmen, including roles, photos, academic background, interests, and short introductions
- Interest filters for music, sports, exploration, creativity, and games
- Expandable member cards with original introduction pages
- Responsive layouts for desktop and mobile
- Keyboard focus, `Esc`-to-close behavior, and reduced-motion support
- A distinctive hand-drawn yearbook identity and matching social preview card

### Tech Stack

- React 19 + TypeScript
- vinext + Vite
- Tailwind CSS 4 infrastructure with project-specific CSS
- OpenAI Sites / Cloudflare Workers deployment

### Run Locally

Node.js `>=22.13.0` is required.

```bash
git clone https://github.com/CharlesZhang2023/pmpWeb.git
cd pmpWeb
npm install
npm run dev
```

After adding or replacing profile images, regenerate the card thumbnails:

```bash
npm run images:thumbs
```

Open the local URL printed in the terminal. To create a production build:

```bash
npm run build
```

The build also produces a directly hostable static artifact at `dist/client`. To package it as a lightweight static container:

```bash
docker build -f Dockerfile.static -t pmpweb-static .
```

### Project Structure

```text
app/
├── layout.tsx          # Metadata and global layout
├── page.tsx            # Member data, filtering, and profile interactions
└── globals.css         # Scrapbook styling and responsive rules
public/
├── members/            # Member introduction images
└── og.png              # Social sharing artwork
docs/
└── site-preview.png    # Website screenshot used in this README
```

### Privacy

This project contains member photos and personal introductions intended for group presentation and communication. Please obtain consent before copying, publishing, or redistributing this content. The deployed website currently uses private access.

<p align="right"><a href="#top">Back to top ↑</a></p>
