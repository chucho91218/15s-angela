'use client'

import { useMemo, useState, useTransition } from 'react'
import { editGuest, logout, removeConfirmation, removeGuest } from '@/app/admin/actions'
import {
  ANY_RESTRICTION,
  DIETARY_OPTIONS,
  filterConfirmations,
  NO_RESTRICTION,
  type AssistanceType,
  type Confirmation,
  type Guest,
  type GuestType,
  type IndexedGuest,
} from '@/lib/rsvp'

type PanelConfirmation = Confirmation & { dateLabel: string }
type VisibleConfirmation = Omit<PanelConfirmation, 'guests'> & {
  guests: IndexedGuest[]
  totalGuests: number
}

const NO_FILTERS = { q: '', type: '', dietary: '', assistance: '' }
const SHORT_TYPE: Record<GuestType, string> = { mayor: 'Mayor', menor: 'Menor' }
const SHORT_ASSISTANCE: Record<AssistanceType, string> = { cena: 'Cena', brindis: 'Brindis' }

const CONTROL_STYLES =
  'min-h-11 w-full rounded-lg border-2 border-[#14110f] bg-[#fffdf8] px-3 text-base text-[#14110f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14110f] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f5efe3]'
const INLINE_CONTROL_STYLES =
  'min-h-9 w-full rounded-md border border-[#14110f] bg-[#fffdf8] px-2 py-1 text-[14px] text-[#14110f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14110f]'
const BUTTON_STYLES =
  'inline-flex min-h-11 items-center justify-center rounded-lg border-2 border-[#14110f] bg-transparent px-3 text-[15px] font-semibold text-[#14110f] transition-colors hover:bg-[#e7ddc9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14110f] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f5efe3] disabled:opacity-60'
const SMALL_BUTTON_STYLES =
  'inline-flex min-h-8 items-center justify-center rounded-md border border-[#14110f] bg-transparent px-2.5 py-1 text-[13px] font-semibold text-[#14110f] transition-colors hover:bg-[#e7ddc9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14110f] disabled:opacity-60'

const peopleLabel = (count: number) => `${count} ${count === 1 ? 'persona' : 'personas'}`

function GuestTypeLabel({ guest }: { guest: Guest }) {
  return guest.type === 'menor' ? (
    <strong className="font-bold">{SHORT_TYPE.menor}</strong>
  ) : (
    <>{SHORT_TYPE.mayor}</>
  )
}

function GuestAssistance({ guest }: { guest: Guest }) {
  return guest.assistance === 'brindis' ? (
    <strong className="font-bold text-[#8f1022]">{SHORT_ASSISTANCE.brindis}</strong>
  ) : (
    <>{SHORT_ASSISTANCE.cena}</>
  )
}

function GuestDietary({ guest }: { guest: Guest }) {
  return guest.dietary === NO_RESTRICTION ? (
    <span className="text-[#4a443c]">{guest.dietary}</span>
  ) : (
    <strong className="font-bold">{guest.dietary}</strong>
  )
}

function DeleteGroupButton({
  confirmation,
  onError,
}: {
  confirmation: VisibleConfirmation
  onError: (message: string) => void
}) {
  const [pending, startTransition] = useTransition()

  const handleClick = () => {
    const question = `¿Eliminar todo el grupo (${peopleLabel(confirmation.totalGuests)})? No se puede deshacer.`
    if (!window.confirm(question)) return
    onError('')
    startTransition(async () => {
      try {
        const result = await removeConfirmation(confirmation.id)
        if (!result.ok) onError(result.error)
      } catch {
        onError('No pudimos eliminarla. Revisá tu conexión e intentá de nuevo.')
      }
    })
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      title="Eliminar todo el grupo"
      aria-label={`Eliminar todo el grupo de ${confirmation.guests[0]?.name ?? ''}`}
      className={`${SMALL_BUTTON_STYLES} shrink-0 text-[#8f1022] border-[#8f1022] hover:bg-[#f8e6e8]`}
    >
      {pending ? 'Eliminando…' : 'Eliminar grupo'}
    </button>
  )
}

function groupDetail(confirmation: VisibleConfirmation) {
  const shown = confirmation.guests.length
  return shown < confirmation.totalGuests ? `coincide${shown === 1 ? '' : 'n'} ${shown}` : ''
}

function PhoneGuestRow({
  confirmationId,
  guest,
  onError,
}: {
  confirmationId: string
  guest: IndexedGuest
  onError: (message: string) => void
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState<Guest>({
    name: guest.name,
    type: guest.type,
    assistance: guest.assistance,
    dietary: guest.dietary,
  })
  const [pending, startTransition] = useTransition()

  const startEdit = () => {
    setDraft({
      name: guest.name,
      type: guest.type,
      assistance: guest.assistance,
      dietary: guest.dietary,
    })
    setIsEditing(true)
  }

  const handleSave = () => {
    onError('')
    startTransition(async () => {
      try {
        const result = await editGuest(confirmationId, guest.originalIndex, draft)
        if (!result.ok) {
          onError(result.error)
          return
        }
        setIsEditing(false)
      } catch {
        onError('No pudimos guardar los cambios. Intentá de nuevo.')
      }
    })
  }

  const handleDelete = () => {
    if (!window.confirm(`¿Eliminar a ${guest.name}? No se puede deshacer.`)) return
    onError('')
    startTransition(async () => {
      try {
        const result = await removeGuest(confirmationId, guest.originalIndex)
        if (!result.ok) onError(result.error)
      } catch {
        onError('No pudimos eliminar al invitado. Intentá de nuevo.')
      }
    })
  }

  if (isEditing) {
    return (
      <tr className="border-t border-[#b9ad97] bg-[#faf5ea] align-top">
        <td colSpan={4} className="p-2.5">
          <div className="grid gap-2">
            <div>
              <label className="block text-[12px] font-bold">Nombre</label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className={INLINE_CONTROL_STYLES}
                disabled={pending}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[12px] font-bold">Tipo</label>
                <select
                  value={draft.type}
                  onChange={(e) => setDraft({ ...draft, type: e.target.value as GuestType })}
                  className={INLINE_CONTROL_STYLES}
                  disabled={pending}
                >
                  <option value="mayor">Mayor</option>
                  <option value="menor">Menor</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-bold">Asistencia</label>
                <select
                  value={draft.assistance}
                  onChange={(e) =>
                    setDraft({ ...draft, assistance: e.target.value as AssistanceType })
                  }
                  className={INLINE_CONTROL_STYLES}
                  disabled={pending}
                >
                  <option value="cena">Cena</option>
                  <option value="brindis">Brindis</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[12px] font-bold">Restricción</label>
              <select
                value={draft.dietary}
                onChange={(e) => setDraft({ ...draft, dietary: e.target.value })}
                className={INLINE_CONTROL_STYLES}
                disabled={pending}
              >
                {DIETARY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div className="mt-1 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleSave}
                disabled={pending}
                className={`${SMALL_BUTTON_STYLES} bg-[#14110f] text-[#fffdf8] hover:bg-[#332d28]`}
              >
                {pending ? 'Guardando…' : 'Guardar'}
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                disabled={pending}
                className={SMALL_BUTTON_STYLES}
              >
                Cancelar
              </button>
            </div>
          </div>
        </td>
      </tr>
    )
  }

  return (
    <tr className="border-t border-[#b9ad97] align-top">
      <td data-guest-name className="break-words px-2 py-2.5">
        <div>{guest.name}</div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={startEdit}
            disabled={pending}
            className={SMALL_BUTTON_STYLES}
          >
            Editar
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={pending}
            className={SMALL_BUTTON_STYLES}
          >
            {pending ? '…' : 'Eliminar'}
          </button>
        </div>
      </td>
      <td className="whitespace-nowrap px-2 py-2.5">
        <GuestTypeLabel guest={guest} />
      </td>
      <td className="whitespace-nowrap px-2 py-2.5">
        <GuestAssistance guest={guest} />
      </td>
      <td className="break-words px-2 py-2.5">
        <GuestDietary guest={guest} />
      </td>
    </tr>
  )
}

function PhoneTable({
  list,
  onError,
}: {
  list: VisibleConfirmation[]
  onError: (message: string) => void
}) {
  return (
    <table className="w-full table-fixed border-collapse text-[15px] leading-snug xl:hidden">
      <colgroup>
        <col />
        <col className="w-[66px]" />
        <col className="w-[70px]" />
        <col className="w-[30%]" />
      </colgroup>
      <thead className="bg-[#e7ddc9]">
        <tr>
          {['Nombre', 'Tipo', 'Asist.', 'Restricción'].map((title) => (
            <th key={title} scope="col" className="px-2 py-2.5 text-left text-[13px] font-bold">
              {title}
            </th>
          ))}
        </tr>
      </thead>
      {list.map((confirmation) => {
        const detail = groupDetail(confirmation)
        return (
          <tbody key={confirmation.id}>
            <tr>
              <th
                scope="rowgroup"
                colSpan={4}
                className="border-t-2 border-[#14110f] bg-[#efe6d4] px-2 py-1.5 text-left font-normal"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px]">
                    <strong className="font-bold">{peopleLabel(confirmation.totalGuests)}</strong>
                    {detail && ` (${detail})`}
                    <br />
                    {confirmation.dateLabel}
                  </span>
                  <DeleteGroupButton confirmation={confirmation} onError={onError} />
                </div>
              </th>
            </tr>
            {confirmation.guests.map((guest) => (
              <PhoneGuestRow
                key={guest.originalIndex}
                confirmationId={confirmation.id}
                guest={guest}
                onError={onError}
              />
            ))}
            {confirmation.notes && (
              <tr className="border-t border-[#b9ad97]">
                <td colSpan={4} className="whitespace-pre-line break-words px-2 py-2.5 text-[14px]">
                  <strong className="font-bold">Notas:</strong> {confirmation.notes}
                </td>
              </tr>
            )}
          </tbody>
        )
      })}
    </table>
  )
}

function DesktopGuestRow({
  confirmation,
  guest,
  rowIndex,
  rowsCount,
  detail,
  onError,
}: {
  confirmation: VisibleConfirmation
  guest: IndexedGuest
  rowIndex: number
  rowsCount: number
  detail: string
  onError: (message: string) => void
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState<Guest>({
    name: guest.name,
    type: guest.type,
    assistance: guest.assistance,
    dietary: guest.dietary,
  })
  const [pending, startTransition] = useTransition()

  const startEdit = () => {
    setDraft({
      name: guest.name,
      type: guest.type,
      assistance: guest.assistance,
      dietary: guest.dietary,
    })
    setIsEditing(true)
  }

  const handleSave = () => {
    onError('')
    startTransition(async () => {
      try {
        const result = await editGuest(confirmation.id, guest.originalIndex, draft)
        if (!result.ok) {
          onError(result.error)
          return
        }
        setIsEditing(false)
      } catch {
        onError('No pudimos guardar los cambios. Intentá de nuevo.')
      }
    })
  }

  const handleDelete = () => {
    if (!window.confirm(`¿Eliminar a ${guest.name}? No se puede deshacer.`)) return
    onError('')
    startTransition(async () => {
      try {
        const result = await removeGuest(confirmation.id, guest.originalIndex)
        if (!result.ok) onError(result.error)
      } catch {
        onError('No pudimos eliminar al invitado. Intentá de nuevo.')
      }
    })
  }

  return (
    <tr className={rowIndex ? 'border-t border-[#b9ad97]' : undefined}>
      {rowIndex === 0 && (
        <>
          <td rowSpan={rowsCount} className="px-3 py-2.5 align-middle">
            <div>{confirmation.dateLabel}</div>
            {confirmation.totalGuests > 1 && (
              <div className="mt-2">
                <DeleteGroupButton confirmation={confirmation} onError={onError} />
              </div>
            )}
          </td>
          <td rowSpan={rowsCount} className="px-3 py-2.5 align-middle">
            {confirmation.totalGuests}
            {detail && <span className="block text-[13px] text-[#4a443c]">{detail}</span>}
          </td>
        </>
      )}

      {isEditing ? (
        <>
          <td className="px-3 py-2 align-middle">
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className={INLINE_CONTROL_STYLES}
              disabled={pending}
              aria-label="Nombre del invitado"
            />
          </td>
          <td className="px-2 py-2 align-middle">
            <select
              value={draft.type}
              onChange={(e) => setDraft({ ...draft, type: e.target.value as GuestType })}
              className={INLINE_CONTROL_STYLES}
              disabled={pending}
              aria-label="Tipo de invitado"
            >
              <option value="mayor">Mayor</option>
              <option value="menor">Menor</option>
            </select>
          </td>
          <td className="px-2 py-2 align-middle">
            <select
              value={draft.assistance}
              onChange={(e) => setDraft({ ...draft, assistance: e.target.value as AssistanceType })}
              className={INLINE_CONTROL_STYLES}
              disabled={pending}
              aria-label="Asistencia"
            >
              <option value="cena">Cena</option>
              <option value="brindis">Brindis</option>
            </select>
          </td>
          <td className="px-2 py-2 align-middle">
            <select
              value={draft.dietary}
              onChange={(e) => setDraft({ ...draft, dietary: e.target.value })}
              className={INLINE_CONTROL_STYLES}
              disabled={pending}
              aria-label="Restricción alimentaria"
            >
              {DIETARY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </td>
        </>
      ) : (
        <>
          <td data-guest-name className="break-words px-3 py-2.5 align-middle">
            {guest.name}
          </td>
          <td className="px-3 py-2.5 align-middle">
            <GuestTypeLabel guest={guest} />
          </td>
          <td className="px-3 py-2.5 align-middle">
            <GuestAssistance guest={guest} />
          </td>
          <td className="break-words px-3 py-2.5 align-middle">
            <GuestDietary guest={guest} />
          </td>
        </>
      )}

      {rowIndex === 0 && (
        <td
          rowSpan={rowsCount}
          className="whitespace-pre-line break-words border-l border-[#b9ad97] px-3 py-2.5 align-middle"
        >
          {confirmation.notes || <span className="text-[#4a443c]">Sin notas</span>}
        </td>
      )}

      <td className="border-l border-[#b9ad97] px-3 py-2 align-middle">
        <div className="flex items-center gap-1.5">
          {isEditing ? (
            <>
              <button
                type="button"
                onClick={handleSave}
                disabled={pending}
                className={`${SMALL_BUTTON_STYLES} bg-[#14110f] text-[#fffdf8] hover:bg-[#332d28]`}
              >
                {pending ? '…' : 'Guardar'}
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                disabled={pending}
                className={SMALL_BUTTON_STYLES}
              >
                Cancelar
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={startEdit}
                disabled={pending}
                aria-label={`Editar a ${guest.name}`}
                className={SMALL_BUTTON_STYLES}
              >
                Editar
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={pending}
                aria-label={`Eliminar a ${guest.name}`}
                className={SMALL_BUTTON_STYLES}
              >
                {pending ? '…' : 'Eliminar'}
              </button>
            </>
          )}
        </div>
      </td>
    </tr>
  )
}

function DesktopTable({
  list,
  onError,
}: {
  list: VisibleConfirmation[]
  onError: (message: string) => void
}) {
  return (
    <table className="hidden w-full table-fixed border-collapse text-[15px] leading-snug xl:table">
      <colgroup>
        <col className="w-[155px]" />
        <col className="w-[82px]" />
        <col className="w-[20%]" />
        <col className="w-[95px]" />
        <col className="w-[95px]" />
        <col className="w-[18%]" />
        <col />
        <col className="w-[168px]" />
      </colgroup>
      <thead className="bg-[#e7ddc9]">
        <tr>
          {['Fecha', 'Personas', 'Nombre', 'Tipo', 'Asistencia', 'Restricción', 'Notas'].map(
            (title) => (
              <th key={title} scope="col" className="px-3 py-3 text-left text-[13px] font-bold">
                {title}
              </th>
            ),
          )}
          <th scope="col" className="px-3 py-3 text-left text-[13px] font-bold">
            Acción
          </th>
        </tr>
      </thead>
      {list.map((confirmation) => {
        const rows = confirmation.guests.length
        const detail = groupDetail(confirmation)
        return (
          <tbody key={confirmation.id} className="border-t-2 border-[#14110f]">
            {confirmation.guests.map((guest, index) => (
              <DesktopGuestRow
                key={guest.originalIndex}
                confirmation={confirmation}
                guest={guest}
                rowIndex={index}
                rowsCount={rows}
                detail={detail}
                onError={onError}
              />
            ))}
          </tbody>
        )
      })}
    </table>
  )
}

export function GuestPanel({
  confirmations,
  summary,
}: {
  confirmations: PanelConfirmation[]
  summary: {
    people: number
    adults: number
    minors: number
    withRestriction: number
    dinner: number
    toast: number
  }
}) {
  const [filters, setFilters] = useState(NO_FILTERS)
  const [error, setError] = useState('')

  const list = useMemo(
    () => filterConfirmations(confirmations, filters),
    [confirmations, filters],
  )
  const shownPeople = list.reduce((total, item) => total + item.guests.length, 0)
  const isFiltering = Boolean(
    filters.q.trim() || filters.type || filters.dietary || filters.assistance,
  )
  const updateFilter = (field: keyof typeof NO_FILTERS, value: string) =>
    setFilters((current) => ({ ...current, [field]: value }))

  const stats = [
    { label: 'Total', value: summary.people },
    { label: 'Cena', value: summary.dinner },
    { label: 'Brindis', value: summary.toast },
    { label: 'Con restricción', value: summary.withRestriction },
  ]

  return (
    <main className="mx-auto w-full max-w-6xl px-2 py-5 sm:px-6 md:py-8">
      <header className="flex items-start justify-between gap-3 px-1">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.2em]">
            Panel del evento
          </p>
          <h1 className="mt-1 font-serif text-3xl italic md:text-4xl">Los 15 de Ángela</h1>
        </div>
        <form action={logout}>
          <button type="submit" className={BUTTON_STYLES}>
            Salir
          </button>
        </form>
      </header>

      <dl className="mt-5 grid grid-cols-2 gap-2 md:grid-cols-4">
        {stats.map(({ label, value }) => (
          <div
            key={label}
            data-stat
            className="flex flex-col-reverse rounded-lg border-2 border-[#14110f] bg-[#fffdf8] px-3 py-2 text-center"
          >
            <dt className="text-[14px] font-medium">{label}</dt>
            <dd className="font-serif text-3xl">{value}</dd>
          </div>
        ))}
      </dl>

      <section
        aria-label="Filtros"
        className="mt-4 grid gap-3 md:grid-cols-[1fr_auto_auto_auto_auto] md:items-end"
      >
        <div>
          <label htmlFor="filter-q" className="mb-1 block text-[14px] font-semibold">
            Buscar
          </label>
          <input
            id="filter-q"
            type="search"
            value={filters.q}
            onChange={(event) => updateFilter('q', event.target.value)}
            className={CONTROL_STYLES}
          />
        </div>
        <div>
          <label htmlFor="filter-type" className="mb-1 block text-[14px] font-semibold">
            Tipo
          </label>
          <select
            id="filter-type"
            value={filters.type}
            onChange={(event) => updateFilter('type', event.target.value)}
            className={CONTROL_STYLES}
          >
            <option value="">Todos</option>
            <option value="mayor">Mayores</option>
            <option value="menor">Menores</option>
          </select>
        </div>
        <div>
          <label htmlFor="filter-assistance" className="mb-1 block text-[14px] font-semibold">
            Asistencia
          </label>
          <select
            id="filter-assistance"
            value={filters.assistance}
            onChange={(event) => updateFilter('assistance', event.target.value)}
            className={CONTROL_STYLES}
          >
            <option value="">Todas</option>
            <option value="cena">Solo Cena</option>
            <option value="brindis">Solo Brindis</option>
          </select>
        </div>
        <div>
          <label htmlFor="filter-dietary" className="mb-1 block text-[14px] font-semibold">
            Restricción
          </label>
          <select
            id="filter-dietary"
            value={filters.dietary}
            onChange={(event) => updateFilter('dietary', event.target.value)}
            className={CONTROL_STYLES}
          >
            <option value="">Todas</option>
            <option value={ANY_RESTRICTION}>Con alguna restricción</option>
            {DIETARY_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        <a
          href={`/admin/export?${new URLSearchParams(filters)}`}
          className={BUTTON_STYLES}
        >
          Exportar
        </a>
      </section>

      <p aria-live="polite" className="mt-4 px-1 text-[14px]">
        Se muestran {shownPeople} de {summary.people} personas
      </p>

      {error && (
        <p role="alert" data-error className="mt-2 px-1 text-base font-semibold text-[#8f1022]">
          {error}
        </p>
      )}

      {list.length > 0 ? (
        <div className="mt-2 overflow-hidden rounded-lg border-2 border-[#14110f] bg-[#fffdf8]">
          <PhoneTable list={list} onError={setError} />
          <DesktopTable list={list} onError={setError} />
        </div>
      ) : (
        <div className="mt-2 rounded-lg border-2 border-[#14110f] bg-[#fffdf8] px-4 py-8 text-center text-base">
          {isFiltering ? (
            <>
              <p>Ningún invitado coincide con estos filtros.</p>
              <button
                type="button"
                onClick={() => setFilters(NO_FILTERS)}
                className={`${BUTTON_STYLES} mt-3`}
              >
                Limpiar filtros
              </button>
            </>
          ) : (
            <p>Todavía no hay confirmaciones. Cuando un invitado confirme, va a aparecer acá.</p>
          )}
        </div>
      )}
    </main>
  )
}