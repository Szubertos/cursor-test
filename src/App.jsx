import { useEffect, useRef, useState } from 'react'
import {
  getSettings,
  hasDesktopShell,
  normalizeSettings,
  onAlarm,
  pickFolder,
  saveSettings,
} from './alarmApi'
import AlarmSettings from './components/AlarmSettings'
import Clock from './components/Clock'
import MoviePlayer from './components/MoviePlayer'
import './App.css'

export default function App() {
  const desktop = hasDesktopShell()
  const [settings, setSettings] = useState(null)
  const [files, setFiles] = useState([])
  const [playback, setPlayback] = useState(null)
  const [message, setMessage] = useState('')
  const playbackRef = useRef(null)

  useEffect(() => {
    console.log('App mounted, alarm API:', window.alarm)
    let active = true
    getSettings().then((next) => {
      if (active) {
        console.log('settings loaded:', next)
        setSettings(next)
      }
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    return onAlarm((event) => {
      console.log('alarm event received', event)
      setSettings((prev) => (prev ? { ...prev, armed: false } : prev))
      if (event?.error) {
        setMessage(event.error)
        return
      }
      if (!event?.src) return
      setMessage('')
      const next = { src: event.src, label: event.label || 'Movie', revoke: false }
      playbackRef.current = next
      setPlayback(next)
    })
  }, [])

  useEffect(() => {
    return () => {
      if (playbackRef.current?.revoke) URL.revokeObjectURL(playbackRef.current.src)
    }
  }, [])

  function updateSettings(partial) {
    setSettings((prev) => {
      if (!prev) return prev
      const next = normalizeSettings({ ...prev, ...partial })
      void saveSettings(next)
      return next
    })
  }

  function stopPlayback() {
    if (playbackRef.current?.revoke) URL.revokeObjectURL(playbackRef.current.src)
    playbackRef.current = null
    setPlayback(null)
  }

  async function chooseDesktopFolder() {
    const picked = await pickFolder()
    if (!picked?.folderLabel) return
    // Persist both label and absolute path so the alarm scheduler can find media
    await saveSettings({ folderLabel: picked.folderLabel, folderPath: picked.folderPath })
    // Update local state so UI reflects the change
    setSettings((s) => ({ ...s, folderLabel: picked.folderLabel, folderPath: picked.folderPath }))
    setMessage('')
  }

  function onBrowserFiles(nextFiles, label) {
    setFiles(nextFiles)
    updateSettings({ folderLabel: label })
    if (nextFiles.length === 0) {
      setMessage('No playable videos in that folder. Use mp4, webm, ogg, or mov.')
      return
    }
    setMessage('')
  }

  function preview() {
    if (files.length === 0) {
      setMessage('Choose a folder with a video first.')
      return
    }
    const file = files[Math.floor(Math.random() * files.length)]
    if (playbackRef.current?.revoke) URL.revokeObjectURL(playbackRef.current.src)
    const next = {
      src: URL.createObjectURL(file),
      label: file.name,
      revoke: true,
    }
    playbackRef.current = next
    setPlayback(next)
    setMessage('')
  }

  if (!settings) return <main className="app" />

  if (playback) {
    return (
      <MoviePlayer
        src={playback.src}
        label={playback.label}
        rampMinutes={settings.rampMinutes}
        onStop={stopPlayback}
      />
    )
  }

  return (
    <main className="app">
      <Clock />
      <AlarmSettings
        settings={settings}
        onChange={updateSettings}
        videoCount={files.length}
        desktop={desktop}
        onPickFolder={chooseDesktopFolder}
        onBrowserFiles={onBrowserFiles}
        onPreview={preview}
      />
      {message ? <p className="message">{message}</p> : null}
      {desktop ? null : (
        <p className="note">
          This browser tab can preview a movie and remember the alarm switch. It
          will not fire after you close the tab. The desktop app still has to
          keep the clock running and open the saved folder.
        </p>
      )}
    </main>
  )
}
