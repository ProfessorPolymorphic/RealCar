export const el = (id: string) => document.getElementById(id)!
export const show = (id: string, value: string | number) => {
  const node = el(id)
  if (node.textContent !== String(value)) node.textContent = String(value)
}
