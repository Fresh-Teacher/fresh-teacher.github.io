"""Build the reviewed P4 overlay without editing the source/hosted catalog."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SUBJECT_PAGES = {
    'English': 'PrimaryFourEnglishPastPapers.html',
    'Science': 'PrimaryFourSciencePastPapers.html',
    'Social Studies': 'PrimaryFourSSTPastPapers.html',
    'Mathematics': 'PrimaryFourMTCPastPapers.html',
    'Religious Education': 'PrimaryFourREPastPapers.html',
}


def destination(row):
    kind = row['resourceType']
    if kind == 'Holiday Packages':
        return 'more/packages-p4'
    if kind == 'Lesson Notes':
        return 'PrimaryFourAllLessonNotes.html' if row['subject'] else 'more/p4-notes'
    if kind == 'Past Papers':
        # A secondary-grade title conflicts with its source class; do not force a subject.
        import re
        conflict = re.search(r'\bS[1-6]\b', row['title'], re.I)
        return SUBJECT_PAGES.get(row['subject'], 'more/p4-past-papers') if not conflict else 'more/p4-past-papers'
    return 'more/p4'


def build():
    report = json.loads((ROOT / '.lovable/audits/google-classification-20261213/report.json').read_text())
    result = []
    for row in report['documents']:
        if row['class'] != 'P4':
            continue
        source = json.loads((ROOT / f"src/data/new-documents/{row['category']}.json").read_text())
        item = next(item for item in source if item['pdfUrl'] == row['url'])
        path = destination(row)
        paths = [path]
        if row['resourceType'] == 'Past Papers':
            paths.append('PrimaryFourClassPastPapers.html')
        elif row['resourceType'] == 'Lesson Notes':
            paths.append('PrimaryFourLessonNotes.html')
            paths.append('PrimaryFourAllLessonNotes.html')
        result.append({'item': item, 'path': path, 'paths': list(dict.fromkeys(paths)),
                       'class': 'P4', 'resourceType': row['resourceType'], 'subject': row['subject']})
    output = ROOT / 'src/data/integrated-documents/p4.json'
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
    print(f'Generated {len(result)} P4 entries; source catalogs unchanged.')


if __name__ == '__main__':
    build()
