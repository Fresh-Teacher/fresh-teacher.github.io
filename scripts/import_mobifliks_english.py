"""Offline English movie import using the shared, byte-validating Mobifliks pipeline.

Example:
  python scripts/import_mobifliks_english.py --cache /tmp/mobifliks-english \
    --review /tmp/english-report.json --links-output /tmp/english-links.json --merge

Only exact source links are accepted; payment/member access is never bypassed.
Use --transaction-template-file only with an authorized download link.
"""
from import_mobifliks_luganda import main


if __name__ == "__main__":
    main(category_id=2)