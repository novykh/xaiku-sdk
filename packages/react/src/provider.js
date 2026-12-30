'use client'

import React, {
  createContext,
  version,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import makeSdk from '@xaiku/browser'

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
  const [sdk, setSdk] = useState(sdkProp || null)
  const sdkRef = useRef(sdk)
  // A Set, because StrictMode runs an effect twice and hands over the same function again
  const waitingRef = useRef(new Set())

  const runWithSdk = useCallback(callback => {
    if (sdkRef.current) callback(sdkRef.current)
    else waitingRef.current.add(callback)
  }, [])

  useEffect(() => {
    if (sdkProp) return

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
    setSdk(instance)

    return () => instance?.destroy?.()
  }, [])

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
