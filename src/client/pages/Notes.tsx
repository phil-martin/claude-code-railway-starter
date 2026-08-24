import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api, unwrap } from '../api'
import { Button, Card, Input, Notice, Spinner } from '../components/ui'

/* Demo feature. `npm run eject-demo` removes this page. */

type Note = { id: string; title: string; body: string; updatedAt: string }

export function NotesPage() {
  const queryClient = useQueryClient()
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')

  const notes = useQuery({
    queryKey: ['notes'],
    queryFn: async () => unwrap<Note[]>(await api.notes.$get()),
  })

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['notes'] })

  const create = useMutation({
    mutationFn: async (value: string) =>
      unwrap<Note>(await api.notes.$post({ json: { title: value, body: '' } })),
    onSuccess: () => {
      setTitle('')
      setError('')
      refresh()
    },
    onError: (e: Error) => setError(e.message),
  })

  const remove = useMutation({
    mutationFn: async (id: string) => unwrap(await api.notes[':id'].$delete({ param: { id } })),
    onSuccess: refresh,
    onError: (e: Error) => setError(e.message),
  })

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Notes</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Example content that ships with the starter. Ask Claude to change any of it.
        </p>
      </div>

      <Card>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (title.trim()) create.mutate(title.trim())
          }}
        >
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Write a new note…"
            aria-label="New note title"
          />
          <Button type="submit" disabled={create.isPending || !title.trim()}>
            Add
          </Button>
        </form>
      </Card>

      <Notice>{error}</Notice>

      {notes.isLoading ? (
        <Spinner />
      ) : notes.data?.length ? (
        <ul className="space-y-2">
          {notes.data.map((note) => (
            <li key={note.id}>
              <Card className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="truncate font-medium">{note.title}</p>
                  {note.body && (
                    <p className="mt-0.5 truncate text-sm text-zinc-500">{note.body}</p>
                  )}
                </div>
                <Button variant="danger" onClick={() => remove.mutate(note.id)}>
                  Delete
                </Button>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-zinc-500">Nothing here yet. Add the first one above.</p>
      )}
    </div>
  )
}
