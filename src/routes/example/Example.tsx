import React, {useState} from 'react'

export default function Example({minutes}: {minutes: number}) {
  const [counter, setCounter] = useState(0)

  return (
    <main>
      <span>counter: {counter}</span>
      <button onClick={() => setCounter(counter + 1)}>increase counter</button>
      <br />
      {minutes % 2 === 0 ? <EvenMinutes /> : <OddMinutes />}
    </main>
  )
}

function OddMinutes() {
  return <b>Hello there</b>
}

function EvenMinutes() {
  return <b>Bye bye</b>
}
