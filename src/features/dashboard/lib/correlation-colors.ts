/**
 * Maps correlation magnitude to a neutral-to-strong color scale.
 */
export function getCorrelationCellColors(
  value: number | null,
): { backgroundColor: string; color: string; fontWeight: 'bold' } {
  if (value === null || !Number.isFinite(value)) {
    return {
      backgroundColor: 'var(--muted)',
      color: 'var(--muted-foreground)',
      fontWeight: 'bold',
    };
  }

  const strength = Math.min(1, Math.abs(value));
  if (value < -0.1) {
    const opacity = 0.12 + strength * 0.38;
    return {
      backgroundColor: `rgba(34, 211, 238, ${opacity})`,
      color: 'var(--foreground)',
      fontWeight: 'bold',
    };
  }
  if (value > 0.75) {
    const opacity = 0.16 + (strength - 0.75) * 1.2;
    return {
      backgroundColor: `rgba(245, 158, 11, ${Math.min(0.5, opacity)})`,
      color: 'var(--foreground)',
      fontWeight: 'bold',
    };
  }
  if (value > 0.1) {
    const opacity = 0.08 + strength * 0.18;
    return {
      backgroundColor: `rgba(99, 102, 241, ${opacity})`,
      color: 'var(--foreground)',
      fontWeight: 'bold',
    };
  }

  return {
    backgroundColor: 'var(--muted)',
    color: 'var(--foreground)',
    fontWeight: 'bold',
  };
}
