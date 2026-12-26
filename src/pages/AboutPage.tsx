import { Link } from '../app/router';

export function AboutPage() {
  return (
    <main id="main" className="page">
      <div className="about-page">
        <section>
          <span className="eyebrow"><span className="tiny-line" />ABOUT</span>
          <h1 style={{ marginTop: 10 }}>关于 JExame</h1>
          <p style={{ marginTop: 12 }}>
            JExame 是一个日语能力考（JLPT）笔试真题刷题网站，收录 N1—N5 历年真题中的文字・語彙・文法与読解部分，
            支持逐题作答、即时判分、参考译文与答案解析。
          </p>
        </section>

        <section>
          <h2>怎么用</h2>
          <ul>
            <li>在题库页选择级别（N1—N5）、年份与场次，可按题型筛选或搜索题目内容。</li>
            <li>按原卷题号查找题目。答题卡按整卷连续编号，点击选项即可判分。</li>
            <li>答题后自动展开本题解析，也可提前展开查看。错题回顾和错题本都能查看对应解析。</li>
            <li>作答记录保存在浏览器本地，答错的题目会自动进入「错题本」。</li>
          </ul>
        </section>

        <section>
          <h2>内容说明</h2>
          <ul>
            <li>解析根据配套资料和题文整理。缺少详细讲解时，提供读音、正确搭配或原文对照。有可靠译文的文章可展开「参考译文」。</li>
            <li>题干、选项和阅读材料从原卷逐页识别，缺损处结合配套解析和同场资料核对。看图题单独显示原题插图，点击即可放大。个别字词和表格仍可能有识别误差。</li>
            <li>题文和选项可复制。少数字形题含有刻意写错的字，复制这些字时会得到表示部件和位置的字符。</li>
            <li>原卷附表与题文或星号位置有出入时，网站会在解析中标明疑点，判分仍沿用参考答案。</li>
            <li>原卷有缺页或内容无法核实的题目会标为「待补全」，不计入成绩。</li>
            <li>听力部分不在本项目范围内。</li>
          </ul>
        </section>

        <section>
          <h2>本地题库</h2>
          <p>
            仓库不含试卷。把题库清单 <code>manifest.json</code> 和分卷目录 <code>papers/</code> 放在
            <code>public/content/</code> 下。看图题的插图放在同级的 <code>figures/</code> 中。
            也可以按 README 里的说明从 JSON 文件导入。
          </p>
          <div style={{ marginTop: 14 }}>
            <Link to="/" className="button button-primary">回到题库</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
