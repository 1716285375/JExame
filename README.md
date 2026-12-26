# JExame

[在线练习](https://1716285375.github.io/JExame/) · [浏览题库](public/content) · [题库格式](docs/content.md)

JLPT N1–N5 笔试练习，覆盖文字、词汇、语法和读解。选好年份和场次就能答题。答错的题会自动进入错题本，改对后移出。进度保存在当前浏览器。

## 题库

内置 119 套试卷，共 8,270 题。8,221 题可判分，49 题因材料不全暂不计分。原卷和参考答案有出入的 53 题，解析里有说明。

## 本地运行

使用 Node.js 22.12+ 和 npm。试卷、解析和插图已随仓库提供，无需另外导入。

```sh
git clone https://github.com/1716285375/JExame.git
cd JExame
npm ci
npm run dev
```

打开 [127.0.0.1:5173](http://127.0.0.1:5173)。运行 `npm run build` 构建，`npm run preview` 预览。
