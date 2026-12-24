import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'

interface Props {
  title: string
  submitLabel: string
  /** Rejecting keeps the dialog open and shows the error message. */
  onSubmit(form: FormData): Promise<unknown>
  onClose(): void
  children: ReactNode
}

export function FormDialog({ title, submitLabel, onSubmit, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const opener = document.activeElement
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => {
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      await onSubmit(new FormData(event.currentTarget))
      onClose()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Something went wrong. Try again.')
      setSaving(false)
    }
  }

  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={onClose}>
      <form onSubmit={submit}>
        <h2 id={titleId}>{title}</h2>
        {children}
        {error && <ErrorText>{error}</ErrorText>}
        <div className="dialog-actions">
          <button type="button" className="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button primary" disabled={saving}>
            {submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export function ErrorText({ children }: { children: ReactNode }) {
  return (
    <p className="error" role="alert">
      {children}
    </p>
  )
}
