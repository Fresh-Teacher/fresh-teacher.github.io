import { ChevronDown } from 'lucide-react';

export function FilterSelect({ label, allLabel, options, value, onPick, optionLabel, pinned = [] }: { label: string; allLabel: string; options: readonly string[]; value: string; onPick: (value: string) => void; optionLabel?: (option: string) => string; pinned?: readonly string[] }) {
  // Pinned choices sit at the top so the list opens near the top even when one is selected.
  const top = pinned.filter(option => options.includes(option));
  return (
    <label className="filter-select">
      <span className="filter-select-label">{label}</span>
      <span className="filter-select-control">
        <select aria-label={label} value={value} onChange={event => onPick(event.target.value)}>
          <option value="">{allLabel}</option>
          {top.length ? <>
            <optgroup label="Popular">{top.map(option => <option key={`top-${option}`} value={option}>{optionLabel ? optionLabel(option) : option}</option>)}</optgroup>
            <optgroup label={`All ${label.toLowerCase()} options`}>{options.filter(option => !top.includes(option)).map(option => <option key={option} value={option}>{optionLabel ? optionLabel(option) : option}</option>)}</optgroup>
          </> : options.map(option => <option key={option} value={option}>{optionLabel ? optionLabel(option) : option}</option>)}
        </select>
        <ChevronDown aria-hidden="true" />
      </span>
    </label>
  );
}
