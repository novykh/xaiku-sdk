import { noop } from '~/helpers'

export const xaikuFn = Symbol('XAIKU@originalFn')
export const states = {
  start: 'start',
  end: 'end',
  error: 'error',
}

export default trigger => {
  let restores = []

  const canProxyFn = fn => {
    return typeof fn === 'function' && !fn[xaikuFn]
  }

  const proxyFn = (fnName, fn, callback = noop, context, obj) => {
    if (!canProxyFn(fn)) return fn

    const eventContext = context ? `${context}-${fnName}-` : `${fnName}-`
    let active = true

    fn[xaikuFn] = fn

    const proxied = new Proxy(fn, {
      apply: (target, thisArg, args) => {
        if (!active) return target.apply(thisArg, args)

        try {
          callback(args, fnName, obj, { thisArg, target })
        } catch (error) {
          console.error(error)
        }

        trigger(eventContext + states.start, args, fnName, obj)
        let result
        try {
          result = target.apply(thisArg, args)
          return result
        } catch (err) {
          trigger(eventContext + states.error, args, err)
          throw err
        } finally {
          trigger(eventContext + states.end, args, result)
        }
      },
    })

    const wasOwn = !!obj && Object.prototype.hasOwnProperty.call(obj, fnName)
    if (obj) obj[fnName] = proxied

    restores.push(() => {
      active = false
      delete fn[xaikuFn]
      // Another script may have wrapped the proxy since: then it stays, and only passes calls on
      if (!obj || obj[fnName] !== proxied) return
      if (wasOwn) obj[fnName] = fn
      else delete obj[fnName]
    })

    return proxied
  }

  return {
    canProxyFn,
    proxy: (obj, fnNames, callback, context) =>
      Array.isArray(fnNames)
        ? fnNames.forEach(fnName => proxyFn(fnName, obj[fnName], callback, context, obj))
        : proxyFn(fnNames, obj[fnNames], callback, context, obj),
    proxyFn,
    unproxy: () => {
      restores.forEach(restore => restore())
      restores = []
    },
    xaikuFnSymbol: xaikuFn,
    proxyStates: states,
  }
}
