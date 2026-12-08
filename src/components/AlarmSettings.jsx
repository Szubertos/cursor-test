import { useRef } from 'react'
import { isPlayableName } from '../lib/playable'

export default function AlarmSettings({
  settings,
  onChange,
  videoCount,
  desktop,
  onPickFolder,
  onBrowserFiles,
  onPreview,
}) {
  const fileRef = useRef(null)

  function onFiles(event) {
    const files = [...event.target.files].filter((file) => isPlayableName(file.name))
    const relative = event.target.files[0]?.webkitRelativePath
    const label = relative ? relative.split('/')[0] : (event.target.files[0]?.name ?? '')
    onBrowserFiles(files, label)
    event.target.value = ''
  }

  const folderText = !settings.folderLabel
    ? 'No folder'
    : videoCount > 0
      ? `${settings.folderLabel} · ${videoCount} video${videoCount === 1 ? '' : 's'}`
      : desktop
        ? settings.folderLabel
        : `${settings.folderLabel} · choose again to preview`

  return (
    <section className="settings">
      <label className="switch">
        <input
          type="checkbox"
          checked={settings.armed}
          onChange={(event) => onChange({ armed: event.target.checked })}
        />
        Alarm {settings.armed ? 'on' : 'off'}
      </label>

      <label className="field">
        Time
        <input
          type="time"
          value={settings.time}
          onChange={(event) => onChange({ time: event.target.value })}
          disabled={settings.armed}
          className={settings.armed ? 'armed-time' : ''}
        />
      </label>

      <label className="field">
        Volume rise (minutes)
        <input
          type="number"
          min="0"
          max="60"
          step="1"
          value={settings.rampMinutes}
          onChange={(event) => onChange({ rampMinutes: event.target.value })}
        />
      </label>

      <div className="field">
        <span>Movie folder</span>
        <div className="folder-row">
          {desktop ? (
            <button type="button" onClick={onPickFolder}>
              Choose folder
            </button>
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()}>
              Choose folder
            </button>
          )}
          <span>{folderText}</span>
        </div>
        {desktop ? null : (
          <input
            ref={fileRef}
            type="file"
            multiple
            hidden
            webkitdirectory=""
            directory=""
            onChange={onFiles}
          />
        )}
      </div>

      <button
        type="button"
        className="primary"
        onClick={onPreview}
        disabled={!desktop && videoCount === 0}
      >
        Preview movie
      </button>
    </section>
  )
}
