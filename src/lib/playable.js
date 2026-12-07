const PLAYABLE = /\.(mp4|webm|ogg|ogv|mov)$/i

export function isPlayableName(name) {
  return PLAYABLE.test(name)
}
