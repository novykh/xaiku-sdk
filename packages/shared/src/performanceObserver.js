// Supported Entry Types
// ===========
// element
// event
// first-input
// largest-contentful-paint
// layout-shift
// longtask
// mark
// measure
// navigation
// paint
// resource

const attrByType = {
  paint: 'name',
}

const bufferedByType = {
  navigation: false,
}

const typeByEntryName = {
  'first-paint': 'paint',
  'first-contentful-paint': 'paint',
}

const makePerformanceObserver = (entryType, trigger, options = {}) => {
  try {
    const po = new PerformanceObserver(list => {
      Promise.resolve().then(() => {
        trigger(`${entryType}:list`, list.getEntries())

        list.getEntries().forEach(entry => {
          trigger(entry.entryType, entry, po)

          const attrToReport = attrByType[entry.entryType]
          if (entry[attrToReport]) trigger(entry[attrToReport], entry, po)
        })
      })
    })

    po.observe({
      type: entryType,
      buffered: typeof bufferedByType[entryType] === 'undefined' ? true : bufferedByType[entryType],
      ...(options[entryType] || {}),
    })

    return po
    // eslint-disable-next-line no-unused-vars
  } catch (e) {
    // Do nothing.
  }
}

export default (trigger, options) => {
  let all = {}
  let stopped = false

  const connect = key => {
    if (key) {
      all[key] = makePerformanceObserver(key, trigger, options)
      return
    }

    stopped = false
    if (typeof PerformanceObserver === 'undefined') return

    PerformanceObserver.supportedEntryTypes?.forEach(
      entryType => (all[entryType] = makePerformanceObserver(entryType, trigger, options))
    )
  }

  // Starts the observer behind an event. It then stays on without listeners: starting it again
  // would deliver the earlier entries twice.
  const connectForEvent = eventName => {
    const name = String(eventName)
    const entryType = typeByEntryName[name] ?? name.replace(/:list$/, '')
    if (stopped || entryType in all) return
    if (typeof PerformanceObserver === 'undefined') return
    if (PerformanceObserver.supportedEntryTypes?.includes(entryType)) connect(entryType)
  }

  const disconnect = key => {
    if (typeof key === 'string') {
      all[key]?.disconnect()
      all[key] = all[key] ?? null
      return
    }

    stopped = true
    Object.keys(all).forEach(key => all[key]?.disconnect())
  }

  const get = key => all[key]

  return { all, get, connect, connectForEvent, disconnect }
}
