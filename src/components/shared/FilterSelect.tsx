import { ChevronDown } from 'lucide-react';

export function FilterSelect({ label, allLabel, options, value, onPick }: { label: string; allLabel: string; options: readonly string[]; value: string; onPick: (value: string) => void }) {
  return (
    <label className="filter-select">
      <span className="filter-select-label">{label}</span>
      <span className="filter-select-control">
        <select aria-label={label} value={value} onChange={event => onPick(event.target.value)}>
          <option value="">{allLabel}</option>
          {options.map(option => <option key={option} value={option}>{option}</option>)}
        </select>
        <ChevronDown aria-hidden="true" />
      </span>
    </label>
  );
}
