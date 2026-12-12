import {
  AudioPlaylist,
  AudioPlaylistLoopMode,
  AudioSource,
  createAudioPlaylist,
  setAudioModeAsync,
} from 'expo-audio';
import { create } from 'zustand';
import { Song } from '@/api/subsonic';
import { restoreUpcoming, shuffleUpcoming, shuffled } from '@/lib/queue';
import { getClient } from '@/store/auth';
import { localUriFor } from '@/store/downloads';

export type QueueEntry = { key: string; song: Song };
export type RepeatMode = AudioPlaylistLoopMode;

type PlayerState = {
  queue: QueueEntry[];
  original: QueueEntry[];
  currentIndex: number;
  shuffle: boolean;
  repeat: RepeatMode;
};

export const usePlayer = create<PlayerState>(() => ({
  queue: [],
  original: [],
  currentIndex: 0,
  shuffle: false,
  repeat: 'none',
}));

let keySeq = 0;
const toEntries = (songs: Song[]): QueueEntry[] => songs.map((song) => ({ key: `${song.id}:${keySeq++}`, song }));

let playlist: AudioPlaylist | null = null;
let lockScreenActive = false;

export function getPlaylist(): AudioPlaylist {
  if (!playlist) {
    playlist = createAudioPlaylist({ updateInterval: 500 });
    playlist.addListener('trackChanged', ({ currentIndex }) => {
      usePlayer.setState({ currentIndex });
      onTrackStarted();
    });
  }
  return playlist;
}

let audioModeSet = false;
async function ensureAudioMode() {
  if (audioModeSet) return;
  await setAudioModeAsync({
    playsInSilentMode: true,
    shouldPlayInBackground: true,
    interruptionMode: 'doNotMix',
  });
  audioModeSet = true;
}

function sourceFor(song: Song): AudioSource {
  return { uri: localUriFor(song.id) ?? getClient().streamUrl(song.id), name: song.title };
}

export function currentSong(state: PlayerState = usePlayer.getState()): Song | undefined {
  return state.queue[state.currentIndex]?.song;
}

function metadataFor(song: Song) {
  return {
    title: song.title,
    artist: song.artist,
    albumTitle: song.album,
    artworkUrl: getClient().coverArtUrl(song.coverArt, 600),
  };
}

let lastStartedKey: string | undefined;

function onTrackStarted() {
  const { queue, currentIndex } = usePlayer.getState();
  const entry = queue[currentIndex];
  if (!entry || !playlist || entry.key === lastStartedKey) return;
  lastStartedKey = entry.key;
  const song = entry.song;
  const meta = metadataFor(song);
  if (lockScreenActive) {
    playlist.updateLockScreenMetadata(meta);
  } else {
    playlist.setActiveForLockScreen(true, meta, { showNextTrack: true, showPreviousTrack: true });
    lockScreenActive = true;
  }
  getClient().scrobble(song.id).catch(() => {});
}

function loadQueue(entries: QueueEntry[], startIndex: number) {
  const p = getPlaylist();
  p.clear();
  p.loop = usePlayer.getState().repeat;
  entries.forEach((e) => p.add(sourceFor(e.song)));
  usePlayer.setState({ queue: entries, currentIndex: startIndex });
  if (startIndex > 0) p.skipTo(startIndex);
}

export async function playSongs(songs: Song[], startIndex = 0, opts: { shuffle?: boolean } = {}) {
  if (!songs.length) return;
  await ensureAudioMode();
  const original = toEntries(songs);
  const shuffleOn = opts.shuffle ?? usePlayer.getState().shuffle;
  let queue = original;
  let index = startIndex;
  if (shuffleOn) {
    const first = opts.shuffle ? original[Math.floor(Math.random() * original.length)] : original[startIndex];
    queue = [first, ...shuffled(original.filter((e) => e !== first))];
    index = 0;
  }
  usePlayer.setState({ original, shuffle: shuffleOn });
  loadQueue(queue, index);
  getPlaylist().play();
  onTrackStarted();
}

export function togglePlay() {
  const p = getPlaylist();
  if (p.playing) p.pause();
  else p.play();
}

export function next() {
  getPlaylist().next();
}

export function previous() {
  const p = getPlaylist();
  if (p.currentTime > 3) p.seekTo(0);
  else p.previous();
}

export function seekTo(seconds: number) {
  return getPlaylist().seekTo(seconds);
}

export function skipTo(index: number) {
  getPlaylist().skipTo(index);
  if (!getPlaylist().playing) getPlaylist().play();
}

function setRepeat(repeat: RepeatMode) {
  getPlaylist().loop = repeat;
  usePlayer.setState({ repeat });
}

export function toggleRepeat() {
  setRepeat(usePlayer.getState().repeat === 'none' ? 'all' : 'none');
}

export function toggleRepeatOne() {
  setRepeat(usePlayer.getState().repeat === 'single' ? 'all' : 'single');
}

function replaceUpcoming(newQueue: QueueEntry[]) {
  const p = getPlaylist();
  const { currentIndex } = usePlayer.getState();
  for (let i = p.trackCount - 1; i > currentIndex; i--) p.remove(i);
  newQueue.slice(currentIndex + 1).forEach((e) => p.add(sourceFor(e.song)));
  usePlayer.setState({ queue: newQueue });
}

export function toggleShuffle() {
  const { queue, original, currentIndex, shuffle } = usePlayer.getState();
  if (queue.length) {
    replaceUpcoming(shuffle ? restoreUpcoming(queue, original, currentIndex) : shuffleUpcoming(queue, currentIndex));
  }
  usePlayer.setState({ shuffle: !shuffle });
}

export function playNext(songs: Song[]) {
  const { queue, original, currentIndex } = usePlayer.getState();
  if (!queue.length) return playSongs(songs);
  const entries = toEntries(songs);
  const p = getPlaylist();
  entries.forEach((e, i) => p.insert(sourceFor(e.song), currentIndex + 1 + i));
  const newQueue = [...queue.slice(0, currentIndex + 1), ...entries, ...queue.slice(currentIndex + 1)];
  usePlayer.setState({ queue: newQueue, original: [...original, ...entries] });
}

export function addToQueue(songs: Song[]) {
  const { queue, original } = usePlayer.getState();
  if (!queue.length) return playSongs(songs);
  const entries = toEntries(songs);
  const p = getPlaylist();
  entries.forEach((e) => p.add(sourceFor(e.song)));
  usePlayer.setState({ queue: [...queue, ...entries], original: [...original, ...entries] });
}

export function removeFromQueue(index: number) {
  const { queue, original, currentIndex } = usePlayer.getState();
  if (index === currentIndex) return;
  getPlaylist().remove(index);
  const removed = queue[index];
  usePlayer.setState({
    queue: queue.filter((_, i) => i !== index),
    original: original.filter((e) => e.key !== removed.key),
    currentIndex: index < currentIndex ? currentIndex - 1 : currentIndex,
  });
}
