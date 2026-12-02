# Grok Bot OS 中文版

非官方中文复刻站。原站：[grokbotguide.dev](https://grokbotguide.dev/)（作者 [@AnatoliKopadze](https://x.com/AnatoliKopadze)），内容素材来自 x.ai 官方指南。本站为学习交流用途，与 xAI 无关。

## 这是什么

把整个 Grok Bot 玩法手册做成一张可交互的知识图谱：入门 13 张卡、官方机器人 55 个、社区机器人 36 个、设计模式 12 个、官方提示词 18 个、应用与来源目录，点开任意节点看详情。

## 本地运行

纯静态站，无构建步骤：

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000
```

也可以直接部署到 GitHub Pages（仓库 Settings → Pages → 从 main 分支根目录发布）。

## 结构

- `index.html` — 页面骨架
- `data.js` — 全部中文内容数据（节点、卡片、目录）
- `app.js` — 知识图谱渲染与交互（拖动、缩放、搜索、筛选、详情面板、深浅色）
- `style.css` — 样式

## 进度

三步走：① 复刻（当前版本）→ ② 升华 → ③ 自动化更新。

第一版已全量：入门 13 卡、模式第 1 条、定价、术语表、演练场、创始人团队、样板机器人与提示词正文。其余机器人/提示词/来源为完整目录（名称、类别、x.ai 商店链接），详情标注「待补全」，后续逐个补齐。
