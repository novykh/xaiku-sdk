'use server'

import { randomUUID } from 'node:crypto'
import { redirect } from 'next/navigation'

// A real shop would take the payment here, and use its own order number
export const placeOrder = async () => redirect(`/thank-you?order=${randomUUID()}`)
