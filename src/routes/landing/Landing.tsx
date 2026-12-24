import {useState} from 'react'

export default function Landing() {
  const [isOn, setIsOn] = useState(false)

  return (
    <main>
      <button onClick={() => setIsOn(!isOn)}>{isOn ? 'on' : 'off'}</button>
      <br />
      <a href="/example">example</a>
    </main>
  )
}
