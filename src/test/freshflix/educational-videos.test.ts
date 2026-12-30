import { describe, it, expect } from 'vitest';
import { educationalVideos, educationGroups, findEducationGroup, educationCard, interleaveEducation, filterEducationVideos, educationFilterOptions } from '@/lib/freshflix/educational-videos';
import glorious from '@/data/freshflix/glorious-videos.json';
import excludedIds from '@/data/freshflix/youtube-exclusions.json';
import { youtubeLesson } from '@/lib/youtube-links';
import { githubPagesPaths } from '../../../scripts/github-pages-config';

describe('Fresh TV educational catalog', () => {
  it('imports only valid individual YouTube videos, once per ID', () => {
    expect(educationalVideos.length).toBe(2444);
    expect(new Set(educationalVideos.map(v => v.id)).size).toBe(2444);
    expect(educationalVideos.every(v => youtubeLesson(`https://youtu.be/${v.id}`))).toBe(true);
  });
  it('never reintroduces explicitly excluded YouTube IDs into Fresh TV', () => {
    expect(excludedIds).toHaveLength(47);
    const ids = new Set(educationalVideos.map(v => v.id));
    for (const id of excludedIds) expect(ids.has(id)).toBe(false);
  });
  it.each([['nursery', 'baby'], ['primary', 'p6'], ['secondary', 's2']])('includes %s videos from %s', (level, category) => {
    const expected = educationalVideos.filter(v => v.categories.includes(category)).map(v => v.id);
    expect(expected.length).toBeGreaterThan(0);
    expect(findEducationGroup(level)?.videos.map(v => v.id)).toEqual(expect.arrayContaining(expected));
  });
  it.each(['p6', 's2', 'top'])('preserves the %s class assignment', key => {
    const group = findEducationGroup(key);
    expect(group?.videos.length).toBeGreaterThan(0);
    expect(group?.videos.every(v => v.categories.some(c => c === key || c.startsWith(`${key}-`)))).toBe(true);
  });
  it.each(['biology', 'science'])('provides %s subject videos without unrelated lessons', subject => {
    const group = findEducationGroup(subject);
    expect(group?.videos.length).toBeGreaterThan(0);
    expect(group?.videos.every(v => v.curriculum.some(t => t.subject.toLowerCase() === subject))).toBe(true);
  });
  it('preserves all valid historical videos and their explicit class/subject/topic assignments', () => {
    expect(glorious).toHaveLength(2105);
    const byId = new Map(educationalVideos.map(v => [v.id, v]));
    for (const entry of glorious) {
      const subject = entry.category === 'Maths' ? 'Mathematics' : entry.category === 'ICT' ? 'Computer Studies' : entry.category;
      expect(byId.get(entry.src)?.curriculum).toEqual(expect.arrayContaining([expect.objectContaining({ level: 'primary', subject, topic: entry.topic.trim() })]));
    }
    expect(byId.get('SS6PwrpUNmQ')?.curriculum).toContainEqual({ level: 'primary', classKey: 'p7', subject: 'Mathematics', topic: 'Construction' });
  });
  it('filters lessons by all four tiers, including explicit subjects absent from titles', () => {
    const videos = filterEducationVideos(educationalVideos, { level: 'primary', classKey: 'p7', subject: 'Mathematics', topic: 'Construction' });
    expect(videos.map(v => v.id)).toContain('SS6PwrpUNmQ');
    expect(videos.every(v => v.curriculum.some(t => t.level === 'primary' && t.classKey === 'p7' && t.subject === 'Mathematics' && t.topic === 'Construction'))).toBe(true);
  });
  it('does not mix unrelated assignments on a duplicate video', () => {
    const sample = educationalVideos[0];
    if (!sample) throw new Error('Missing lesson');
    const videos = [{ ...sample, curriculum: [{ level: 'primary', classKey: 'p6', subject: 'Science', topic: 'Sound' }, { level: 'primary', classKey: 'p7', subject: 'English', topic: 'Letters' }] }];
    expect(filterEducationVideos(videos, { classKey: 'p6', subject: 'English' })).toEqual([]);
  });
  it('limits topic choices to the selected level, class and subject', () => {
    const options = educationFilterOptions(educationalVideos, { level: 'primary', classKey: 'p7', subject: 'Mathematics' });
    expect(options.topic).toContain('Construction');
    expect(options.topic).not.toContain('Letter Writing');
    expect(educationFilterOptions(educationalVideos, { level: 'nursery' }).classKey).not.toContain('p7');
  });
  it('keeps each YouTube ID on the shared card for lesson navigation', () => {
    const video = educationalVideos[0];
    if (!video) throw new Error('Missing imported lesson');
    expect(educationCard(video).lessonId).toBe(video.id);
  });
  it('alternates educational shelves with TV shelves and retains all remaining shelves', () => {
    expect(interleaveEducation(['tv1', 'tv2'], ['nursery', 'primary', 'secondary', 'p6', 's2', 'top', 'biology', 'science'])).toEqual(['nursery', 'tv1', 'primary', 'tv2', 'secondary', 'p6', 's2', 'top', 'biology', 'science']);
  });
  it('exports each educational collection and lesson for static hosting', () => {
    const paths = githubPagesPaths();
    for (const group of educationGroups) expect(paths).toContain(`/freshflix/education/${group.slug}`);
    for (const video of educationalVideos) expect(paths).toContain(`/freshflix/lesson/${video.id}`);
  });
});
