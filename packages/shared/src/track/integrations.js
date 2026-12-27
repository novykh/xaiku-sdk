const maxWaiting = 50
const retryInterval = 1_000

const eventNames = { impression: 'xaiku_variant_shown', conversion: 'xaiku_conversion' }

// Archiving a variant renumbers the others, so the label alone could name two texts over time
const nameVariant = (sdk, experimentId, variantId) => {
  const { selected, control } = sdk.getVariants()?.[experimentId] ?? {}
  const label = [selected, control].find(variant => variant?.id === variantId)?.label
  return label ? `${label} (${variantId.slice(-6)})` : variantId
}

const toEvent = (sdk, eventName, { experimentId, variantId, partId, value }) => {
  const name = eventNames[eventName]
  if (!name || !experimentId || !variantId || (eventName === 'impression' && partId)) return null

  return {
    name,
    properties: {
      experiment_id: experimentId,
      variant_id: variantId,
      variant: nameVariant(sdk, experimentId, variantId),
      ...(eventName === 'conversion' && typeof value === 'number' && { value }),
    },
  }
}

const tools = {
  posthog: {
    title: 'PostHog',
    // PostHog drops what it is given before it has started, or while the visitor has not agreed
    makeGetClient: setting => () => {
      const client = setting === true ? window.posthog : setting
      return client?.__loaded && client.is_capturing?.() !== false ? client : null
    },
    send: (posthog, { name, properties }) => {
      // PostHog adds a registered property to every later event of this visitor
      if (name === eventNames.impression)
        posthog.register({ [`xaiku_${properties.experiment_id}`]: properties.variant })
      posthog.capture(name, properties)
    },
  },
  ga4: {
    title: 'GA4',
    // A consent banner can define gtag long before "config" names the property to send to
    makeGetClient: () => {
      let configured = false
      return () => {
        const { gtag, dataLayer } = window
        if (typeof gtag !== 'function') return null
        // Only the default data layer can be checked, and Google trims it on long visits
        configured ||=
          !dataLayer || Array.from(dataLayer).some(command => command?.[0] === 'config')
        return configured ? gtag : null
      }
    },
    send: (gtag, { name, properties }) => gtag('event', name, properties),
  },
}

const makeQueue = ({ makeGetClient, send }, setting) => {
  const getClient = makeGetClient(setting)
  let waiting = []
  let timer = null

  const stop = () => {
    clearInterval(timer)
    timer = null
  }

  const flush = () => {
    try {
      const client = getClient()
      if (!client) return

      const events = waiting
      waiting = []
      stop()
      events.forEach(event => {
        try {
          send(client, event)
        } catch (error) {
          console.error(error)
        }
      })
    } catch (error) {
      console.error(error)
    }
  }

  const add = event => {
    if (waiting.length < maxWaiting) waiting.push(event)
    flush()
    if (waiting.length && !timer) timer = setInterval(flush, retryInterval)
  }

  return { add, stop }
}

export default sdk => {
  const settings = sdk.options.integrations ?? {}
  const active = Object.keys(tools)
    .filter(key => settings[key])
    .map(key => ({ title: tools[key].title, ...makeQueue(tools[key], settings[key]) }))

  const report = (eventName, metric = {}) => {
    if (!active.length) return
    const event = toEvent(sdk, eventName, metric)
    if (!event) return

    active.forEach(({ title, add }) => {
      if (sdk.options.testMode)
        console.info(`xaiku test mode, not sent to ${title}:`, event.name, event.properties)
      else add(event)
    })
  }

  return { report, destroy: () => active.forEach(({ stop }) => stop()) }
}
