import { archiveExtensions, documentExtension } from '@/lib/document-formats';
import { googleDocument } from './google-documents';
import googleDrive from '@/assets/google-drive.webp.asset.json';
const pdf = { url: 'https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/11eb2ccd-ce19-45ab-931d-d27af960745f/e3f2c139-pdf.webp' };
const word = { url: 'https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/136d6e85-1f2a-4995-951f-f9970611b415/cd164d7b-word.webp' };
const excel = { url: 'https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/5183c0c3-a382-49eb-9f5a-75986bf98c1a/76c3c917-excel.webp' };
const powerpoint = { url: 'https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/11f173da-75d3-4e17-a8d4-c1afe4d9f7f1/995dbb07-powerpoint.webp' };
const archive = { url: 'https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/47f45d45-61bf-47bb-b0b6-ca07871b4ffe/e3e38388-archive.webp' };
const rtf = { url: 'https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/982c96f2-a256-4388-8f46-c276bb88fc96/03dc7ab4-rtf.png' };
const txt = { url: 'https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/e150948b-7b65-4d87-a814-24d3cb51a692/cd7794b8-txt.webp' };

const placeholders = { pdf, word, excel, powerpoint, archive, rtf, txt };

export function documentPlaceholder(url: string) {
  if (googleDocument(url)) return googleDrive;
  const extension = documentExtension(url);
  if (extension === 'pdf') return placeholders.pdf;
  if (['doc', 'docx'].includes(extension)) return placeholders.word;
  if (['xls', 'xlsx'].includes(extension)) return placeholders.excel;
  if (['ppt', 'pptx', 'pps', 'ppsx'].includes(extension)) return placeholders.powerpoint;
  if (extension === 'rtf') return placeholders.rtf;
  if (extension === 'txt') return placeholders.txt;
  if (archiveExtensions.includes(extension)) return placeholders.archive;
  return null;
}
