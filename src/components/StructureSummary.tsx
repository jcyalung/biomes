import type { StructureSummary as Summary } from "@/lib/structures";

interface Row {
  label: string;
  finished: number;
  unfinished?: number;
  detail?: string;
}

export default function StructureSummary({ summary }: { summary: Summary }) {
  const rows: Row[] = [
    {
      label: "Trees",
      finished: summary.trees.length,
      unfinished: summary.unfinishedTrees.length,
      detail: summary.trees.length
        ? `Heights: ${summary.trees.map((t) => t.height).join(", ")}`
        : undefined,
    },
    {
      label: "Buildings",
      finished: summary.buildings.length,
      unfinished: summary.unfinishedBuildings.length,
    },
    {
      label: "Mountains",
      finished: summary.mountains.length,
      detail: summary.mountains.length
        ? `Heights: ${summary.mountains.map((m) => m.height).join(", ")}`
        : undefined,
    },
    {
      label: "Mountain ranges",
      finished: summary.mountainRanges.length,
      unfinished: summary.unfinishedMountainRanges.length,
      detail: summary.mountainRanges.length
        ? `Sizes: ${summary.mountainRanges.map((r) => r.hexes.length).join(", ")}`
        : undefined,
    },
    {
      label: "Rivers",
      finished: summary.rivers.length,
      detail: summary.rivers.length
        ? `Lengths: ${summary.rivers.map((r) => r.length).join(", ")}`
        : undefined,
    },
    {
      label: "Fields",
      finished: summary.fields.length,
      unfinished: summary.unfinishedFields.length,
      detail: summary.fields.length
        ? `Sizes: ${summary.fields.map((f) => f.length).join(", ")}`
        : undefined,
    },
  ];

  return (
    <div className="card">
      <div className="card-header fw-semibold">Structures</div>
      <ul className="list-group list-group-flush">
        {rows.map((row) => (
          <li key={row.label} className="list-group-item">
            <div className="d-flex justify-content-between align-items-center">
              <span>{row.label}</span>
              <span>
                <span className="badge bg-success me-1">{row.finished}</span>
                {row.unfinished !== undefined && (
                  <span className="badge bg-secondary" title="Unfinished">
                    {row.unfinished} unfinished
                  </span>
                )}
              </span>
            </div>
            {row.detail && <div className="small text-muted">{row.detail}</div>}
          </li>
        ))}
      </ul>
    </div>
  );
}
