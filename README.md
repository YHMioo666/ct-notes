# Synthetic Category Theory · 研究生导读

> Denis-Charles Cisinski、Bastiaan Cnossen、Kim Nguyen、Tashi Walde，《Synthetic Category Theory》（2026 年 7 月 12 日稿）的中文研究生导读：全书路线、逐章讲解要点、分级练习、16 周读书安排，以及复习用的定理与页码索引。

这是一个可以直接在线阅读的静态站点：Markdown 存原文，浏览器端用 KaTeX 渲染公式，不依赖任何外部 CDN。

## 在线阅读

部署完成后，站点地址形如 `https://<你的用户名>.github.io/<仓库名>/`。

## 仓库结构

```
.
├── index.html                              # 页面骨架（顶栏、目录、正文容器）
├── content/
│   └── synthetic-category-theory-notes.md  # 讲义正文，唯一需要编辑的文件
├── assets/
│   ├── style.css                           # 排版与主题（浅色 / 深色 / 打印）
│   ├── app.js                              # 载入 Markdown、渲染公式、生成目录
│   └── vendor/                             # 本地化的 marked 与 KaTeX（含字体）
├── serve.mjs                               # 本地预览用的小服务器
└── .nojekyll                               # 告诉 GitHub Pages 不要套 Jekyll
```

## 本地预览

浏览器不允许 `file://` 页面读取本地 Markdown，所以需要起一个本地服务器（任选其一）：

```bash
node serve.mjs
# 或
python -m http.server 4173
```

然后打开 <http://127.0.0.1:4173>。

## 更新内容

只改 `content/synthetic-category-theory-notes.md`，提交推送后站点自动更新。支持的写法：

- 标题：`#` 一级（页面大标题）、`##` 二级（目录主条目）、`###` 三级（目录子条目）
- 公式：行内 `$...$`，独立成行 `$$...$$`
- 表格、引用、代码块、列表按标准 GFM 书写

## 许可与致谢

- 讲义内容为个人学习笔记，不是原书译本，版权归原作者与笔记作者所有；引用、页码与定理编号请以原书为准。
- 页面代码可自由取用。
- 第三方库：[marked](https://github.com/markedjs/marked)（MIT）、[KaTeX](https://katex.org/)（MIT），
  许可证文本见 `assets/vendor/`。
