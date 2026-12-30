// A variant without parts is the text itself
export default (variant, partId) => {
  if (!variant?.parts || typeof variant.parts !== 'object') return variant || null

  return variant.parts[partId] || null
}
