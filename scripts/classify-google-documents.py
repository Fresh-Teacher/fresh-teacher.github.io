#!/usr/bin/env python3
"""Read-only Google catalog classifier. No network calls or catalog writes."""
import argparse
from collections import Counter
import gzip
import hashlib
import json
from pathlib import Path
import re
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
GOOGLE_HOSTS = {"drive.google.com", "docs.google.com", "drive.usercontent.google.com"}
SUBJECTS = {
    "Mathematics": r"\b(?:mathematics|maths?|mtc|m\s+t\s+c)\b",
    "English": r"\b(?:english|eng)\b",
    "Science": r"\b(?:science|sci)\b",
    "Social Studies": r"\b(?:social studies|sst|s\s+s\s+t)\b",
    "CRE": r"\b(?:cre|christian religious education)\b",
    "IRE": r"\b(?:ire|islamic religious education)\b",
    "Religious Education": r"\breligious education\b",
    "Art": r"\b(?:art|art and design|fine art)\b",
    "ICT": r"\b(?:ict|computer(?:s| studies)?|computing)\b",
    "Kiswahili": r"\b(?:kiswahili|swahili)\b",
    "Biology": r"\bbiology\b",
    "Physics": r"\bphysics\b",
    "Chemistry": r"\bchemistry\b",
    "Geography": r"\bgeography\b",
    "History": r"\bhistory\b",
    "Agriculture": r"\b(?:agriculture|agric)\b",
    "Entrepreneurship": r"\bentrepreneurship\b",
    "Commerce": r"\bcommerce\b",
    "Literature": r"\bliterature\b",
    "Luganda": r"\bluganda\b",
    "Local Language": r"\blocal language\b",
    "French": r"\bfrench\b",
    "Latin": r"\blatin\b",
    "Technical Drawing": r"\btechnical drawing\b",
    "Nutrition": r"\bnutrition\b",
    "Physical Education": r"\bphysical education\b",
    "Accounting": r"\b(?:accounting|accounts)\b",
    "Economics": r"\beconomics\b",
    "General Paper": r"\bgeneral paper\b",
    "Literacy": r"\bliteracy\b",
}
# Explicit description labels can represent one curriculum subject or discipline.
DESCRIPTION_LABELS = {
    "social studies with religious education": "Social Studies",
    "art and design": "Art",
    "computer": "ICT",
    "accounts": "Accounting",
    "business & management": "Business & Management",
    "records & library science": "Records & Library Science",
    "computing & it": "Computing & IT",
    "mathematics & statistics": "Mathematics & Statistics",
    "law & legal studies": "Law & Legal Studies",
    "engineering & technical trades": "Engineering & Technical Trades",
    "social sciences & humanities": "Social Sciences & Humanities",
    "education & pedagogy": "Education & Pedagogy",
    **{subject.lower(): subject for subject in SUBJECTS},
}


def normalized(value):
    return re.sub(r"\s+", " ", re.sub(r"[_.-]", " ", value.lower())).strip()


def subject_matches(value):
    text = normalized(value)
    matches = {name for name, pattern in SUBJECTS.items() if re.search(pattern, text)}
    if matches & {"CRE", "IRE"}:
        matches.discard("Religious Education")
    return sorted(matches)


def subject_of(item):
    description = item.get("description", "")
    label = normalized(re.split(r"[—–]", description, maxsplit=1)[-1])
    if label in {"other subjects", "all subjects", "mixed subjects", "general tertiary resources"}:
        return None, "fallback", "Explicit mixed or unspecified description label"
    if label in DESCRIPTION_LABELS:
        return DESCRIPTION_LABELS[label], "description", "Recognized description subject label"
    # A compound description must not be overridden by a title mentioning only one subject.
    if "—" in description or "–" in description:
        matches = subject_matches(label)
        if len(matches) == 1:
            return matches[0], "description", "Single description subject match"
        if len(matches) > 1:
            return None, "fallback", "Multiple subjects in description"
    title = normalized(item.get("title", ""))
    if re.search(r"\b(?:all subjects|mixed subjects|multi subject)\b", title):
        return None, "fallback", "Explicit mixed-subject title"
    matches = subject_matches(title)
    if len(matches) == 1:
        return matches[0], "title", "Single title subject match"
    return None, "fallback", "Multiple subjects in title" if matches else "No clear subject label"


def source_hierarchy(category):
    key = category
    resource_type = None
    for prefix, name in (("packages-", "Holiday Packages"), ("exams-", "Examinations")):
        if key.startswith(prefix):
            key, resource_type = key[len(prefix):], name
            break
    for suffix, name in (("-past-papers", "Past Papers"), ("-notes", "Lesson Notes")):
        if key.endswith(suffix):
            key, resource_type = key[:-len(suffix)], name
            break
    key = key.removesuffix("-class")
    if re.fullmatch(r"p[1-7]", key):
        return key.upper(), "Primary", resource_type
    if re.fullmatch(r"s[1-6]", key):
        return key.upper(), "O-Level" if int(key[1]) <= 4 else "A-Level", resource_type
    if key in {"baby", "middle", "top"}:
        return key.title() + " Class", "Nursery", resource_type
    levels = {"primary-general": "Primary", "olevel-general": "O-Level", "alevel-general": "A-Level", "nursery-general": "Nursery", "tertiary": "Tertiary"}
    return None, levels.get(category), resource_type


def classify(category, item):
    class_name, level, resource_type = source_hierarchy(category)
    subject, subject_source, reason = subject_of(item)
    if class_name and resource_type:
        placement = "class_resource_subject" if subject else "subject_fallback"
        destination = f"{class_name} → {resource_type} → {subject or 'Mixed or Unspecified Subjects'}"
    elif class_name:
        placement = "resource_type_fallback"
        destination = f"{class_name} → Mixed Documents"
    elif level:
        placement = "class_resource_fallback"
        destination = f"{level} (All Classes)"
    else:
        placement = "general_fallback"
        destination = "General Resources"
    # These are proposed targets, not a claim that the beta collection is integrated.
    class_key = class_name.lower().replace(" class", "") if class_name else None
    if class_key:
        fallback_key = category if resource_type else class_key
        fallback_route = f"/more/{fallback_key}"
    else:
        fallback_route = None
    proposed_route = fallback_route or f"/more/{category if level else 'general'}"
    return {
        "category": category, "title": item.get("title", ""),
        "description": item.get("description", ""), "url": item["pdfUrl"],
        "class": class_name, "level": level, "resourceType": resource_type,
        "subject": subject, "subjectSource": subject_source, "reason": reason,
        "placement": placement, "destination": destination,
        "fallbackRoute": fallback_route, "proposedFallbackRoute": proposed_route,
        "currentBetaRoute": f"/new-documents/{category}",
    }


def read_catalog(catalog):
    documents = []
    digest = hashlib.sha256()
    for path in sorted(Path(catalog).glob("*.json")):
        data = path.read_bytes()
        digest.update(path.name.encode() + b"\0" + data)
        if path.stem == "index":
            continue
        for item in json.loads(data):
            parsed = urlparse(item.get("pdfUrl", ""))
            if parsed.scheme == "https" and parsed.hostname in GOOGLE_HOSTS and not parsed.username and not parsed.password:
                documents.append(classify(path.stem, item))
    if not documents:
        raise ValueError("No Google documents found in catalog")
    return documents, digest.hexdigest()


def build_report(catalog, audit=None, expected_total=None, expected_available=None, expected_review=None):
    documents, digest = read_catalog(catalog)
    if expected_total is not None and len(documents) != expected_total:
        raise ValueError(f"Catalog differs: expected {expected_total} documents, found {len(documents)}")
    verification = {"status": "unverified", "auditProvided": False, "note": "No historical audit supplied; no live availability checks performed."}
    if audit is not None:
        audit = Path(audit)
        opener = gzip.open if audit.suffix == ".gz" else open
        with opener(audit, "rt", encoding="utf-8") as file:
            rows = json.load(file)
        if not isinstance(rows, list):
            raise ValueError("Audit must contain a list of category, url and status records")
        retained = [row for row in rows if row.get("status") != "confirmed_missing"]
        actual = Counter((doc["category"], doc["url"]) for doc in documents)
        expected = Counter((row["category"], row["url"]) for row in retained)
        if actual != expected:
            raise ValueError("Catalog differs from retained audit records")
        statuses = Counter(row["status"] for row in retained)
        if set(statuses) - {"available", "review"}:
            raise ValueError("Audit contains unknown retained statuses")
        for status, count in (("available", expected_available), ("review", expected_review)):
            if count is not None and statuses[status] != count:
                raise ValueError(f"Audit differs: expected {count} {status}, found {statuses[status]}")
        verification = {"status": "historical_audit_matched", "auditProvided": True, "counts": dict(statuses), "note": "Historical availability only; no live checks performed."}
    elif expected_available is not None or expected_review is not None:
        raise ValueError("Availability counts require a real audit; cannot verify without it")
    def counts(field):
        return dict(sorted(Counter(doc[field] or "Unspecified" for doc in documents).items()))
    hierarchy = Counter((doc["class"] or doc["level"] or "General", doc["resourceType"] or "Unspecified", doc["subject"] or "Unspecified") for doc in documents)
    return {
        "dryRun": True, "catalogModified": False, "total": len(documents),
        "catalogSha256": digest, "verification": verification,
        "categories": counts("category"), "classes": counts("class"), "levels": counts("level"),
        "resourceTypes": counts("resourceType"), "subjects": counts("subject"),
        "placements": counts("placement"), "fallbackDestinations": counts("proposedFallbackRoute"),
        "hierarchyCounts": [{"classOrLevel": group[0], "resourceType": group[1], "subject": group[2], "count": count} for group, count in sorted(hierarchy.items())],
        "documents": documents,
        "integrationNotes": [
            "New documents remain on separate beta pages; proposed placements are not applied.",
            "Mixed class/type /more routes exist, but load a separate repository catalog.",
            "All-classes and general /more routes require wiring before integration.",
            "Global search coverage must be checked during integration; classification does not index documents.",
        ],
    }


def markdown_summary(report):
    lines = ["# Google document classification dry run", "", f"Total Google document entries: **{report['total']:,}**.", "", "Catalog unchanged. No documents moved, removed, or added to search.", "", f"Verification: {report['verification']['note']}", ""]
    for label, field in (("Classes", "classes"), ("Resource types", "resourceTypes"), ("Subjects", "subjects"), ("Placements", "placements"), ("Fallback destinations", "fallbackDestinations")):
        lines += [f"## {label}", "", "| Category | Entries |", "| --- | ---: |"]
        lines += [f"| {key} | {count:,} |" for key, count in report[field].items()]
        lines.append("")
    lines += ["## Class → Resource Type → Subject counts", "", "| Class or level | Resource type | Subject | Entries |", "| --- | --- | --- | ---: |"]
    lines += [f"| {row['classOrLevel']} | {row['resourceType']} | {row['subject']} | {row['count']:,} |" for row in report["hierarchyCounts"]]
    lines.append("")
    lines += ["## Integration limits", ""] + [f"- {note}" for note in report["integrationNotes"]]
    return "\n".join(lines) + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--catalog", type=Path, default=ROOT / "src/data/new-documents")
    parser.add_argument("--audit", type=Path)
    parser.add_argument("--expected-total", type=int)
    parser.add_argument("--dry-run", action="store_true", help="All runs are read-only; accepted for clarity")
    parser.add_argument("--output", type=Path, help="Write JSON report and sibling Markdown summary outside the catalog")
    args = parser.parse_args()
    if args.output and (args.output.resolve() == args.catalog.resolve() or args.catalog.resolve() in args.output.resolve().parents):
        parser.error("Report output must be outside the source catalog")
    try:
        report = build_report(args.catalog, args.audit, args.expected_total)
    except (ValueError, OSError, KeyError) as error:
        parser.exit(1, f"Classification failed: {error}\n")
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
        args.output.with_suffix(".md").write_text(markdown_summary(report))
    print(json.dumps({key: value for key, value in report.items() if key != "documents"}, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()