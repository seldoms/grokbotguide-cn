# Grok Bot OS 中文版

非官方中文站。原站：[grokbotguide.dev](https://grokbotguide.dev/)（作者 [@AnatoliKopadze](https://x.com/AnatoliKopadze)），内容素材来自 x.ai 官方指南。本站为学习交流用途，与 xAI 无关。

## 这站想回答的问题

**当机器人能干活了，人该干什么？** 答案：人管判断，Bot 管执行，事在台账里流动，时间由例程驱动。

## 网站地图

- `index.html` — 首页：命题、五要素（人 / 事 / 项目 / 时间 / Bot）关系图、一日时间线
- `learn.html` — 学：入门 13 卡阅读路径、定价、术语表
- `atlas.html` — 编：知识图谱（机器人 / 应用 / 提示词目录）与团队编制
- `rules.html` — 法：设计模式 12 条、官方提示词
- `cases.html` — 例：实战样例（多设备、多 IM、多渠道的真实编制）
- `lab.html` — 练：机器人演练场，一句话生成你的第一个 Bot
- `sources.html` — 源：来源列表与关于本站

## 本地运行

纯静态站，无构建步骤：

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000
```

已部署到 GitHub Pages（仓库 Settings → Pages → main 分支根目录）。

## 结构

- `style.css` — 全站共享样式（设计 token：纸面 / 墨 / 琥珀信号色）
- `data.js` — 内容数据（节点、卡片、目录），图谱与各页共用
- `app.js` — 知识图谱渲染与交互（atlas 页）
- `v-grok/` — 「Grok 官方风」对照版本（进行中）

## 进度

三步走：① 复刻（已完成，见 git 历史）→ ② 升华（当前：按五要素重构全站）→ ③ 自动化更新。

目录型内容（91 个机器人、提示词、来源）已全量上架，逐条详情标注「待补全」的会逐个补齐。
