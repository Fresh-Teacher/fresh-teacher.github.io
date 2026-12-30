import { expect, it } from 'vitest';
import { cloudflarePdfThumbnailUrl } from '@/lib/document-covers';
import { isStoredDocumentUrl } from '@/lib/cloudflare-documents';
import { testDocumentDownloadUrl, testDocumentPreviewUrl } from '@/lib/test-document-proxy';

it('uses the original source hash for a prebaked Google-file cover', () => {
  expect(cloudflarePdfThumbnailUrl('https://drive.google.com/file/d/1-zTwSDDxY1Nl2rxBkdIK5U22PADv9iJg/view?usp=sharing'))
    .toBe('https://pub-7b75faf17883423fb426cb533f205a42.r2.dev/thumbs/b672cbc81de741194337.webp');
  expect(cloudflarePdfThumbnailUrl('https://private.example/file.pdf')).toBeNull();
});
it('names stored extensionless files for Android without changing browser preview addresses', () => {
  const stored = 'https://pub-4ab2914c29a241a28534647438d7d180.r2.dev/docs/b672cbc81de741194337';
  expect(testDocumentDownloadUrl(stored, 'Handwriting.pdf')).toBe(`/api/public/test-document/Handwriting.pdf?url=${encodeURIComponent(stored)}`);
  expect(testDocumentPreviewUrl(stored)).toBe(stored);
  expect(isStoredDocumentUrl(stored)).toBe(true);
  for (const url of [stored + '?redirect=x', stored + '#x', stored.replace('/docs/', '/private/'), stored.replace('pub-4ab2914c29a241a28534647438d7d180', 'another-bucket')]) expect(isStoredDocumentUrl(url)).toBe(false);
});
