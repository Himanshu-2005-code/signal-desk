interface Props {
  values: number[];
  width?: number;
  height?: number;
  up: boolean;
}

/** A tiny inline trend line. Scales to its own min/max; no axes, just the shape of the move. */
export function Sparkline({ values, width = 96, height = 28, up }: Props) {
  if (values.length < 2) {
    return <svg width={width} height={height} aria-hidden="true" />;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const step = width / (values.length - 1);
  const points = values
    .map((value, index) => {
      const px = index * step;
      const py = height - ((value - min) / span) * (height - 4) - 2;
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(" ");
  const stroke = up ? "var(--ok)" : "var(--danger)";

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      role="img"
    >
      <polyline
        points={points}
        fill="none"
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
