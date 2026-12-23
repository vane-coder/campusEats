// SearchBar: search by food or vendor name (from the design doc).

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export default function SearchBar({ value, onChange }: Props) {
  return (
    <label style={{ display: "block" }}>
      <span className="skip-link">Search food or vendor</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search food, vendor..."
        style={{
          width: "100%",
          minHeight: "var(--tap)",
          padding: "0 var(--space-2)",
          fontSize: "var(--fs-body)",
          borderRadius: "var(--radius-btn)",
          border: "1px solid #e5e7eb",
        }}
      />
    </label>
  );
}
