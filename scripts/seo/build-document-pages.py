"""Keep a fixed, class-balanced discovery sample; never infer upload dates or popularity."""
import json
import re
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[2]
MAX_DOCUMENT_PAGES = 48

def slug(item):
    a, b = 2166136261, 5381
    for character in item['pdfUrl']:
        c = ord(character)
        a = ((a ^ c) * 16777619) & 0xffffffff
        b = ((b * 33) ^ c) & 0xffffffff
    title = re.sub(r'\.(pdf|docx?|pptx?|xlsx?)$', '', item['title'].strip(), flags=re.I)
    title = re.sub(r'[_-]+', ' ', unquote(title))
    title = re.sub(r'\b([ps])[\s.]*([1-7])\b', r'\1.\2', title, flags=re.I)
    text = re.sub('[^a-z0-9]+', '-', title.lower()).strip('-')[:90] or 'document'
    return f'{a:08x}{b:08x}-{text}'

pages = []
seen = set()
for key in ['baby', 'middle', 'top', *[f'p{i}' for i in range(1, 8)], *[f's{i}' for i in range(1, 7)]]:
    entries = json.loads((ROOT / f'src/data/integrated-documents/asbat-{key}.json').read_text())
    # Existing catalog order, PDF records only, three representatives per class.
    count = 0
    for entry in entries:
        item = entry['item']
        if not unquote(item['pdfUrl']).lower().endswith('.pdf') or item['pdfUrl'] in seen:
            continue
        seen.add(item['pdfUrl'])
        pages.append({'slug': slug(item), 'title': item['title'], 'class': entry['class']})
        count += 1
        if count == 3:
            break
assert 0 < len(pages) <= MAX_DOCUMENT_PAGES
(ROOT / 'src/data/seo-document-pages.json').write_text(json.dumps(pages, indent=2) + '\n')
print(f'Selected {len(pages)} existing document pages across 16 classes.')
