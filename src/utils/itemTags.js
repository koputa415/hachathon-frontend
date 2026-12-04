export function parseTags(value) {
  return [...new Set(value.split(/[,、\n]/).map(tag => tag.trim()).filter(Boolean))]
}
