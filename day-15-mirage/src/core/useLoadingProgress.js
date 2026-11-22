import { useSyncExternalStore } from 'react'
import { loadingStore } from './preloader'

export function useLoadingProgress() {
  return useSyncExternalStore(loadingStore.subscribe, loadingStore.getSnapshot)
}
