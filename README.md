# JExame

JLPT N1–N5 笔试练习，涵盖文字、词汇、语法和读解。

按级别、年份和题型选题，也可以直接搜索题干或文章。作答后显示答案和解析，错题自动收进错题本。进度保存在当前浏览器。

## 本地运行

使用 Node.js 22.12+ 和 npm。

```sh
npm ci
npm run dev
```

打开 [127.0.0.1:5173](http://127.0.0.1:5173)。首次启动会提示加载题库。

## 题库

仓库不含试卷、解析和插图。已有 JExame 题库目录时，把 `manifest.json`、`papers/` 和可选的 `figures/` 放到 `public/content/`，刷新页面即可。

如果手头是[题库源文件](docs/content.md)，用 Python 3.10+ 导入。只有一套试卷也可以。

```sh
python scripts/import-reading.py --source papers.json --partial
```

## 构建

`npm run build` 生成 `dist/`，`npm run preview` 在本地预览。构建时会复制本机题库，公开部署前请检查输出目录。
