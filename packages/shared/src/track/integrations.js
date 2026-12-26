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

const sendToPostHog = (posthog, { name, properties }) => {
  // PostHog adds a registered property to every later event of this visitor
  if (name === eventNames.impression)
    posthog.register({ [`xaiku_${properties.experiment_id}`]: properties.variant })
  posthog.capture(name, properties)
}

export default sdk => {
  const { posthog } = sdk.options.integrations ?? {}
  let waiting = []
  let timer = null

  // PostHog drops what it is given before it has started, or while the visitor has not agreed
  const getReadyPostHog = () => {
    const client = posthog === true ? window.posthog : posthog
    return client?.__loaded && client.is_capturing?.() !== false ? client : null
  }

  const stop = () => {
    clearInterval(timer)
    timer = null
  }

  const send = () => {
    try {
      const client = getReadyPostHog()
      if (!client) return

      const events = waiting
      waiting = []
      stop()
      events.forEach(event => {
        try {
          sendToPostHog(client, event)
        } catch (error) {
          console.error(error)
        }
      })
    } catch (error) {
      console.error(error)
    }
  }

  const report = (eventName, metric = {}) => {
    if (!posthog) return
    const event = toEvent(sdk, eventName, metric)
    if (!event) return

    if (sdk.options.testMode) {
      console.info('xaiku test mode, not sent to PostHog:', event.name, event.properties)
      return
    }

    if (waiting.length < maxWaiting) waiting.push(event)
    send()
    if (waiting.length && !timer) timer = setInterval(send, retryInterval)
  }

  return { report, destroy: stop }
}
