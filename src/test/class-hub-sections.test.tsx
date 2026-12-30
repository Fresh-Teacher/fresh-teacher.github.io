import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ClassHubSections, classSectionKey, subjectName } from '@/components/class-hub-sections';
import type { ClassHubData } from '@/lib/class-hubs';
import p6 from '@/data/class-hubs/p6.html.json';
import resourceCounts from '@/data/class-resource-counts.json';

const hub = p6 as ClassHubData;
const classHubs = import.meta.glob<{ default: ClassHubData }>('../data/class-hubs/*.json', { eager: true });
afterEach(cleanup);

describe('Stacked-sections class page', () => {
  it.each(Object.entries(classHubs))('keeps every class destination in %s', (_path, module) => {
    const data = module.default;
    const { container } = render(<ClassHubSections data={data} />);
    const expected = data.menus.flatMap(menu => menu.href ? [menu.href] : menu.items.flatMap(item => 'href' in item ? [item.href] : []));
    const shown = Array.from(container.querySelectorAll('a[href]'), link => link.getAttribute('href'));
    expect(shown).toEqual(expect.arrayContaining(expected));
    const order = ['LESSON NOTES', 'SCHEMES OF WORK', 'PAST PAPERS', 'EXAMINATIONS', 'HOLIDAY PACKAGES', 'MORE ITEMS'];
    const keys = order.filter(label => data.menus.some(menu => menu.label === label)).map(classSectionKey);
    const jumps = within(screen.getByRole('navigation', { name: 'Jump to a section' })).getAllByRole('link');
    expect(jumps.map(link => link.getAttribute('href'))).toEqual(keys.map(key => `#${key}`));
    expect(Array.from(container.querySelectorAll('section'), section => section.id)).toEqual(keys);
    for (const menu of data.menus.filter(menu => menu.href)) {
      const section = container.querySelector(`#${classSectionKey(menu.label)}`);
      expect(section?.querySelector('a')?.getAttribute('href')).toBe(menu.href);
    }
    const counts: Record<string, number> = resourceCounts.counts;
    for (const href of expected) {
      const count = counts[href.slice(1)];
      expect(count, `Missing count for ${href}`).toBeDefined();
      const link = Array.from(container.querySelectorAll('a')).find(link => link.getAttribute('href') === href);
      expect(link).toHaveTextContent(`${count?.toLocaleString('en-US')} ${count === 1 ? 'resource' : 'resources'}`);
    }
  });

  it('shows every section at once, with nothing to switch between', () => {
    render(<ClassHubSections data={hub} />);
    expect(screen.queryByRole('tab')).toBeNull();
    const sizes = { 'Lesson Notes': 6, 'Past Papers': 8, 'Schemes of Work': 6, Examinations: 1, 'Holiday Packages': 1, More: 3 };
    for (const [name, count] of Object.entries(sizes)) {
      const section = screen.getByRole('region', { name });
      expect(section).toBeVisible();
      expect(within(section).getAllByRole('link')).toHaveLength(count);
    }
    expect(within(screen.getByRole('region', { name: 'Past Papers' })).getByRole('link', { name: 'Kiswahili Past Papers' })).toHaveTextContent('Kiswahili Past Papers');
  });

  it('names a subject by trimming the resource type', () => {
    expect(subjectName('ICT Lesson Notes', 'LESSON NOTES')).toBe('ICT');
    expect(subjectName('Science Schemes of Work', 'SCHEMES OF WORK')).toBe('Science');
    expect(subjectName('Mixed P6 Documents', 'MORE ITEMS')).toBe('Mixed P6 Documents');
  });
});
