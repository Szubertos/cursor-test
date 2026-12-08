import { useEffect, useRef, useState } from 'react'
import { volumeRamp } from '../lib/volumeRamp'

export default function MoviePlayer({ src, label, rampMinutes, onStop }) {
  const videoRef = useRef(null)
  const [volume, setVolume] = useState(0)
  const [playError, setPlayError] = useState('')

  useEffect(() => {
    const video = videoRef.current;
    console.log('Video src:', src);
    if (!video) return undefined

    let stopped = false
    const started = performance.now()

    const tick = () => {
      const next = volumeRamp(performance.now() - started, rampMinutes)
      video.volume = next
      if (!stopped) setVolume(next)
      return next
    }

    tick()
    const id = setInterval(() => {
      if (tick() >= 1) clearInterval(id)
    }, 250)

    video.muted = true
    video.autoplay = true
    video.play().then(
      () => {
        if (!stopped) {
          setPlayError('')
          console.log('Video started playing')
        }
      },
      (error) => {
        if (!stopped) {
          setPlayError(error?.message || 'Playback failed')
          console.error('Video play error:', error)
        }
      }
    )

    return () => {
      stopped = true
      clearInterval(id)
    }
  }, [src, rampMinutes])

  function retry() {
    const video = videoRef.current
    if (!video) return
    video.play().then(
      () => setPlayError(''),
      (error) => setPlayError(error?.message || 'Playback failed'),
    )
  }

  return (
    <div className="player">
      <video ref={videoRef} src={src} playsInline />
      <div className="player-bar">
        <span className="volume">{Math.round(volume * 100)}%</span>
        <span className="label">{label}</span>
        {playError ? (
          <button type="button" onClick={retry}>
            Play
          </button>
        ) : null}
        <button type="button" onClick={onStop}>
          Stop
        </button>
      </div>
    </div>
  )
}
