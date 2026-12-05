/**
 * Joins an optional base class name with conditional class names, each paired with its condition.
 *
 * @example
 * cx("fpm-card", ["fpm-card--stable", isStable])
 */
export function cx(
  base: string | undefined,
  ...conditions: Array<[className: string, condition: boolean]>
): string {
  const classes = base ? [base] : [];

  for (const [className, condition] of conditions) {
    if (condition) classes.push(className);
  }

  return classes.join(" ");
}
