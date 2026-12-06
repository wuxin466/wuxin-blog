# wuxin — 技术笔记

一个纯静态的个人技术博客，无需构建步骤，直接部署即可访问。

## 内容

- 首页：个人简介、文章列表、近期动态、常用技术栈、关于我
- 6 篇技术文章：VS Code 配置、Docker 速查、瓦罗兰特网络优化、GitHub Actions、CSS Grid、Git 工作流
- 深浅色主题切换（记忆偏好）、阅读进度条、代码块一键复制
- 完全响应式，适配手机与桌面

## 本地预览

```bash
cd wuxin-blog
python3 -m http.server 8000
```

然后打开 <http://localhost:8000>。

## 目录结构

```
wuxin-blog/
├── index.html              首页
├── posts/
│   ├── vscode-setup.html
│   ├── docker-cheatsheet.html
│   ├── valorant-network.html
│   ├── github-actions.html
│   ├── css-grid.html
│   └── git-workflow.html
└── assets/
    ├── css/style.css
    └── js/main.js
```

## 修改内容

- 站点名称、简介、社交链接：直接编辑各 HTML 文件
- 新增文章：在 `posts/` 下复制一份文章页，改标题与正文，再在 `index.html` 的文章列表里加一条卡片
- 配色：修改 `assets/css/style.css` 顶部的 CSS 变量
