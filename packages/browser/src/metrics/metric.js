const getId = key => `xaiku-${key}-${Date.now()}`

const initialState = {
  name: '',
  id: null,
  value: null,
  rating: null,
  entries: [],
  reported: false,
  pathname: null,
  session: {},
  browser: {},
  type: null,
}

export default (sdk, name) => {
  const broadcast = action => {
    sdk.trigger(`metric:${metric.name}:${action}`, metric)
  }

  let metric = {
    init: (values = {}) => {
      metric.mutate({ ...initialState, name, id: getId(name), reported: false, ...values })
      broadcast('init')
    },
    setAttributes: values => {
      metric.mutate(values)
      broadcast('update')
    },
    setAttribute: (key, value) => {
      metric[key] = typeof value === 'function' ? value(metric[key]) : value
      broadcast('update')
    },
    mutate: (values = {}) => {
      Object.keys(values).forEach(key => metric.setAttribute(key, values[key]))
    },
    report: ({ force = false } = {}) => {
      if (metric.value === null) return
      if (!force) return

      metric.rating = 'unknown'
      metric.reported = true
      sdk.trigger(name, metric)
      broadcast('report')
    },
  }

  return metric
}
