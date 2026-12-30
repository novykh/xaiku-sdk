import makeEventHandler from './makeEventHandler'

export default sdk => {
  let removals = []

  const listen = (type, handler, capture) => {
    self.addEventListener(type, handler, capture)
    removals.push(() => self.removeEventListener(type, handler, capture))
  }

  listen(
    'pageshow',
    event => {
      if (event.persisted) sdk.trigger('BFCacheRestore', event)
    },
    true
  )

  const onHiddenOrPageHide = event => {
    if (event.type !== 'pagehide' && document.visibilityState !== 'hidden') return
    sdk.trigger('hide', event)
  }
  listen('visibilitychange', onHiddenOrPageHide, true)
  listen('pagehide', onHiddenOrPageHide, true)

  listen('click', makeEventHandler(sdk, 'click'), false)

  const destroy = () => {
    removals.forEach(remove => remove())
    removals = []
  }

  return { destroy }
}
