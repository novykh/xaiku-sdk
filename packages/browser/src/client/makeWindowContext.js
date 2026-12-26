import withRenderGuard from '~/helpers/withRenderGuard'
import makeEventHandler from './makeEventHandler'

export default sdk => {
  let removals = []

  const listen = (type, handler, capture) => {
    self.addEventListener(type, handler, capture)
    removals.push(() => self.removeEventListener(type, handler, capture))
  }

  let backForwardCacheRestoreTime = -1

  const getBackForwardCacheRestoreTime = () => backForwardCacheRestoreTime

  let firstHiddenTime = Infinity

  const getFirstHiddenTime = () => firstHiddenTime

  const onVisibilityUpdate = event => {
    if (document.visibilityState !== 'hidden' || firstHiddenTime !== Infinity) return

    firstHiddenTime = event?.type === 'visibilitychange' ? event.timeStamp : 0

    removeEventListener('visibilitychange', onVisibilityUpdate, true)
    clearVisibilityUpdate?.()
  }

  const clearVisibilityUpdate = withRenderGuard(onVisibilityUpdate)
  listen('visibilitychange', onVisibilityUpdate, true)

  listen(
    'pageshow',
    event => {
      if (!event.persisted) return

      backForwardCacheRestoreTime = event.timeStamp
      sdk.trigger('BFCacheRestore', event)

      firstHiddenTime =
        document.visibilityState === 'hidden' && !document.prerendering ? 0 : Infinity
    },
    true
  )

  let pageHidden = false
  const getPageHidden = () => pageHidden

  const onHiddenOrPageHide = event => {
    if (event.type !== 'pagehide' && document.visibilityState !== 'hidden') return
    pageHidden = true
    sdk.trigger('hide', event)
  }
  listen('visibilitychange', onHiddenOrPageHide, true)
  listen('pagehide', onHiddenOrPageHide, true)

  listen('click', makeEventHandler(sdk, 'click'), false)
  listen('keypress', makeEventHandler(sdk, 'click'), false)

  const destroy = () => {
    clearVisibilityUpdate()
    removals.forEach(remove => remove())
    removals = []
  }

  return {
    getBackForwardCacheRestoreTime,
    getFirstHiddenTime,
    getPageHidden,
    destroy,
  }
}
