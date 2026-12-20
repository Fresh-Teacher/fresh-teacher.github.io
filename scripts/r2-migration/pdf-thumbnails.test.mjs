import assert from "node:assert/strict";
import test from "node:test";

import {
  buildPdfThumbnailManifest,
  classSlug,
  pdfThumbnailItem,
} from "./build-pdf-thumbnail-manifest.mjs";
import { filterByClass, renderPdfThumbnail, shardItems } from "./generate-pdf-thumbnails.mjs";

const asbat =
  "https://www.asbatdigitallibrary.org/api/cloudflare/view?key=43ff3711-4b24-4380-a735-008d3d6bee5f-UCE-MATH-WAKISSHA-MOCK-2026.pdf";
const github =
  "https://raw.githubusercontent.com/Fresh-Teacher/p7-science-past-papers/HEAD/BUKOMANSIMBI%20MOCK%20SCI.pdf";
const entry = (pdfUrl, className = "P7", thumbUrl) => ({
  item: { title: "Example", description: className, price: "", pdfUrl, ...(thumbUrl ? { thumbUrl } : {}) },
  class: className,
});

test("cover keys and stored PDF addresses match the document migration exactly", () => {
  assert.deepEqual(pdfThumbnailItem(entry(asbat, "S4")), {
    key: "thumbs/00000f6b852248c19d29.webp",
    source:
      "https://pub-4ab2914c29a241a28534647438d7d180.r2.dev/docs/00000f6b852248c19d29.pdf",
    class: "s4",
  });
  assert.equal(
    pdfThumbnailItem(entry(github))?.key,
    "thumbs/00006a9c480bbb306a77.webp",
  );
});

test("non-PDFs, Google viewer links and existing covers keep their current treatment", () => {
  assert.equal(pdfThumbnailItem(entry("https://example.org/notes.docx")), null);
  assert.equal(pdfThumbnailItem(entry("https://drive.google.com/file/d/1ABC/view?usp=sharing")), null);
  assert.equal(pdfThumbnailItem(entry(github, "P7", "/thumbs/existing.webp")), null);
  assert.equal(classSlug("General Resources"), "general");
  assert.equal(classSlug("O-Level"), "olevel-general");
  assert.throws(() => classSlug("Unknown"), /Unknown integrated catalogue class/);
});

test("the manifest deduplicates keys and reports actual class counts", () => {
  const manifest = buildPdfThumbnailManifest(
    [entry(github), entry(github), entry(asbat, "S4"), entry("https://example.org/a.docx", "P7")],
    "8ab1b44",
  );
  assert.equal(manifest.total, 2);
  assert.deepEqual(manifest.classCounts, { p7: 1, s4: 1 });
  assert.equal(manifest.catalogue.commit, "8ab1b44");
  assert.equal(new Set(manifest.items.map((item) => item.key)).size, 2);
});

test("class groups select the intended classes and shards cover every item once", () => {
  const items = ["p1", "p7", "s4", "s6", "general", "baby"].map((className, index) => ({
    key: `thumbs/${index}.webp`,
    source: `https://example.org/${index}.pdf`,
    class: className,
  }));
  assert.deepEqual(filterByClass(items, "all-primary").map((item) => item.class), ["p1", "p7"]);
  assert.deepEqual(filterByClass(items, "all-alevel").map((item) => item.class), ["s6"]);
  assert.deepEqual(filterByClass(items, "all-general").map((item) => item.class), ["general"]);
  assert.equal(filterByClass(items, "p7").length, 1);
  assert.throws(() => filterByClass(items, "general"), /Unknown CLASS_FILTER/);
  const shards = [1, 2, 3].flatMap((shard) => shardItems(items, `${shard}/3`));
  assert.deepEqual(shards.map((item) => item.key).sort(), items.map((item) => item.key).sort());
});

// A one-page report generated with ReportLab: title, subject and examination heading.
const PDF_FIXTURE = Buffer.from(
  "JVBERi0xLjMKJZOMi54gUmVwb3J0TGFiIEdlbmVyYXRlZCBQREYgZG9jdW1lbnQgKG9wZW5zb3VyY2UpCjEgMCBvYmoKPDwKL0YxIDIgMCBSIC9GMiAzIDAgUgo+PgplbmRvYmoKMiAwIG9iago8PAovQmFzZUZvbnQgL0hlbHZldGljYSAvRW5jb2RpbmcgL1dpbkFuc2lFbmNvZGluZyAvTmFtZSAvRjEgL1N1YnR5cGUgL1R5cGUxIC9UeXBlIC9Gb250Cj4+CmVuZG9iagozIDAgb2JqCjw8Ci9CYXNlRm9udCAvSGVsdmV0aWNhLUJvbGQgL0VuY29kaW5nIC9XaW5BbnNpRW5jb2RpbmcgL05hbWUgL0YyIC9TdWJ0eXBlIC9UeXBlMSAvVHlwZSAvRm9udAo+PgplbmRvYmoKNCAwIG9iago8PAovQ29udGVudHMgOCAwIFIgL01lZGlhQm94IFsgMCAwIDU5NS4yNzU2IDg0MS44ODk4IF0gL1BhcmVudCA3IDAgUiAvUmVzb3VyY2VzIDw8Ci9Gb250IDEgMCBSIC9Qcm9jU2V0IFsgL1BERiAvVGV4dCAvSW1hZ2VCIC9JbWFnZUMgL0ltYWdlSSBdCj4+IC9Sb3RhdGUgMCAvVHJhbnMgPDwKCj4+IAogIC9UeXBlIC9QYWdlCj4+CmVuZG9iago1IDAgb2JqCjw8Ci9QYWdlTW9kZSAvVXNlTm9uZSAvUGFnZXMgNyAwIFIgL1R5cGUgL0NhdGFsb2cKPj4KZW5kb2JqCjYgMCBvYmoKPDwKL0F1dGhvciAoYW5vbnltb3VzKSAvQ3JlYXRpb25EYXRlIChEOjIwMjYxMjE3MTAxNTQwKzAwJzAwJykgL0NyZWF0b3IgKGFub255bW91cykgL0tleXdvcmRzICgpIC9Nb2REYXRlIChEOjIwMjYxMjE3MTAxNTQwKzAwJzAwJykgL1Byb2R1Y2VyIChSZXBvcnRMYWIgUERGIExpYnJhcnkgLSBcKG9wZW5zb3VyY2VcKSkgCiAgL1N1YmplY3QgKHVuc3BlY2lmaWVkKSAvVGl0bGUgKEZyZXNoIFRlYWNoZXIgY292ZXIgZml4dHVyZSkgL1RyYXBwZWQgL0ZhbHNlCj4+CmVuZG9iago3IDAgb2JqCjw8Ci9Db3VudCAxIC9LaWRzIFsgNCAwIFIgXSAvVHlwZSAvUGFnZXMKPj4KZW5kb2JqCjggMCBvYmoKPDwKL0ZpbHRlciBbIC9BU0NJSTg1RGVjb2RlIC9GbGF0ZURlY29kZSBdIC9MZW5ndGggMTk1Cj4+CnN0cmVhbQpHYXJXcFltUz8lJ1NZTVo6TjhqSFcoQDgzKj5LYjQ8MkAyNU5aaCtDNjtmM1BJIWZdWj4hWGRyaVA+SjVZamx1OWBXSjw+SEknRDJXIS9OZSI8Ri1gTTdcOyJZP19pVm5fTyMxYTk/Vis1VFlpKTw/QVgiJ3QoV09kaDZhLVhaam4rQjJSUV5pa04+V1YkciFpb20zaE9DPycrYXA2VjNvPVouUVUyIUEsKW02L3JkSFBjPjRcaE5IMzQ5O3UtM01jfj5lbmRzdHJlYW0KZW5kb2JqCnhyZWYKMCA5CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDA2MSAwMDAwMCBuIAowMDAwMDAwMTAyIDAwMDAwIG4gCjAwMDAwMDAyMDkgMDAwMDAgbiAKMDAwMDAwMDMyMSAwMDAwMCBuIAowMDAwMDAwNTI0IDAwMDAwIG4gCjAwMDAwMDA1OTIgMDAwMDAgbiAKMDAwMDAwMDg3MiAwMDAwMCBuIAowMDAwMDAwOTMxIDAwMDAwIG4gCnRyYWlsZXIKPDwKL0lEIApbPDM4OTEzMGZkMGI1MjMzY2ExN2EzODcxODIyNzYyMGJkPjwzODkxMzBmZDBiNTIzM2NhMTdhMzg3MTgyMjc2MjBiZD5dCiUgUmVwb3J0TGFiIGdlbmVyYXRlZCBQREYgZG9jdW1lbnQgLS0gZGlnZXN0IChvcGVuc291cmNlKQoKL0luZm8gNiAwIFIKL1Jvb3QgNSAwIFIKL1NpemUgOQo+PgpzdGFydHhyZWYKMTIxNgolJUVPRgo=",
  "base64",
);

test("Poppler and cwebp render a real first-page WebP", async () => {
  const image = await renderPdfThumbnail(PDF_FIXTURE, { width: 400, quality: 80 });
  assert.equal(image.subarray(0, 4).toString("latin1"), "RIFF");
  assert.equal(image.subarray(8, 12).toString("latin1"), "WEBP");
  assert.ok(image.length > 500);
  assert.ok(image.length < 100_000);
});

test("HTML and empty responses are never rendered as document covers", async () => {
  await assert.rejects(renderPdfThumbnail(Buffer.from("<html>challenge</html>")), /not a PDF/);
  await assert.rejects(renderPdfThumbnail(Buffer.alloc(0)), /empty/);
});
