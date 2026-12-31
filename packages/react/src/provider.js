'use client'

import React, {
  createContext,
  version,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import makeSdk from '@xaiku/browser'

// React 18 warns about a layout effect in a server render
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export const XaikuContext = createContext(null)

const VariantsContext = createContext(null)

const RunWithSdkContext = createContext(null)

export const useSdk = () => useContext(XaikuContext)

export const useVariants = () => useContext(VariantsContext)

// Returns a stable function. Calls made before the SDK has started wait for it in the provider.
export const useRunWithSdk = () => {
  const sdk = useSdk()
  const runInProvider = useContext(RunWithSdkContext)
  const sdkRef = useRef(sdk)

  useEffect(() => {
    sdkRef.current = sdk
  }, [sdk])

  return useCallback(
    callback => (sdkRef.current ? callback(sdkRef.current) : runInProvider?.(callback)),
    [runInProvider]
  )
}

const Provider = ({ children, pkey, sdk: sdkProp, ...rest }) => {
  const { userId, orgId } = rest
  const [ownSdk, setOwnSdk] = useState(null)
  const sdk = sdkProp || ownSdk
  const hasSdkProp = !!sdkProp
  const sdkRef = useRef(sdk)
  // A Set, because StrictMode runs an effect twice and hands over the same function again
  const waitingRef = useRef(new Set())

  const runWithSdk = useCallback(callback => {
    if (sdkRef.current) callback(sdkRef.current)
    else waitingRef.current.add(callback)
  }, [])

  useEffect(() => {
    if (hasSdkProp) return

    let instance
    try {
      instance = makeSdk({
        pkey,
        framework: 'react',
        frameworkVersion: version,
        ...rest,
      })
    } catch (error) {
      // The site keeps its own copy
      console.error(error)
      return
    }
    setOwnSdk(instance)

    return () => {
      setOwnSdk(null)
      instance?.destroy?.()
    }
  }, [pkey, hasSdkProp])

  // Before the effects of the children, so an event they send on sign-in carries the user.
  // Only a change is written: the page can also set the user on the client itself.
  const identityRef = useRef({ userId, orgId })
  useIsomorphicLayoutEffect(() => {
    const previous = identityRef.current
    identityRef.current = { userId, orgId }
    if (previous.userId !== userId) ownSdk?.client?.setAttribute('userId', userId)
    if (previous.orgId !== orgId) ownSdk?.client?.setAttribute('orgId', orgId)
  }, [ownSdk, userId, orgId])

  useEffect(() => {
    sdkRef.current = sdk
    if (!sdk) return

    const waiting = waitingRef.current
    waitingRef.current = new Set()
    waiting.forEach(callback => callback(sdk))
  }, [sdk])

  return (
    <XaikuContext.Provider value={sdk}>
      <RunWithSdkContext.Provider value={runWithSdk}>
        <VariantsContext.Provider value={rest.variants ?? null}>
          {children}
        </VariantsContext.Provider>
      </RunWithSdkContext.Provider>
    </XaikuContext.Provider>
  )
}

export default Provider
