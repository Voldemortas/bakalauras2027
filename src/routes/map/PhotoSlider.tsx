import {useState, type Dispatch, type SetStateAction} from 'react'

export type PhotoValue = [number, Dispatch<SetStateAction<number>>]

export function usePhotoValue(shared?: PhotoValue): PhotoValue {
  const own = useState(0)
  return shared ?? own
}

export function PhotoSlider({
  value,
  onChange,
}: {
  value: number
  onChange: (value: number) => void
}) {
  return (
    <label className="photo-slider">
      Originali nuotrauka
      <input
        className="photo-slider__input"
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="photo-slider__value">{value}%</span>
    </label>
  )
}
