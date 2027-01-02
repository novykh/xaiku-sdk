import React from 'react'
import { act, render, screen } from '@testing-library/react'
import Provider from './provider'
import { Text } from './text'

const running = {
  e1: [{ id: 'v1', control: false, weight: 100, parts: { headline: 'Ends Sunday' } }],
}
const answerWith = experiments => fetch.mockResponse(JSON.stringify({ experiments }))
const openPage = async () => {
  const page = render(
    <Provider pkey="pk_test_123">
      <Text experimentId="e1" id="headline">
        <h1>Your own copy</h1>
      </Text>
    </Provider>
  )
  await act(() => new Promise(resolve => setTimeout(resolve, 50)))
  return page
}

it('shows your own copy again on the first visit after an experiment ends', async () => {
  answerWith(running)
  const { unmount } = await openPage()
  expect(screen.getByRole('heading')).toHaveTextContent('Ends Sunday')
  unmount()

  answerWith({})
  await openPage()
  expect(screen.getByRole('heading')).toHaveTextContent('Your own copy')
})

it('keeps the version a visitor saw when xaiku does not answer', async () => {
  answerWith(running)
  const { unmount } = await openPage()
  unmount()

  jest.spyOn(console, 'error').mockImplementation(() => {})
  fetch.mockReject(new Error('offline'))
  await openPage()
  expect(screen.getByRole('heading')).toHaveTextContent('Ends Sunday')
})
