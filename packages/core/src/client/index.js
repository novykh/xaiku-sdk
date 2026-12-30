// xaiku accepts these only as text
const textKeys = ['userId', 'orgId']

const toAttribute = (key, value) => {
  if (!textKeys.includes(key)) return value
  return value || value === 0 ? String(value) : ''
}

export default sdk => {
  let attributes = {
    framework: sdk.options.framework,
    frameworkVersion: sdk.options.frameworkVersion,
    sessionId: sdk.guid || '',
    userId: toAttribute('userId', sdk.options.userId),
    orgId: toAttribute('orgId', sdk.options.orgId),
  }

  const getAttribute = key => attributes[key]

  const getAttributes = () => attributes

  const setAttribute = (key, value) =>
    (attributes[key] = toAttribute(
      key,
      typeof value === 'function' ? value(attributes[key]) : value
    ))

  const setAttributes = values => Object.keys(values).forEach(key => setAttribute(key, values[key]))

  const destroy = () => (attributes = null)

  return {
    getAttribute,
    getAttributes,
    setAttribute,
    setAttributes,
    destroy,
  }
}
