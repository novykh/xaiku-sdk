const maxWaiting = 50
const retryInterval = 1_000

const eventNames = { impression: 'xaiku_variant_shown', conversion: 'xaiku_conversion' }

// Archiving a variant renumbers the others, so the label alone could name two texts over time
const nameVariant = (sdk, experimentId, variantId) => {
  const { selected, control } = sdk.getVariants()?.[experimentId] ?? {}
  const known = [selected, control, sdk.getSeenVariant(experimentId)]
  const label = known.find(variant => variant?.id === variantId)?.label
  return label ? `${label} (${variantId.slice(-6)})` : variantId
}

const plainNumber = /^\s*-?\d+(\.\d+)?\s*$/

// '49,99' can be 49.99 or 4999, so only a plain number is read from text
const readAmount = value => {
  if (value === undefined || value === null) return null
  const amount = typeof value === 'string' && plainNumber.test(value) ? Number(value) : value
  if (Number.isFinite(amount)) return amount

  console.warn(
    'xaiku: conversion sent without its value, which must be a number like 49.99:',
    value
  )
  return null
}

const toEvent = (sdk, eventName, { experimentId, variantId, partId, value }) => {
  const name = eventNames[eventName]
  if (!name || !experimentId || !variantId || (eventName === 'impression' && partId)) return null
  const amount = eventName === 'conversion' ? readAmount(value) : null

  return {
    name,
    properties: {
      experiment_id: experimentId,
      variant_id: variantId,
      variant: nameVariant(sdk, experimentId, variantId),
      ...(amount !== null && { value: amount }),
    },
  }
}

// Only the path: the address of a page left behind can carry personal data
const currentPage = () => ({
  url: `${window.location.origin}${window.location.pathname}`,
  path: window.location.pathname,
})

const findPostHog = setting => (setting === true ? window.posthog : setting)

const tools = {
  posthog: {
    title: 'PostHog',
    // PostHog drops what it is given before it has started, or while the visitor has not agreed
    makeGetClient: setting => () => {
      const client = findPostHog(setting)
      if (!client?.__loaded) return null
      // is_capturing came with posthog-js 1.260.0
      const capturing = client.is_capturing
        ? client.is_capturing()
        : !client.has_opted_out_capturing?.()
      return capturing ? client : null
    },
    // Unlike a visitor who has not answered yet, one who declined agrees only to what comes later
    // In cookieless mode PostHog keeps capturing after that, and so do we
    hasDeclined: setting => {
      const client = findPostHog(setting)
      return (
        !!client?.__loaded &&
        client.get_explicit_consent_status?.() === 'denied' &&
        !client.is_capturing()
      )
    },
    send: (posthog, { name, properties, late, leftPage }) => {
      // PostHog adds a registered property to every later event of this visitor
      posthog.register({ [`xaiku_${properties.experiment_id}`]: properties.variant })
      posthog.capture(
        name,
        {
          ...properties,
          ...(leftPage && { $current_url: leftPage.url, $pathname: leftPage.path }),
        },
        ...(late ? [{ timestamp: late }] : [])
      )
    },
  },
  ga4: {
    title: 'GA4',
    // A consent banner can define gtag, and Google Ads its own config, long before GA4 is set up
    makeGetClient: () => {
      let configured = false
      return () => {
        const { gtag, dataLayer } = window
        if (typeof gtag !== 'function') return null
        // Only the default data layer can be checked, and Google trims it on long visits
        configured ||=
          !dataLayer ||
          Array.from(dataLayer).some(
            command => command?.[0] === 'config' && /^GT?-/.test(command[1])
          )
        return configured ? gtag : null
      }
    },
    send: (gtag, { name, properties, leftPage }) =>
      gtag('event', name, { ...properties, ...(leftPage && { page_location: leftPage.url }) }),
  },
}

const makeQueue = (getClient, send, onWait) => {
  let waiting = []
  let timer = null

  const flush = () => {
    try {
      const client = getClient()
      if (!client) return

      const events = waiting
      const wasWaiting = !!timer
      waiting = []
      stop()
      const { url } = currentPage()
      events.forEach(({ at, page, ...event }) => {
        try {
          send(client, {
            ...event,
            ...(wasWaiting && { late: at }),
            ...(page.url !== url && { leftPage: page }),
          })
        } catch (error) {
          console.error(error)
        }
      })
    } catch (error) {
      console.error(error)
    }
  }

  const stop = () => {
    clearInterval(timer)
    timer = null
    window.removeEventListener('pagehide', flush)
  }

  // It keeps waiting after the SDK is shut down: a view is tracked once per page load, so a provider
  // that mounts again would not send it a second time
  return event => {
    if (waiting.length < maxWaiting) waiting.push({ ...event, at: new Date(), page: currentPage() })
    flush()
    if (!waiting.length || timer) return

    timer = setInterval(flush, retryInterval)
    window.addEventListener('pagehide', flush)
    onWait?.()
  }
}

const makeTool = (sdk, { title, makeGetClient, send }, setting) => {
  const getClient = makeGetClient(setting)
  if (!sdk.options.testMode) return makeQueue(getClient, send)

  return makeQueue(
    getClient,
    (_client, { name, properties }) =>
      console.info(`xaiku test mode, not sent to ${title}:`, name, properties),
    () =>
      console.info(
        `xaiku test mode: waiting for ${title}. It is not set up on this page yet, or the visitor has not agreed.`
      )
  )
}

export default sdk => {
  const settings = sdk.options.integrations ?? {}
  const queues = Object.keys(tools)
    .filter(key => settings[key])
    .map(key => {
      const add = makeTool(sdk, tools[key], settings[key])
      return event => !tools[key].hasDeclined?.(settings[key]) && add(event)
    })

  return (eventName, metric = {}) => {
    if (!queues.length) return
    const event = toEvent(sdk, eventName, metric)
    if (event) queues.forEach(add => add(event))
  }
}
