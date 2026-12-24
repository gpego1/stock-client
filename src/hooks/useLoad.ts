import { useEffect, useState } from 'react'

/** `load` must keep the same identity between renders: define it outside the component. */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let current = true
    load().then(
      (result) => {
        if (!current) return
        setData(result)
        setError(null)
      },
      (reason: unknown) => {
        if (current) setError(reason instanceof Error ? reason.message : 'Could not load the data.')
      },
    )
    return () => {
      current = false
    }
  }, [load, version])

  return { data, error, reload: () => setVersion((v) => v + 1) }
}
