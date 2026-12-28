import React, { StrictMode, useEffect, useRef, useState } from 'react'
import { render, act } from '@testing-library/react'
import makeSdk from '@xaiku/browser'
import XaikuProvider, { XaikuContext } from './provider'
import { useTrackClick, useTrackConversion } from './useTrack'

const settled = () => new Promise(resolve => setTimeout(resolve, 60))

describe('tracking before the SDK has started', () => {
  let sent

  // Only the network is faked
  beforeEach(() => {
    localStorage.clear()
    sent = []
    navigator.sendBeacon = (_url, body) => sent.push(...JSON.parse(body).events) > 0
    fetch.mockResponse(async request => {
      if (request.url.includes('/analytics')) {
        sent.push(...JSON.parse(await request.text()).events)
        return '{}'
      }
      return JSON.stringify({
        experiments: { e1: [{ id: 'v1', weight: 5, control: true, parts: {} }] },
      })
    })
  })

  afterEach(() => {
    delete navigator.sendBeacon
  })

  const visit = async (page, { Wrapper = React.Fragment } = {}) => {
    const { unmount } = render(
      <Wrapper>
        <XaikuProvider pkey="pk_test_123" experimentIds={['e1']}>
          {page}
        </XaikuProvider>
      </Wrapper>
    )
    await act(settled)
    unmount()
    await settled()
    return sent
      .filter(({ eventName }) => ['click', 'conversion'].includes(eventName))
      .map(({ eventName, variantId, value }) => [eventName, variantId, value])
  }

  const RunsOnce = () => {
    const trackConversion = useTrackConversion({ experimentId: 'e1', value: 20 })
    useEffect(() => {
      trackConversion()
    }, [])
    return null
  }

  const FollowsCallback = () => {
    const trackConversion = useTrackConversion({ experimentId: 'e1', value: 20 })
    useEffect(() => {
      trackConversion()
    }, [trackConversion])
    return null
  }

  it.each([
    ['an effect that runs once', RunsOnce, React.Fragment],
    ['an effect that follows the callback', FollowsCallback, React.Fragment],
    ['an effect that runs once, in StrictMode', RunsOnce, StrictMode],
    ['an effect that follows the callback, in StrictMode', FollowsCallback, StrictMode],
  ])('counts one sale from %s', async (_name, Page, Wrapper) => {
    expect(await visit(<Page />, { Wrapper })).toEqual([['conversion', 'v1', 20]])
  })

  it.each([
    ['', React.Fragment],
    [', in StrictMode', StrictMode],
  ])(
    'counts one sale from an effect that guards against running twice%s',
    async (_name, Wrapper) => {
      const Page = () => {
        const isCounted = useRef(false)
        const trackConversion = useTrackConversion({ experimentId: 'e1' })
        useEffect(() => {
          if (isCounted.current) return
          isCounted.current = true
          trackConversion()
        }, [trackConversion])
        return null
      }
      expect(await visit(<Page />, { Wrapper })).toEqual([['conversion', 'v1', undefined]])
    }
  )

  it('counts the sales of two components on one page', async () => {
    const page = (
      <>
        <RunsOnce />
        <RunsOnce />
      </>
    )
    expect(await visit(page, { Wrapper: StrictMode })).toHaveLength(2)
  })

  it('sends a click made as the page opens', async () => {
    const Page = () => {
      const trackClick = useTrackClick({ experimentId: 'e1' })
      useEffect(() => {
        trackClick()
      }, [])
      return null
    }
    expect(await visit(<Page />)).toEqual([['click', 'v1', undefined]])
  })

  it('counts a sale from a listener that was added before the SDK started', async () => {
    const Page = () => {
      const trackConversion = useTrackConversion({ experimentId: 'e1' })
      useEffect(() => {
        const timer = setTimeout(trackConversion, 30)
        return () => clearTimeout(timer)
      }, [])
      return null
    }
    expect(await visit(<Page />)).toEqual([['conversion', 'v1', undefined]])
  })

  it('counts the sale when the thank-you page is replaced as it opens', async () => {
    const Page = () => {
      const [isOpen, setIsOpen] = useState(true)
      useEffect(() => setIsOpen(false), [])
      return isOpen && <RunsOnce />
    }
    expect(await visit(<Page />)).toEqual([['conversion', 'v1', 20]])
  })

  it('counts a sale confirmed after the page that asked for it was replaced', async () => {
    const Checkout = () => {
      const trackConversion = useTrackConversion({ experimentId: 'e1' })
      useEffect(() => {
        setTimeout(trackConversion, 30)
      }, [])
      return null
    }
    const Page = () => {
      const [isOpen, setIsOpen] = useState(true)
      useEffect(() => setIsOpen(false), [])
      return isOpen && <Checkout />
    }
    expect(await visit(<Page />)).toEqual([['conversion', 'v1', undefined]])
  })

  it('works with an SDK handed straight to XaikuContext, and does nothing without one', async () => {
    const sdk = makeSdk({ pkey: 'pk_test_123', experimentIds: ['e1'] })
    render(
      <>
        <XaikuContext.Provider value={sdk}>
          <RunsOnce />
        </XaikuContext.Provider>
        <RunsOnce />
      </>
    )
    await settled()
    sdk.destroy()
    await settled()

    expect(sent.filter(({ eventName }) => eventName === 'conversion')).toHaveLength(1)
  })
})
