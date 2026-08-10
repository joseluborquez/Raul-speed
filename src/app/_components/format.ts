export function fmt(n: number): string {
  return new Intl.NumberFormat("es-CL").format(n);
}
