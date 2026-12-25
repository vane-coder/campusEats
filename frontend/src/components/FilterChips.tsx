// FilterChips: category filter (All, Rice, Snacks, Drinks).

interface Props {
  options: string[];
  selected: string;
  onSelect: (value: string) => void;
}

export default function FilterChips({ options, selected, onSelect }: Props) {
  return (
    <div style={{ display: "flex", gap: "var(--space-1)", flexWrap: "wrap" }}>
      {options.map((opt) => (
        <button
          key={opt}
          className="chip"
          aria-pressed={selected === opt}
          onClick={() => onSelect(opt)}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}
