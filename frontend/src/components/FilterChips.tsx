// FilterChips: category filter (All, Rice, Snacks, Drinks).

interface Props {
  options: string[];
  selected: string;
  onSelect: (value: string) => void;
}

export default function FilterChips({ options, selected, onSelect }: Props) {
  return (
    <div className="chips" role="group" aria-label="Categories">
      {options.map((opt) => (
        <button key={opt} className="chip" aria-pressed={selected === opt} onClick={() => onSelect(opt)}>
          {opt}
        </button>
      ))}
    </div>
  );
}
