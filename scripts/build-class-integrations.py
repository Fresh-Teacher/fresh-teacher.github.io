#!/usr/bin/env python3
"""Emit all reviewed Google overlays; never rewrite source or hosted catalogs."""
import argparse
from collections import defaultdict
import importlib.util
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
WORDS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven']
PREFIXES = {**{f'P{i}': f'Primary{word}' for i, word in enumerate(WORDS, 1)},
            **{f'S{i}': f'Senior{word}' for i, word in enumerate(WORDS[:6], 1)},
            'Baby Class': 'BabyClass', 'Middle Class': 'MiddleClass', 'Top Class': 'TopClass'}
ALIASES = {'Mathematics': ['MTC', 'Mathematics', 'MathemeticalConcepts'],
           'Social Studies': ['SST'], 'Religious Education': ['RE'],
           'CRE': ['CRE', 'RE'], 'IRE': ['IRE'], 'Accounting': ['Accounts'],
           'General Paper': ['GeneralPaper', 'GP'], 'Technical Drawing': ['TD', 'TechnicalDrawing'],
           'Nutrition': ['FN'], 'Entrepreneurship': ['Entrepreneurship', 'Entreprenuership']}


def class_key(name):
    return name.lower().replace(' class', '')


def conflicting_class(row):
    classes = set(re.findall(r'\b([PS])\s*[.-]?\s*([1-7])\b', row['title'], re.I))
    return any(f'{letter.upper()}{number}' != row['class'] for letter, number in classes)


def placement(row, routes, preserve_pilot=True):
    name, kind = row['class'], row['resourceType']
    if not name:
        return [row['proposedFallbackRoute'].lstrip('/')]
    key = class_key(name)
    # Preserve the reviewed pilot exactly, including its shared notes aggregation.
    if name == 'P4' and preserve_pilot:
        spec = importlib.util.spec_from_file_location('p4', ROOT / 'scripts/build-p4-integration.py')
        pilot = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(pilot)
        paths = [pilot.destination(row)]
        if kind == 'Past Papers':
            paths.append('PrimaryFourClassPastPapers.html')
        elif kind == 'Lesson Notes':
            paths += ['PrimaryFourLessonNotes.html', 'PrimaryFourAllLessonNotes.html']
        return list(dict.fromkeys(paths))
    prefix = PREFIXES[name]
    if kind == 'Holiday Packages':
        paths = [f'more/packages-{key}']
        candidates = [f'{prefix}HolidayPackages.html', f'{prefix}PackagesPastPapers.html']
    elif kind == 'Examinations':
        return [f'more/exams-{key}']
    elif kind in {'Past Papers', 'Lesson Notes'}:
        suffix = 'PastPapers' if kind == 'Past Papers' else 'LessonNotes'
        fallback = f'{key}-past-papers' if kind == 'Past Papers' else f'{key}-notes'
        if name.endswith(' Class'):
            fallback = f'{key}-class-past-papers' if kind == 'Past Papers' else key
        subject = row['subject']
        subjects = ALIASES.get(subject, [subject.replace(' ', '')]) if subject else []
        target = next((f'{prefix}{alias}{suffix}.html' for alias in subjects
                       if f'{prefix}{alias}{suffix}.html' in routes), None)
        paths = [target if target and not conflicting_class(row) else f'more/{fallback}']
        candidates = ([f'{prefix}ClassPastPapers.html', f'{prefix}AllPastPapers.html', f'{prefix}PastPapers.html']
                      if kind == 'Past Papers' else
                      [f'{prefix}LessonNotes.html', f'{prefix}AllLessonNotes.html'])
        if name in {'Baby Class', 'Top Class'} and kind == 'Lesson Notes':
            candidates.append(f'{key.title()}AllLessonNotes.html')
    else:
        return [f'more/{key}']
    paths += [path for path in candidates if path in routes]
    return list(dict.fromkeys(paths))


def generate(report_path, output, selected=None, prefix='', preserve_pilot=True):
    if prefix and not re.fullmatch(r'[a-z0-9]+-', prefix):
        raise ValueError('Unsafe overlay prefix')
    report = json.loads(Path(report_path).read_text())
    routes = set(json.loads((ROOT / 'src/data/legacy/manifest.json').read_text()))
    routes |= set(json.loads((ROOT / 'src/data/resource-manifest.json').read_text()))
    repositories = set(json.loads((ROOT / 'src/data/catalog/repositories.json').read_text())['repositories'])
    repositories |= {'general', 'primary-general', 'olevel-general', 'alevel-general', 'nursery-general', 'tertiary'}
    sources = {}
    groups = defaultdict(list)
    for row in report['documents']:
        name = row['class'] or row['level'] or 'General Resources'
        key = class_key(row['class']) if row['class'] else 'general'
        if selected and key not in selected:
            continue
        category = row['category']
        if not re.fullmatch(r'[a-z0-9.-]+', category):
            raise ValueError(f'Unsafe category: {category}')
        if category not in sources:
            sources[category] = {item['pdfUrl']: item for item in json.loads((ROOT / f'src/data/new-documents/{category}.json').read_text())}
        item = sources[category].get(row['url'])
        if not item or item['title'] != row['title'] or item.get('description', '') != row['description']:
            raise ValueError(f'Audit does not match source: {category}: {row["title"]}')
        paths = placement(row, routes, preserve_pilot)
        for path in paths:
            if path not in routes and not (path.startswith('more/') and path[5:] in repositories):
                raise ValueError(f'Unsupported destination: {path}')
        groups[key].append({'item': item, 'path': paths[0], 'paths': paths, 'class': name,
                            'resourceType': row['resourceType'], 'subject': row['subject']})
    # Validate everything before writing any output; repeat runs are deterministic.
    output = Path(output)
    output.mkdir(parents=True, exist_ok=True)
    for key, entries in sorted(groups.items()):
        (output / f'{prefix}{key}.json').write_text(json.dumps(entries, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'total': sum(map(len, groups.values())), 'classes': {k: len(v) for k, v in sorted(groups.items())}}, indent=2))
    return groups


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--report', type=Path, default=ROOT / '.lovable/audits/google-classification-20261213/report.json')
    parser.add_argument('--output', type=Path, default=ROOT / 'src/data/integrated-documents')
    parser.add_argument('--class', dest='classes', action='append', choices=[class_key(name) for name in PREFIXES] + ['general'])
    args = parser.parse_args()
    generate(args.report, args.output, args.classes)
