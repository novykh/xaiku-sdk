import Sale from './sale'

const Page = async ({ searchParams }) => {
  const { order } = await searchParams

  return (
    <main>
      <h1>Thank you!</h1>
      <p>Your coffee is on its way.</p>
      {order && <Sale orderId={order} total={20} />}
    </main>
  )
}

export default Page
