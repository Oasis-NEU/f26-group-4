// The list with `value` added if it was missing, or taken out if it was
// there. For pills that pick several things, like place types.
export function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}
