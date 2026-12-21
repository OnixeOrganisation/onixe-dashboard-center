"use client";

import * as React from "react";

import { useCalendarController } from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import listPlugin from "@fullcalendar/react/list";
import multiMonthPlugin from "@fullcalendar/react/multimonth";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import { differenceInCalendarDays, endOfMonth, format, startOfMonth } from "date-fns";
import {
  Activity,
  CalendarDays,
  Calendar as CalendarIcon,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

import { EventCalendarViews } from "@/components/calendar/event-calendar-views";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/lib/i18n/i18n-context";

import { fetchCampuses } from "../../campuses/_components/campuses.api";
import { fetchCohorts } from "../../cohorts/_components/cohorts.api";
import type { CohortItem } from "../../cohorts/_components/data";
import {
  type CalendarEventItem,
  type CalendarEventStatus,
  type CalendarEventType,
  type CalendarKpis,
  createCalendarEventApi,
  deleteCalendarEventApi,
  fetchCalendarEvents,
  fetchCalendarKpis,
  updateCalendarEventApi,
} from "./calendar.api";

const views = [
  { key: "dayGridMonth", labelKey: "calendarUi.viewMonth" },
  { key: "timeGridWeek", labelKey: "calendarUi.viewWeek" },
  { key: "timeGridDay", labelKey: "calendarUi.viewDay" },
];

const plugins = [dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin, multiMonthPlugin];

const TYPE_LABELS: Record<CalendarEventType, string> = {
  personal: "Personnel",
  center: "Centre de formation",
  cohort: "Cohorte",
};

const TYPE_COLORS: Record<CalendarEventType, string> = {
  personal: "#6366f1",
  center: "#0ea5e9",
  cohort: "#10b981",
};

export function Calendar() {
  const { t, locale } = useTranslation();
  const controller = useCalendarController();
  const [events, setEvents] = React.useState<CalendarEventItem[]>([]);
  const [kpis, setKpis] = React.useState<CalendarKpis>({ inProgress: 0, thisWeek: 0, thisMonth: 0, total: 0 });
  const [cohorts, setCohorts] = React.useState<CohortItem[]>([]);
  const [rooms, setRooms] = React.useState<Array<{ id: string; label: string }>>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  const [typeFilter, setTypeFilter] = React.useState<"all" | CalendarEventType>("all");
  const [cohortFilter, setCohortFilter] = React.useState<string>("all");

  const [dateInfo, setDateInfo] = React.useState(() => {
    const now = new Date();
    return {
      title: format(now, "MMMM yyyy"),
      days: differenceInCalendarDays(endOfMonth(now), startOfMonth(now)) + 1,
    };
  });

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingEvent, setEditingEvent] = React.useState<CalendarEventItem | null>(null);
  const [form, setForm] = React.useState<{
    type: CalendarEventType;
    title: string;
    description: string;
    date: string;
    startTime: string;
    endTime: string;
    cohortId: string;
    location: string;
    meetingUrl: string;
    status: CalendarEventStatus;
  }>({
    type: "center",
    title: "",
    description: "",
    date: new Date().toISOString().slice(0, 10),
    startTime: "09:00",
    endTime: "11:00",
    cohortId: "",
    location: "",
    meetingUrl: "",
    status: "Scheduled",
  });

  const loadData = React.useCallback(async () => {
    try {
      const [evts, kpiData, cohList, campuses] = await Promise.all([
        fetchCalendarEvents({
          type: typeFilter === "all" ? undefined : typeFilter,
          cohortId: cohortFilter === "all" ? undefined : cohortFilter,
        }),
        fetchCalendarKpis().catch(() => ({ inProgress: 0, thisWeek: 0, thisMonth: 0, total: 0 })),
        fetchCohorts().catch(() => []),
        fetchCampuses().catch(() => []),
      ]);
      setEvents(Array.isArray(evts) ? evts : []);
      setKpis(kpiData);
      setCohorts(Array.isArray(cohList) ? cohList : []);

      const roomOpts: Array<{ id: string; label: string }> = [];
      for (const c of Array.isArray(campuses) ? campuses : []) {
        for (const r of c.classrooms ?? []) {
          roomOpts.push({ id: r.id, label: `${r.name} (${r.capacity} places)` });
        }
      }
      setRooms(roomOpts);
    } catch (err) {
      toast.error("Impossible de charger le calendrier", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsLoading(false);
    }
  }, [typeFilter, cohortFilter]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingEvent(null);
    setForm({
      type: "center",
      title: "",
      description: "",
      date: new Date().toISOString().slice(0, 10),
      startTime: "09:00",
      endTime: "11:00",
      cohortId: "",
      location: "",
      meetingUrl: "",
      status: "Scheduled",
    });
    setModalOpen(true);
  };

  const openEditModal = (evt: CalendarEventItem) => {
    setEditingEvent(evt);
    setForm({
      type: evt.type,
      title: evt.title,
      description: evt.description ?? "",
      date: evt.startAt.slice(0, 10),
      startTime: evt.startAt.length >= 16 ? evt.startAt.slice(11, 16) : "09:00",
      endTime: evt.endAt.length >= 16 ? evt.endAt.slice(11, 16) : "11:00",
      cohortId: evt.cohortId ?? "",
      location: evt.location ?? "",
      meetingUrl: evt.meetingUrl ?? "",
      status: evt.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (form.type === "cohort" && !form.cohortId) {
      toast.error("Veuillez sélectionner une cohorte pour cet événement.");
      return;
    }

    const startAt = `${form.date}T${form.startTime}:00`;
    const endAt = `${form.date}T${form.endTime}:00`;

    try {
      if (editingEvent) {
        await updateCalendarEventApi(editingEvent.id, {
          type: form.type,
          title: form.title.trim(),
          description: form.description.trim() || undefined,
          startAt,
          endAt,
          cohortId: form.type === "cohort" ? form.cohortId : undefined,
          location: form.location.trim() || undefined,
          meetingUrl: form.meetingUrl.trim() || undefined,
          status: form.status,
        });
        toast.success("Événement mis à jour");
      } else {
        await createCalendarEventApi({
          type: form.type,
          title: form.title.trim(),
          description: form.description.trim() || undefined,
          startAt,
          endAt,
          cohortId: form.type === "cohort" ? form.cohortId : undefined,
          location: form.location.trim() || undefined,
          meetingUrl: form.meetingUrl.trim() || undefined,
          status: form.status,
        });
        toast.success("Événement créé");
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDelete = async () => {
    if (!editingEvent) return;
    try {
      await deleteCalendarEventApi(editingEvent.id);
      toast.success("Événement supprimé");
      setModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  const calendarEvents = React.useMemo(
    () =>
      events.map((evt) => ({
        id: evt.id,
        title: evt.source === "work_session" ? `[Session] ${evt.title}` : evt.title,
        start: evt.startAt,
        end: evt.endAt,
        allDay: evt.allDay,
        backgroundColor: TYPE_COLORS[evt.type],
        borderColor: TYPE_COLORS[evt.type],
        extendedProps: { raw: evt },
      })),
    [events],
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl tracking-tight">{t("calendarUi.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("calendarUi.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void loadData()} className="gap-1.5">
            <RefreshCw className="size-3.5" />
            {t("shared.refresh")}
          </Button>
          <Button size="sm" onClick={openCreateModal} className="gap-1.5">
            <Plus className="size-4" />
            {t("calendarUi.addEvent")}
          </Button>
        </div>
      </div>

      {/* 4 KPI Cards in requested order: En cours -> Cette semaine -> Ce mois -> Total créés */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("calendarUi.kpiInProgress")}
            </CardTitle>
            <Activity className="size-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{kpis.inProgress}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("calendarUi.kpiThisWeek")}
            </CardTitle>
            <CalendarDays className="size-4 text-sky-500" />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{kpis.thisWeek}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("calendarUi.kpiThisMonth")}
            </CardTitle>
            <CalendarRange className="size-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{kpis.thisMonth}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
              {t("calendarUi.kpiTotal")}
            </CardTitle>
            <Layers className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{kpis.total}</div>
          </CardContent>
        </Card>
      </div>

      {/* Calendar Container */}
      <div className="flex flex-col overflow-hidden rounded-md border">
        <div className="flex flex-col gap-4 border-b bg-sidebar p-4 text-sidebar-foreground lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 shrink-0 flex-col gap-1">
            <div className="font-medium text-lg leading-none">{dateInfo.title}</div>
            <p className="text-muted-foreground text-sm">
              {dateInfo.days} {t("calendarUi.daysLabel")} | {events.length} {t("calendarUi.eventsShown")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as "all" | CalendarEventType)}>
              <SelectTrigger className="w-full sm:w-48">
                <CalendarIcon className="mr-1.5 size-4" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectGroup>
                  <SelectItem value="all">{t("calendarUi.allEvents")}</SelectItem>
                  <SelectItem value="personal">{t("calendarUi.typePersonal")}</SelectItem>
                  <SelectItem value="center">{t("calendarUi.typeCenter")}</SelectItem>
                  <SelectItem value="cohort">{t("calendarUi.typeCohort")}</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select value={cohortFilter} onValueChange={setCohortFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder={t("calendarUi.allCohorts")} />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectGroup>
                  <SelectItem value="all">{t("calendarUi.allCohorts")}</SelectItem>
                  {cohorts.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.code} — {c.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            <ButtonGroup>
              <Button size="icon" variant="outline" onClick={() => controller.prev()}>
                <ChevronLeft />
              </Button>
              <Button variant="outline" onClick={() => controller.today()}>
                {t("calendarUi.today")}
              </Button>
              <Button size="icon" variant="outline" onClick={() => controller.next()}>
                <ChevronRight />
              </Button>
            </ButtonGroup>

            <Select value={controller.view?.type ?? views[0].key} onValueChange={(v) => controller.changeView(v)}>
              <SelectTrigger className="w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectGroup>
                  {views.map((v) => (
                    <SelectItem key={v.key} value={v.key}>
                      {t(v.labelKey)}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <div className="flex h-64 items-center justify-center gap-2 text-muted-foreground text-sm">
            <Loader2 className="size-4 animate-spin" />
            Chargement du calendrier...
          </div>
        ) : (
          <EventCalendarViews
            controller={controller}
            initialView={views[0].key}
            plugins={[...plugins]}
            locale={locale}
            popoverCloseContent={() => <XIcon className="size-5 text-muted-foreground group-hover:text-foreground" />}
            events={calendarEvents}
            nowIndicator
            eventClick={(info) => {
              const raw = info.event.extendedProps?.raw as CalendarEventItem | undefined;
              if (raw) openEditModal(raw);
            }}
            datesSet={(info) => {
              setDateInfo({
                title: info.view.title,
                days: differenceInCalendarDays(info.view.currentEnd, info.view.currentStart),
              });
            }}
          />
        )}
      </div>

      {/* Event list quick access */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {t("calendarUi.eventsListTitle")} ({events.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {events.length === 0 ? (
            <div className="py-6 text-center text-muted-foreground text-xs">{t("calendarUi.emptyEvents")}</div>
          ) : (
            events.map((evt) => (
              <div
                key={evt.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-xs hover:bg-muted/30"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{evt.title}</span>
                    <Badge
                      variant="outline"
                      style={{ borderColor: TYPE_COLORS[evt.type], color: TYPE_COLORS[evt.type] }}
                    >
                      {TYPE_LABELS[evt.type]}
                    </Badge>
                    {evt.source === "work_session" && <Badge variant="secondary">Session de travail</Badge>}
                  </div>
                  <div className="text-muted-foreground">
                    {evt.startAt.replace("T", " ").slice(0, 16)} — {evt.endAt.replace("T", " ").slice(11, 16)}
                    {evt.location ? ` | ${evt.location}` : ""}
                  </div>
                </div>
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => openEditModal(evt)}>
                  {t("shared.edit")}
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-[540px]">
          <form onSubmit={(e) => void handleSave(e)}>
            <DialogHeader>
              <DialogTitle>
                {editingEvent ? t("calendarUi.modalEditTitle") : t("calendarUi.modalCreateTitle")}
              </DialogTitle>
              <DialogDescription>
                {editingEvent?.source === "work_session"
                  ? t("calendarUi.modalWorkSessionDesc")
                  : t("calendarUi.modalCreateDesc")}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="evt-type">Type *</Label>
                  <Select
                    value={form.type}
                    onValueChange={(v) => setForm((p) => ({ ...p, type: v as CalendarEventType }))}
                    disabled={editingEvent?.source === "work_session"}
                  >
                    <SelectTrigger id="evt-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="personal">Personnel</SelectItem>
                      <SelectItem value="center">Centre de formation</SelectItem>
                      <SelectItem value="cohort">Cohorte</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="evt-status">Statut</Label>
                  <Select
                    value={form.status}
                    onValueChange={(v) => setForm((p) => ({ ...p, status: v as CalendarEventStatus }))}
                  >
                    <SelectTrigger id="evt-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Scheduled">Planifié</SelectItem>
                      <SelectItem value="In Progress">En cours</SelectItem>
                      <SelectItem value="Completed">Terminé</SelectItem>
                      <SelectItem value="Cancelled">Annulé</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {form.type === "cohort" && (
                <div className="space-y-1.5">
                  <Label htmlFor="evt-cohort">Cohorte *</Label>
                  <Select value={form.cohortId} onValueChange={(v) => setForm((p) => ({ ...p, cohortId: v }))}>
                    <SelectTrigger id="evt-cohort">
                      <SelectValue placeholder="Sélectionner une cohorte" />
                    </SelectTrigger>
                    <SelectContent>
                      {cohorts.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.code} — {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="evt-title">Titre *</Label>
                <Input
                  id="evt-title"
                  placeholder="ex: Journée portes ouvertes"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="evt-date">Date *</Label>
                  <Input
                    id="evt-date"
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="evt-start">Début *</Label>
                  <Input
                    id="evt-start"
                    type="time"
                    value={form.startTime}
                    onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="evt-end">Fin *</Label>
                  <Input
                    id="evt-end"
                    type="time"
                    value={form.endTime}
                    onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="evt-loc">Salle / Lieu</Label>
                  {rooms.length > 0 ? (
                    <Select value={form.location} onValueChange={(v) => setForm((p) => ({ ...p, location: v }))}>
                      <SelectTrigger id="evt-loc">
                        <SelectValue placeholder="Sélectionner une salle" />
                      </SelectTrigger>
                      <SelectContent>
                        {rooms.map((r) => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      id="evt-loc"
                      placeholder="ex: Hall principal"
                      value={form.location}
                      onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                    />
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="evt-meet">Lien visio (optionnel)</Label>
                  <Input
                    id="evt-meet"
                    type="url"
                    placeholder="https://meet.google.com/..."
                    value={form.meetingUrl}
                    onChange={(e) => setForm((p) => ({ ...p, meetingUrl: e.target.value }))}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="evt-desc">Description</Label>
                <Textarea
                  id="evt-desc"
                  rows={2}
                  placeholder="Détails de l'événement..."
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter className="flex items-center justify-between gap-2 sm:justify-between">
              {editingEvent ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => void handleDelete()}
                >
                  <Trash2 className="size-3.5" />
                  {t("shared.delete")}
                </Button>
              ) : (
                <div />
              )}
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  {t("shared.cancel")}
                </Button>
                <Button type="submit">{editingEvent ? t("shared.save") : t("shared.create")}</Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
