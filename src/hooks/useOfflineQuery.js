import { useCallback, useEffect, useState } from 'react'
import { getItem, saveItem } from '../storage/localStorageService.js'

function useOfflineQuery(cacheKey, query, cacheOptions = {}) {
  const { getCachedData, saveCachedData } = cacheOptions
  const readCache = useCallback(
    () => (getCachedData ? getCachedData() : getItem(cacheKey)),
    [cacheKey, getCachedData],
  )
  const writeCache = useCallback(
    (data) => (saveCachedData ? saveCachedData(data) : saveItem(cacheKey, data)),
    [cacheKey, saveCachedData],
  )
  const [reloadIndex, setReloadIndex] = useState(0)
  const [resource, setResource] = useState(() => {
    const data = readCache()
    return {
      cacheKey,
      data,
      isLoading: !data,
      errorMessage: '',
      isStale: Boolean(data),
    }
  })

  useEffect(() => {
    let isActive = true
    let requestId = 0

    async function load() {
      const currentRequestId = ++requestId
      const cachedData = readCache()

      if (!navigator.onLine) {
        setResource({
          cacheKey,
          data: cachedData,
          isLoading: false,
          errorMessage: cachedData
            ? 'Sin conexión: se muestran los últimos datos guardados.'
            : 'Sin conexión y todavía no hay datos guardados en este dispositivo.',
          isStale: Boolean(cachedData),
        })
        return
      }

      setResource((current) => ({
        cacheKey,
        data: current.cacheKey === cacheKey ? current.data : cachedData,
        isLoading: true,
        errorMessage: '',
        isStale: Boolean(cachedData),
      }))

      try {
        const data = await query()

        if (isActive && currentRequestId === requestId) {
          writeCache(data)
          setResource({
            cacheKey,
            data,
            isLoading: false,
            errorMessage: '',
            isStale: false,
          })
        }
      } catch (error) {
        if (isActive && currentRequestId === requestId) {
          setResource((current) => {
            const data = current.cacheKey === cacheKey ? current.data : cachedData
            return {
              cacheKey,
              data,
              isLoading: false,
              errorMessage: error.message,
              isStale: Boolean(data),
            }
          })
        }
      }
    }

    function handleOnline() {
      setReloadIndex((index) => index + 1)
    }

    function handleOffline() {
      setResource((current) => ({
        ...current,
        isLoading: false,
        errorMessage: current.data
          ? 'Sin conexión: se muestran los últimos datos guardados.'
          : 'Sin conexión y todavía no hay datos guardados en este dispositivo.',
        isStale: Boolean(current.data),
      }))
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    load()

    return () => {
      isActive = false
      requestId += 1
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [cacheKey, query, readCache, reloadIndex, writeCache])

  const refresh = useCallback(() => {
    setReloadIndex((index) => index + 1)
  }, [])

  if (resource.cacheKey !== cacheKey) {
    const cachedData = readCache()
    return {
      data: cachedData,
      isLoading: true,
      errorMessage: '',
      isStale: Boolean(cachedData),
      refresh,
    }
  }

  return { ...resource, refresh }
}

export default useOfflineQuery
