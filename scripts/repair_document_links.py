"""Find and verify replacement addresses for documents moved between repositories."""
from __future__ import annotations

from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlsplit
from urllib.request import Request, urlopen


def safe_url(url: str) -> str:
    """Encode spaces and fragments in filenames without double-encoding existing URLs."""
    return quote(url.strip(), safe=":/?&=%+.,;@!$'()*[]~-")


def candidates(url: str, manifest: dict, repository: str | None = None) -> list[str]:
    """Return the original address followed by plausible raw-repository replacements."""
    original = safe_url(url)
    parts = urlsplit(original)
    filename = parts.path.rsplit("/", 1)[-1]
    options = [original]
    if parts.netloc == "fresh-teacher.github.io" and repository:
        options.append(f"https://raw.githubusercontent.com/Fresh-Teacher/{repository}/HEAD/{filename}")
    if parts.netloc == "s6-fresh-teacher.vercel.app":
        for name in ("s6-notes", "s6-past-papers"):
            options.append(f"https://raw.githubusercontent.com/Fresh-Teacher/{name}/HEAD/{filename}")
    for record in manifest.values() if isinstance(manifest, dict) else []:
        if isinstance(record, dict) and record.get("oldUrl") == url and record.get("pdfUrl"):
            options.append(safe_url(str(record["pdfUrl"])))
    return list(dict.fromkeys(options))


def verify_pdf(url: str) -> dict[str, str]:
    """Verify a small prefix of the remote file instead of downloading the whole PDF."""
    request = Request(url, headers={"User-Agent": "FreshTeacherCatalog/1.0", "Range": "bytes=0-1023"})
    try:
        with urlopen(request, timeout=30) as response:
            prefix = response.read(1024)
            if not prefix.startswith(b"%PDF-"):
                return {"status": "not_pdf"}
            return {"status": "verified"}
    except HTTPError as error:
        if error.code == 404:
            return {"status": "missing"}
        if error.code in {408, 425, 429, 500, 502, 503, 504}:
            return {"status": "retry"}
        return {"status": "not_pdf"}
    except (URLError, TimeoutError):
        return {"status": "retry"}


def resolve(old_url: str, candidate_urls: list[str], manifest: dict) -> dict[str, str]:
    """Resolve only a verified PDF; preserve temporary failures for a later retry."""
    saw_retry = False
    for candidate in candidate_urls:
        result = verify_pdf(candidate)
        if result["status"] == "verified":
            return {"status": "verified", "resolvedUrl": candidate}
        saw_retry = saw_retry or result["status"] == "retry"
    return {"status": "retry" if saw_retry else "missing", "oldUrl": old_url}
