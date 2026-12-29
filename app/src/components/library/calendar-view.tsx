"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { format, parseISO } from "date-fns"
import {
  BookOpenIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  Columns2Icon,
  FileIcon,
  FilesIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  LightbulbIcon,
  ListChecksIcon,
  ScanSearchIcon,
  WorkflowIcon,
  type LucideIcon,
} from "lucide-react"

import type { ArtifactType } from "@/lib/contract/artifact-schema"
import {
  activitySections,
  breadcrumb,
  buildCalendarActivity,
  cleanTitle,
  dotLevel,
  rowArtifacts,
  type ActivityBundle,
  type ActivityEntry,
  type ActivityKind,
  type CalendarActivity,
} from "@/lib/artifacts/calendar-activity"
import {
  calendarWeeks,
  dayKey,
  gridMonth,
  inScope,
  monthKey,
  parseCalendarScope,
  scopeLabel,
  shiftMonth,
  type CalendarScope,
} from "@/lib/artifacts/calendar-scope"
import type { LibraryRow } from "@/lib/artifacts/library"
import { plural, typeLabel } from "@/components/library/library-parts"

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
const SECTION_LABELS: Record<ActivityKind, string> = { created: "Created", modified: "Modified", published: "Published" }
const TYPE_ICONS: Record<ArtifactType, LucideIcon> = {
  explainer: BookOpenIcon,
  dashboard: LayoutDashboardIcon,
  review: ScanSearchIcon,
  comparison: Columns2Icon,
  report: FileTextIcon,
  plan: ListChecksIcon,
  diagram: WorkflowIcon,
  idea: LightbulbIcon,
}

function toggled<T>(set: ReadonlySet<T>, value: T): Set<T> {
  const next = new Set(set)
  if (!next.delete(value)) next.add(value)
  return next
}

type Href = (project: string, slug: string) => string

interface CalendarViewProps {
  rows: LibraryRow[]
  now: number
  /** Selected period key from the URL; the current month when absent. */
  date?: string
  onDateChange: (date: string | undefined) => void
  href: Href
}

export function CalendarView({ rows, now, date, onDateChange, href }: CalendarViewProps) {
  const thisMonth = monthKey(new Date(now))
  const scope = useMemo(() => parseCalendarScope(date ?? thisMonth) ?? parseCalendarScope(thisMonth)!, [date, thisMonth])
  const [shownMonth, setShownMonth] = useState(() => gridMonth(scope))
  const month = gridMonth(scope, shownMonth)
  if (month !== shownMonth) setShownMonth(month)

  const activity = useMemo(() => buildCalendarActivity(rowArtifacts(rows)), [rows])
  const select = (key: string) => onDateChange(key === thisMonth ? undefined : key)

  return (
    <div className="cal">
      <MonthGrid month={month} scope={scope} activity={activity} today={dayKey(new Date(now))} onSelect={select} />
      <ActivityList scope={scope} month={month} activity={activity} onSelect={select} href={href} />
    </div>
  )
}

function MonthGrid({ month, scope, activity, today, onSelect }: {
  month: string
  scope: CalendarScope
  activity: CalendarActivity
  today: string
  onSelect: (key: string) => void
}) {
  const weeks = useMemo(() => calendarWeeks(month), [month])
  // Selecting the current selection again returns to the whole month.
  const pick = (key: string) => onSelect(key === scope.key ? month : key)
  const title = format(parseISO(`${month}-01`), "MMMM yyyy")
  return (
    <div className="cal-month">
      <div className="cal-head">
        <h2 aria-live="polite">{title}</h2>
        <button type="button" className="cal-nav" aria-label="Previous month" onClick={() => onSelect(shiftMonth(month, -1))}>
          <ChevronLeftIcon aria-hidden />
        </button>
        <button type="button" className="cal-nav cal-today" onClick={() => onSelect(today)}>Today</button>
        <button type="button" className="cal-nav" aria-label="Next month" onClick={() => onSelect(shiftMonth(month, 1))}>
          <ChevronRightIcon aria-hidden />
        </button>
      </div>
      <table className="cal-grid" aria-label={title}>
        <thead>
          <tr>
            <th scope="col"><abbr title="ISO week">Wk</abbr></th>
            {WEEKDAYS.map((day) => <th key={day} scope="col"><abbr title={day}>{day.slice(0, 3)}</abbr></th>)}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week.key} data-selected={scope.key === week.key || undefined}>
              <th scope="row">
                <button type="button" className="cal-week lib-num" data-week={week.key} aria-pressed={scope.key === week.key}
                  aria-label={scopeLabel(parseCalendarScope(week.key)!)} onClick={() => pick(week.key)}>
                  {week.number}
                </button>
              </th>
              {week.days.map((day) => {
                const count = activity.counts.get(day.key) ?? 0
                const level = dotLevel(count, activity.peaks.get(day.month) ?? 0)
                const summary = count > 0 ? plural(count, "artifact") : "no activity"
                return (
                  <td key={day.key}>
                    <button type="button" className="cal-day lib-num" data-day={day.key} data-outside={day.month !== month || undefined}
                      aria-pressed={scope.key === day.key} aria-current={day.key === today ? "date" : undefined}
                      aria-label={`${scopeLabel(parseCalendarScope(day.key)!)}, ${summary}`}
                      title={count > 0 ? summary : undefined} onClick={() => pick(day.key)}>
                      <span>{day.number}</span>
                      <span className="cal-dots" data-level={level} aria-hidden>
                        {Array.from({ length: level }, (_, i) => <i key={i} />)}
                      </span>
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ActivityList({ scope, month, activity, onSelect, href }: {
  scope: CalendarScope
  month: string
  activity: CalendarActivity
  onSelect: (key: string) => void
  href: Href
}) {
  const [closedSections, setClosedSections] = useState<ReadonlySet<ActivityKind>>(new Set())
  const [openBundles, setOpenBundles] = useState<ReadonlySet<string>>(new Set())
  const sections = useMemo(() => activitySections(activity.entries, scope), [activity, scope])
  const total = useMemo(
    () => new Set(activity.entries.filter((entry) => inScope(entry.day, scope)).map((entry) => entry.key)).size,
    [activity, scope],
  )
  const latest = activity.entries[0]
  return (
    <section className="min-w-0" aria-labelledby="cal-list-heading">
      <div className="cal-list-head">
        <h2 id="cal-list-heading" aria-live="polite">{scopeLabel(scope)}</h2>
        {total > 0 && <span className="lib-label lib-num">{plural(total, "artifact")}</span>}
        {scope.kind !== "month" && (
          <button type="button" className="lib-link ml-auto text-[0.8125rem]" onClick={() => onSelect(month)}>Show the whole month</button>
        )}
      </div>

      {sections.length === 0 && (
        <div className="py-8">
          <p className="font-serif text-xl text-ink">Nothing dated in this {scope.kind}</p>
          {latest && !inScope(latest.day, scope) && (
            <p className="mt-2 text-sm text-ink-muted">
              The latest activity was on{" "}
              <button type="button" className="lib-link" onClick={() => onSelect(latest.day)}>{format(parseISO(latest.day), "d MMMM yyyy")}</button>.
            </p>
          )}
        </div>
      )}

      {sections.map((section) => {
        const open = !closedSections.has(section.kind)
        const listId = `cal-section-${section.kind}`
        return (
          <section key={section.kind} className="cal-section" data-section={section.kind}>
            <h3>
              <button type="button" className="cal-section-toggle" aria-expanded={open} aria-controls={listId}
                onClick={() => setClosedSections((set) => toggled(set, section.kind))}>
                <ChevronDownIcon className="chev" aria-hidden />
                {SECTION_LABELS[section.kind]}
                <span className="lib-num">{section.count}</span>
              </button>
            </h3>
            <ul id={listId} hidden={!open}>
              {section.bundles.map((bundle) => {
                const key = `${section.kind}:${bundle.key}`
                return (
                  <li key={key}>
                    {bundle.entries.length === 1
                      ? <EntryRow entry={bundle.lead} scope={scope} href={href} />
                      : <BundleRow id={`cal-${key}`.replace(/[^a-z0-9]+/gi, "-")} bundle={bundle} scope={scope} href={href}
                          open={openBundles.has(key)} onToggle={() => setOpenBundles((set) => toggled(set, key))} />}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}

      {activity.undated > 0 && (
        <p className="mt-6 text-[0.8125rem] text-ink-muted">
          {plural(activity.undated, "artifact")} without a recorded date {activity.undated === 1 ? "is" : "are"} only in the list view.
        </p>
      )}
    </section>
  )
}

function entryTime(entry: ActivityEntry, scope: CalendarScope): string {
  if (scope.kind !== "day") return format(entry.at, "d MMM")
  return entry.hasTime ? format(entry.at, "HH:mm") : "All day"
}

function EntryRow({ entry, scope, href }: { entry: ActivityEntry; scope: CalendarScope; href: Href }) {
  const a = entry.artifact
  const Icon = a.artifactType ? TYPE_ICONS[a.artifactType] : FileIcon
  return (
    <Link href={href(a.project, a.slug)} className="cal-row" title={`${a.project}/${a.slug}`} data-calendar-row>
      <time className="lib-num" dateTime={entry.hasTime ? new Date(entry.at).toISOString() : entry.day}>{entryTime(entry, scope)}</time>
      <Icon aria-hidden />
      <span className="min-w-0">
        <span className="t">{cleanTitle(a)}</span>
        <span className="m">{breadcrumb(a.project).join(" › ")} · {typeLabel(a.artifactType)}</span>
      </span>
    </Link>
  )
}

function BundleRow({ id, bundle, scope, href, open, onToggle }: {
  id: string
  bundle: ActivityBundle
  scope: CalendarScope
  href: Href
  open: boolean
  onToggle: () => void
}) {
  const crumbs = breadcrumb(bundle.project).filter((crumb) => crumb !== bundle.title)
  return (
    <div className="cal-bundle">
      <button type="button" className="cal-row" aria-expanded={open} aria-controls={id} onClick={onToggle} data-calendar-bundle={bundle.key}>
        <span className="time lib-num">{entryTime(bundle.entries[0], scope)}</span>
        <FilesIcon aria-hidden />
        <span className="min-w-0">
          <span className="t">{bundle.title}</span>
          <span className="m">{[...crumbs, `${cleanTitle(bundle.lead.artifact)} and ${bundle.entries.length - 1} more`].join(" › ")}</span>
        </span>
        <span className="n lib-num">{bundle.entries.length}<ChevronDownIcon className="chev" aria-hidden /></span>
      </button>
      <ul id={id} hidden={!open}>
        {bundle.entries.map((entry) => <li key={entry.key}><EntryRow entry={entry} scope={scope} href={href} /></li>)}
      </ul>
    </div>
  )
}
