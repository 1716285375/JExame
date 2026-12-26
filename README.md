<p align="center"><img src="public/favicon.svg" width="68" alt="" /></p>
<h1 align="center">JExame</h1>
<p align="center">JLPT N1–N5 笔试练习 · 文字、词汇、语法、读解</p>
<p align="center">
  <strong><a href="https://1716285375.github.io/JExame/">在线练习 ↗</a></strong> ·
  <a href="public/content">浏览题库</a> ·
  <a href="docs/content.md">题库格式</a>
</p>

## 实机演示

选好试卷，点击选项就能看解析。答错的题自动收进错题本，改对后移出。进度保存在当前浏览器。

[![从答题、查看解析到重做错题、查看成绩的实机录屏](docs/demo/practice.gif)](https://1716285375.github.io/JExame/)

直接试一题　[汉字读音](https://1716285375.github.io/JExame/#/exam/n1-2026-07?q=1) · [语句排序](https://1716285375.github.io/JExame/#/exam/n1-2026-07?q=36) · [短篇阅读](https://1716285375.github.io/JExame/#/exam/n1-2026-07?q=45)

<details>
<summary>查看题库首页和阅读题截图</summary>

![按级别、年份、场次和题型查找试卷](docs/demo/library.png)

![阅读材料、题目和答题卡](docs/demo/reading.png)

</details>

## 题库

共 119 套、8,270 题，含 8,221 道可判分题。材料不全的 49 题暂不计分。另有 53 题的原始资料存在疑点，解析中已注明。

## 本地运行

使用 Node.js 22.12+ 和 npm。试卷、解析和插图已随仓库提供，无需另外导入。

```sh
git clone https://github.com/1716285375/JExame.git
cd JExame
npm ci
npm run dev
```

打开 [127.0.0.1:5173](http://127.0.0.1:5173)。运行 `npm run build` 构建，`npm run preview` 预览。
