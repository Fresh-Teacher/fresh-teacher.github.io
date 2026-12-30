import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { classLabel, educationFilterOptions, type EducationFilters as Filters, type EducationVideo } from '@/lib/freshflix/educational-videos';

export function EducationFilters({ videos, filters, onChange }: { videos: EducationVideo[]; filters: Filters; onChange: (next: Filters) => void }) {
  const options = educationFilterOptions(videos, filters);
  const fields = ['level', 'classKey', 'subject', 'topic'] as const;
  const labels = { level: 'Level', classKey: 'Class', subject: 'Subject', topic: 'Topic' };
  const display = (key: typeof fields[number], value: string) => key === 'classKey' ? classLabel(value) : key === 'level' ? `${value[0]?.toUpperCase()}${value.slice(1)}` : value;
  return <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
    {fields.map((key, index) => <div key={key} className="min-w-0">
      <label className="mb-2 block text-xs font-semibold text-muted-foreground" id={`education-${key}-label`}>{labels[key]}</label>
      <Select value={filters[key] || '__all'} onValueChange={value => {
        const next = { ...filters, [key]: value === '__all' ? '' : value };
        for (const downstream of fields.slice(index + 1)) next[downstream] = '';
        onChange(next);
      }}>
        <SelectTrigger aria-labelledby={`education-${key}-label`} className="w-full min-w-0"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="__all">All {labels[key].toLowerCase() === 'class' ? 'classes' : `${labels[key].toLowerCase()}s`}</SelectItem>
          {options[key].map(value => <SelectItem key={value} value={value}>{display(key, value)}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>)}
  </div>;
}