import snapshot from '../../data/freshflix/educational-videos.json';
import type { MediaCardData } from './movie-catalog';

export type EducationVideo = (typeof snapshot)[number];
export type Curriculum = EducationVideo['curriculum'][number];
export type EducationFilters = { level?: string; classKey?: string; subject?: string; topic?: string; q?: string };
export type EducationCard = MediaCardData & { lessonId?: string };
export type EducationGroup = { slug: string; title: string; videos: EducationVideo[] };
export const educationalVideos: EducationVideo[] = snapshot;
const classes = ['baby', 'middle', 'top', ...Array.from({ length: 7 }, (_, i) => `p${i + 1}`), ...Array.from({ length: 6 }, (_, i) => `s${i + 1}`)];
export const classLabel = (key: string) => key === 'baby' ? 'Baby Class' : key === 'middle' ? 'Middle Class' : key === 'top' ? 'Top Class' : `${key.toUpperCase()} Class`;
const subjects = ['Biology', 'Science', 'Mathematics', 'English', 'Social Studies', 'Physics', 'Chemistry', 'Geography', 'History', 'Economics', 'Computer Studies', 'Religious Education'];
export function matchesCurriculum(tag: Curriculum, filters: EducationFilters): boolean {
  return (!filters.level || tag.level === filters.level) && (!filters.classKey || tag.classKey === filters.classKey) && (!filters.subject || tag.subject === filters.subject) && (!filters.topic || tag.topic === filters.topic);
}
export function filterEducationVideos(videos: EducationVideo[], filters: EducationFilters): EducationVideo[] {
  const query = filters.q?.trim().toLowerCase() ?? '';
  return videos.filter(v => v.curriculum.some(tag => matchesCurriculum(tag, filters)) && `${v.title} ${v.description} ${v.curriculum.map(t => `${t.subject} ${t.topic}`).join(' ')}`.toLowerCase().includes(query));
}
export function educationFilterOptions(videos: EducationVideo[], filters: EducationFilters) {
  const tags = videos.flatMap(v => v.curriculum);
  const values = (key: keyof Curriculum, scope: EducationFilters) => [...new Set(tags.filter(t => matchesCurriculum(t, scope)).map(t => t[key]).filter(Boolean))];
  return {
    level: values('level', {}),
    classKey: values('classKey', { level: filters.level ?? '' }).sort((a, b) => classes.indexOf(a) - classes.indexOf(b)),
    subject: values('subject', { level: filters.level ?? '', classKey: filters.classKey ?? '' }).sort(),
    topic: values('topic', { level: filters.level ?? '', classKey: filters.classKey ?? '', subject: filters.subject ?? '' }).sort(),
  };
}
const group = (slug: string, title: string, predicate: (v: EducationVideo) => boolean): EducationGroup => ({ slug, title, videos: educationalVideos.filter(predicate) });
export const educationGroups: EducationGroup[] = [
  group('all', 'Educational Videos', () => true),
  ...['nursery', 'primary', 'secondary'].map(level => group(level, `${level[0]?.toUpperCase()}${level.slice(1)} Videos`, v => v.curriculum.some(t => t.level === level))),
  ...classes.map(key => group(key, `${classLabel(key)} Videos`, v => v.curriculum.some(t => t.classKey === key))),
  ...subjects.map(name => group(name.toLowerCase().replaceAll(' ', '-'), `${name} Videos`, v => v.curriculum.some(t => t.subject === name))),
].filter(g => g.videos.length > 0);
export const educationShelfGroups = educationGroups.slice(1);
export const findEducationGroup = (slug: string) => educationGroups.find(g => g.slug === slug);
export const findEducationVideo = (id: string) => educationalVideos.find(v => v.id === id);
export function educationCard(video: EducationVideo): EducationCard {
  const image = `https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`;
  return { id: educationalVideos.indexOf(video) + 1, lessonId: video.id, kind: 'movie', title: video.title, poster: image, backdrop: image, year: '', rating: 0, overview: video.description };
}
/** Mix levels/classes/subjects with live TV without changing the movie shelves. */
export function interleaveEducation<T>(tv: T[], education: T[]): T[] {
  const mixed: T[] = [];
  for (let i = 0; i < Math.max(tv.length, education.length); i++) {
    const lesson = education[i]; const channel = tv[i];
    if (lesson !== undefined) mixed.push(lesson);
    if (channel !== undefined) mixed.push(channel);
  }
  return mixed;
}
