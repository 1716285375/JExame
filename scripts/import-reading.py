"""Build the written JLPT library from the proofread PDF transcription."""
from __future__ import annotations

import argparse
from collections import Counter
import gzip
import json
from pathlib import Path
import re

PROJECT = Path(__file__).resolve().parent.parent
SOURCE = PROJECT / 'scripts' / 'data' / 'written.json.gz'
CONTENT = PROJECT / 'public' / 'content'
REPORT = PROJECT / 'reports' / 'import-report.json'
LEVELS = ['N1', 'N2', 'N3', 'N4', 'N5']
KINDS = ('vocab', 'grammar', 'reading')
FIGURES = {'apples', 'desk', 'rooms'}
FORBIDDEN = re.compile(
    r'(?:<\s*(?:img|embed|object|iframe|svg|canvas|script)\b|!\[|file://|data:image|'
    r'base64,|聴解|听力原文|听力译文|听解|問題\s*1では、まず質問)', re.I
)


def write_json(path, obj, pretty=False):
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(obj, ensure_ascii=False, indent=2 if pretty else None)
    if not path.exists() or path.read_text(encoding='utf-8') != text:
        tmp = path.with_suffix('.json.tmp')
        tmp.write_text(text, encoding='utf-8')
        try:
            tmp.replace(path)
        except PermissionError as exc:
            # Some Windows readers allow writes but deny replacement of a served file.
            if getattr(exc, 'winerror', None) != 5 or not path.is_file():
                raise
            path.write_text(text, encoding='utf-8')
            tmp.unlink()


def inspect_solution(section, q, key):
    """A solution belongs to this question, even when printed numbers restart."""
    solution = q.get('solution')
    if 'analysis' in q:
        raise ValueError(f'Legacy explanation field in {key}')
    if not q['complete']:
        if solution is not None:
            raise ValueError(f'Pending question contains an answer explanation {key}')
        return
    text_fields = {'meaning', 'reason', 'caution', 'excerpt'}
    if (not isinstance(solution, dict) or set(solution) - text_fields - {'notes', 'order'}
            or not set(solution).intersection({'notes', 'reason', 'order'})):
        raise ValueError(f'Missing or malformed solution {key}')
    for field in text_fields.intersection(solution):
        if not isinstance(solution[field], str) or not solution[field].strip():
            raise ValueError(f'Empty {field} in solution {key}')
    if 'notes' in solution:
        notes = solution['notes']
        if not isinstance(notes, dict) or not notes or any(
                n not in {'1', '2', '3', '4'} or not isinstance(t, str) or not t.strip()
                for n, t in notes.items()):
            raise ValueError(f'Invalid option notes {key}')
    if 'excerpt' in solution:
        if (section['kind'] != 'reading' or q['passage'] < 0
                or solution['excerpt'] not in section['passages'][q['passage']]):
            raise ValueError(f'Excerpt is not from the current passage {key}')
    ordering = '組み立て' in section['name']
    if 'order' in solution:
        order = solution['order']
        slots = re.findall(r'＿＿|★', q['prompt'])
        if (not ordering or not isinstance(order, list) or any(type(n) is not int for n in order)
                or sorted(order) != [1, 2, 3, 4] or len(slots) != 4 or slots.count('★') != 1
                or order[slots.index('★')] != q['answer']):
            raise ValueError(f'Order does not match the printed star or answer {key}')
    elif ordering and not solution.get('caution'):
        raise ValueError(f'Unexplained missing order {key}')


def inspect_paper(paper, *, partial=False):
    pid = paper['id']
    if (paper['level'] not in LEVELS or paper['month'] not in (0, 7, 12)
            or not re.fullmatch(r'n[1-5]-20\d\d-(?:00|07|12)', pid)
            or pid != f"{paper['level'].lower()}-{paper['year']}-{paper['month']:02}"):
        raise ValueError(f'Invalid identifier {pid}')
    found = FORBIDDEN.search(json.dumps(paper, ensure_ascii=False))
    if found:
        raise ValueError(f'{pid} contains non-written material or markup: {found[0]}')
    counts = Counter()
    pending = []
    illustrated = []
    references = Counter()
    cautions = []
    number = 0
    for section in paper['sections']:
        kind = section['kind']
        if kind not in KINDS or not section['questions']:
            raise ValueError(f'Unexpected section in {pid}')
        if 'explanation' in section or 'translation' in section:
            raise ValueError(f'Legacy section reference in {pid}')
        if 'translations' in section:
            translations = section['translations']
            if (not isinstance(translations, list) or len(translations) != len(section['passages'])
                    or any(not isinstance(t, str) for t in translations)):
                raise ValueError(f'Invalid passage translations in {pid}')
            references['translations'] += sum(bool(t) for t in translations)
        for q in section['questions']:
            number += 1
            counts[kind] += 1
            key = f'{pid}#{number}'
            if q['number'] != number or q['sourceNumber'] < 1:
                raise ValueError(f'Disordered question {key}')
            if len(q['options']) != 4 or not -1 <= q['passage'] < len(section['passages']):
                raise ValueError(f'Invalid choices or passage {key}')
            variants = any(re.search(r'[⿰-⿿]', option) for option in q['options'])
            if bool(q.get('spellingVariants')) != variants:
                raise ValueError(f'Missing or unexpected spelling variant flag {key}')
            if variants and (len(set(q['options'])) != 4 or
                             not (PROJECT / 'src/styles/spelling.woff2').is_file()):
                raise ValueError(f'Missing font or indistinguishable spelling choices {key}')
            if 'table' in q:
                rows = q['table'].splitlines()
                if len(rows) < 2 or not all(r.count('\t') == rows[0].count('\t') > 0 for r in rows):
                    raise ValueError(f'Broken table {key}')
            figure = q.get('figure')
            if figure is not None:
                if figure not in FIGURES or not (CONTENT / 'figures' / f'{figure}.png').is_file():
                    raise ValueError(f'Unknown or missing diagram {key}')
                illustrated.append(number)
            inspect_solution(section, q, key)
            if not q['complete']:
                if q['answer'] is not None or not q.get('note'):
                    raise ValueError(f'Unreviewed grade {key}')
                pending.append(dict(number=number, sourceNumber=q['sourceNumber'],
                                    section=section['name'], reason=q['note']))
                continue
            references['questions'] += 1
            references.update(q['solution'].keys())
            if 'caution' in q['solution']:
                cautions.append(number)
            if not (q['prompt'].strip() and all(c.strip() for c in q['options'])
                    and q['answer'] in range(1, 5)
                    and q['options'].count(q['options'][q['answer']-1]) == 1):
                raise ValueError(f'Incomplete graded question {key}')
            if q['prompt'].count('__') % 2 or ('下線' in section['instruction'] and '__' not in q['prompt']):
                raise ValueError(f'Invalid underline {key}')
            if kind == 'reading' or '文章の文法' in section['name']:
                if q['passage'] < 0 or not section['passages'][q['passage']].strip():
                    raise ValueError(f'Missing passage {key}')
                if '文章の文法' in section['name'] and f"【{q['sourceNumber']}" not in section['passages'][q['passage']]:
                    raise ValueError(f'Missing blank {key}')
            if '組み立て' in section['name'] and q['prompt'].count('★') != 1:
                raise ValueError(f'Missing star {key}')
    if not counts or (not partial and set(counts) != set(KINDS)):
        raise ValueError(f'Missing subject in {pid}')
    meta = {field: paper[field] for field in ('id', 'level', 'year', 'month', 'title')}
    if paper.get('notice'):
        meta['notice'] = paper['notice']
        meta['edition'] = paper['edition']
    meta.update(questions=number, complete=number-len(pending), sections=len(paper['sections']))
    meta.update({kind: counts[kind] for kind in KINDS})
    return meta, dict(**meta, source=paper.get('source', ''), pending=pending, illustrated=illustrated,
                      solutions=dict(references), reviewNumbers=cautions)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group()
    source.add_argument('--source', type=Path, help='UTF-8 JSON or JSON.gz')
    source.add_argument('--from-site', action='store_true', help='Use the published papers in public/content')
    parser.add_argument('--partial', action='store_true', help='Allow a subset of levels and question types')
    parser.add_argument('--export', type=Path, help='Write an editable JSON copy and exit')
    parser.add_argument('--check', action='store_true', help='Compare the site with the source without writing')
    args = parser.parse_args()
    use_site = args.from_site or (args.source is None and not SOURCE.exists())
    if use_site:
        files = sorted((CONTENT / 'papers').glob('*.json'))
        papers = []
        for path in files:
            paper = json.loads(path.read_text(encoding='utf-8'))
            if paper['id'] != path.stem:
                raise ValueError(f'Paper ID does not match filename: {path.name}')
            papers.append(paper)
        if not papers:
            parser.error('找不到分卷文件。请用 --source 指定 JSON 或 JSON.gz 文件。')
        data = dict(format=2, papers=papers)
    else:
        path = args.source or SOURCE
        if not path.is_file():
            parser.error('找不到指定的题库文件。')
        raw = path.read_bytes()
        data = json.loads(gzip.decompress(raw) if path.suffix == '.gz' else raw)
    if data['format'] != 2:
        raise ValueError('Unexpected input format')
    if args.export:
        write_json(args.export, data, True)
        return
    papers = sorted(data['papers'], key=lambda p: (p['level'], -p['year'], -p['month']))
    if not papers:
        parser.error('题库中没有试卷。')
    metadata, rows = zip(*(inspect_paper(p, partial=args.partial) for p in papers))
    if len(set(p['id'] for p in papers)) != len(papers):
        raise ValueError('Duplicate paper ID')
    levels = sorted(set(p['level'] for p in papers))
    if not args.partial and levels != LEVELS:
        raise ValueError('At least one level is missing')
    manifest = dict(levels=levels, papers=list(metadata),
                    totalQuestions=sum(m['questions'] for m in metadata))
    report = dict(papers=len(papers), questions=manifest['totalQuestions'],
                  complete=sum(m['complete'] for m in metadata),
                  illustrated=sum(len(r['illustrated']) for r in rows),
                  byKind={k: sum(m[k] for m in metadata) for k in KINDS},
                  solutions=dict(sum((Counter(r['solutions']) for r in rows), Counter())),
                  details=list(rows))
    # Source filenames and review notes are local metadata, not web assets.
    fields = ('id', 'level', 'year', 'month', 'title', 'edition', 'notice', 'sections')
    outputs = [(CONTENT / 'papers' / (p['id'] + '.json'),
                {field: p[field] for field in fields if field in p}) for p in papers]
    outputs.append((CONTENT / 'manifest.json', manifest))
    if not use_site:
        outputs.append((REPORT, report))
    for path, obj in outputs:
        if args.check:
            if json.loads(path.read_text(encoding='utf-8')) != obj:
                raise ValueError(f'Stale build: {path}')
        else:
            write_json(path, obj, pretty=True)
    print(json.dumps({k: v for k, v in report.items() if k != 'details'}))


if __name__ == '__main__':
    main()
