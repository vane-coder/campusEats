import Icon from "./Icon";

// SearchBar: search by food or vendor name (from the design doc).

interface Props {
  value: string;
  onChange: (value: string) => void;
  /** Pressing Enter or the button: go to the results. */
  onSubmit?: () => void;
  autoFocus?: boolean;
}

export default function SearchBar({ value, onChange, onSubmit, autoFocus }: Props) {
  return (
    <form
      className="search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
    >
      <label>
        <Icon name="search" />
        <input
          type="search"
          value={value}
          autoFocus={autoFocus}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search jollof, waakye..."
          aria-label="Search food or vendor"
        />
      </label>
      {onSubmit && (
        <button className="btn-primary" type="submit">
          Find food
        </button>
      )}
    </form>
  );
}
