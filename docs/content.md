# 题库格式

源文件为 UTF-8 JSON，也可以用 gzip 压缩成 `.json.gz`。顶层包含 `format`（值为 `2`）和 `papers`（试卷数组）。完整字段见 [src/content/types.ts](../src/content/types.ts)。

## 试卷

- 每份试卷填写 `id`、`level`、`year`、`month`、`title`、`source` 和 `sections`。编号格式为 `n级别-年份-月份`，月份写成两位数。月份未知时，`month` 取 0，编号以 `-00` 结尾。
- 每个大题填写 `id`、`name`、`kind`、`instruction`、`passages` 和 `questions`。类型取 `vocab`、`grammar` 或 `reading`。没有文章时，`passages` 用空数组。译文放在可选的 `translations` 数组中，与文章一一对应。

## 题目

- `number` 从 1 开始，在整卷内连续编号。`sourceNumber` 是原卷题号。作答记录按试卷 ID 和整卷题号保存。
- `prompt` 为题干，用双下划线标出画线部分。`options` 填四个选项。`passage` 从 0 开始索引当前大题的文章，无文章时填 -1。
- 可判分题设 `complete: true`，`answer` 填 1 到 4 的选项编号。`solution` 至少写解题依据 `reason`、逐项说明 `notes` 或语序 `order` 中的一项。说明按选项编号索引，原文摘录 `excerpt` 必须出自本题所属文章。
- 待补全题设 `complete: false` 和 `answer: null`，用 `note` 注明原因，省略 `solution`。

## 导入与核对

```sh
python scripts/import-reading.py --source papers.json --partial
python scripts/import-reading.py --source papers.json --partial --check
```

导入会重建清单并覆盖同名分卷。请一次传入要显示的全部试卷。`--partial` 允许缺少部分级别或题型，`--check` 只比对结果。删除清单中的试卷不会删除旧文件。
