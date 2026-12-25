import React from 'react'
import { render, screen } from '@testing-library/react'
import Provider from './provider'

it('keeps the page on screen when the browser blocks storage', () => {
  jest.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('Access is denied', 'SecurityError')
  })

  render(
    <Provider pkey="pk_test_123" skipExperiments>
      <p>Page content</p>
    </Provider>
  )

  expect(screen.getByText('Page content')).toBeInTheDocument()
})
