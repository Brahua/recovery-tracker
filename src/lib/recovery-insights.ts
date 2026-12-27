import type {
  DateRangeWindow,
  PainTrendSummary,
  ReboundSummary,
  SleepPainSummary,
  WeeklyLoadSummary,
} from "@/lib/recovery-calculations";
import {
  calculatePainTrend,
  calculateRecentExerciseFrequency,
  filterSessionsByRange,
  filterSignalsByRange,
  getDateRangeForLastDays,
} from "@/lib/recovery-calculations";
import {
  hasRebound,
  signalPainLabel,
  type DailySignal,
  type DailySignalSource,
} from "@/lib/daily-signals";
import type { RehabSession } from "@/types/recovery";
import { getRecoveryDateKey } from "@/lib/recovery-date";

export interface RecoveryInsightsInput {
  painTrend: PainTrendSummary;
  weeklyLoad: WeeklyLoadSummary;
  rebound: ReboundSummary;
  sleepPain: SleepPainSummary;
}

export interface HighPainDay {
  date: string;
  pain: number;
  source: DailySignalSource;
  /** "Dolor al despertar" / "Dolor al final del día". */
  label: string;
}

export interface MedicalReportSummary {
  windowDays: number;
  dateRange: DateRangeWindow;
  painTrend: PainTrendSummary;
  averagePain?: number;
  highPainDays: HighPainDay[];
  sessionResponseText: string;
  reboundAssociationText: string;
  sleepEnergyText: string;
  /** Undefined when no record in the window has stiffness. */
  stiffnessText?: string;
  noteHighlights: string[];
  appointmentQuestions: string[];
}

function formatSignedValue(value: number | undefined) {
  if (typeof value !== "number") {
    return undefined;
  }

  return value > 0 ? `+${value}` : `${value}`;
}

export function buildPainTrendInsight(summary: PainTrendSummary) {
  if (summary.sampleCount === 0) {
    return "Todavía no hay registros suficientes para leer una tendencia de dolor.";
  }

  if (summary.direction === "DOWN") {
    return `El dolor promedio registrado va bajando en la ventana de ${summary.windowDays} días (${formatSignedValue(summary.delta)}).`;
  }

  if (summary.direction === "UP") {
    return `El dolor promedio registrado va subiendo en la ventana de ${summary.windowDays} días (${formatSignedValue(summary.delta)}).`;
  }

  return `El dolor registrado se mantiene bastante estable en los últimos ${summary.windowDays} días.`;
}

export function buildWeeklyLoadInsight(summary: WeeklyLoadSummary) {
  if (summary.sessionCount === 0) {
    return "Todavía no hay sesiones recientes para resumir la carga semanal.";
  }

  return `Se registraron ${summary.sessionCount} ${summary.sessionCount === 1 ? "sesión" : "sesiones"} con una carga total de ${summary.totalLoad} puntos en ${summary.windowDays} días.`;
}

export function buildReboundInsight(summary: ReboundSummary) {
  if (summary.sessionCount === 0) {
    return "Sin sesiones recientes, todavía no se puede observar rebote post-sesión.";
  }

  if (summary.reboundCount === 0) {
    return `No aparece rebote en los registros asociados a las últimas ${summary.sessionCount} sesiones.`;
  }

  return `El rebote apareció en ${summary.reboundCount} de las últimas ${summary.sessionCount} sesiones registradas.`;
}

export function buildSleepPainInsight(summary: SleepPainSummary) {
  if (summary.relationship === "INSUFFICIENT_DATA") {
    return "Aún no hay suficientes noches para comparar sueño contra dolor.";
  }

  if (summary.relationship === "HIGHER_AFTER_LOW_SLEEP") {
    return `Después de las noches de menos de 6 horas, el dolor fue ${summary.painDelta} punto${summary.painDelta === 1 ? "" : "s"} más alto en promedio.`;
  }

  if (summary.relationship === "LOWER_AFTER_LOW_SLEEP") {
    return `En esta ventana corta, después de las noches de menos de 6 horas el dolor fue ${Math.abs(summary.painDelta ?? 0)} punto${Math.abs(summary.painDelta ?? 0) === 1 ? "" : "s"} más bajo en promedio.`;
  }

  return "Por ahora no se ve una diferencia clara entre sueño corto y dolor.";
}

export function buildWeeklyRecoveryStory(input: RecoveryInsightsInput) {
  return [
    buildPainTrendInsight(input.painTrend),
    buildReboundInsight(input.rebound),
    buildSleepPainInsight(input.sleepPain),
    buildWeeklyLoadInsight(input.weeklyLoad),
  ].join(" ");
}

function average(values: number[]) {
  if (values.length === 0) {
    return undefined;
  }

  return Number((values.reduce((total, value) => total + value, 0) / values.length).toFixed(1));
}

function formatWindowLabel(windowDays: number) {
  return `${windowDays} días`;
}

export function buildSessionResponseReport(
  sessions: RehabSession[],
  windowDays: number,
  referenceDate?: Date | string,
) {
  const range = getDateRangeForLastDays(windowDays, referenceDate);
  const filtered = filterSessionsByRange(sessions, range);

  if (filtered.length === 0) {
    return "Todavía no hay sesiones recientes para resumir la respuesta post-terapia.";
  }

  const betterCount = filtered.filter((session) => session.finalState === "BETTER").length;
  const worseCount = filtered.filter((session) => session.finalState === "WORSE").length;
  const painDeltaAverage = average(
    filtered.map((session) => session.painAfter - session.painBefore),
  );

  return `En ${formatWindowLabel(windowDays)} hubo ${filtered.length} ${filtered.length === 1 ? "sesión" : "sesiones"}; ${betterCount} terminaron mejor y ${worseCount} peor. El cambio promedio entre dolor antes y después fue ${painDeltaAverage ?? "--"} punto${painDeltaAverage === 1 || painDeltaAverage === -1 ? "" : "s"}.`;
}

export function buildReboundAssociationReport(
  sessions: RehabSession[],
  signals: DailySignal[],
  windowDays: number,
  referenceDate?: Date | string,
) {
  const range = getDateRangeForLastDays(windowDays, referenceDate);
  const filteredSessions = filterSessionsByRange(sessions, range);
  // Dates of the sessions each rebound answers to (the day before, for a morning check-in).
  const reboundDates = new Set(
    signals
      .filter(hasRebound)
      .flatMap((signal) => (signal.reboundDate ? [signal.reboundDate] : [])),
  );
  const reboundSessions = filteredSessions.filter((session) =>
    reboundDates.has(getRecoveryDateKey(session.occurredAt)),
  );

  if (reboundSessions.length === 0) {
    return "En esta ventana no hay sesiones claramente asociadas a un rebote.";
  }

  const topExercises = calculateRecentExerciseFrequency(reboundSessions, windowDays, referenceDate)
    .slice(0, 3)
    .map((item) => item.name);

  return `Las sesiones que coincidieron con rebote fueron ${reboundSessions.length}. Los ejercicios que más se repiten en ese grupo son: ${topExercises.join(", ")}.`;
}

export function buildSleepEnergyReport(
  signals: DailySignal[],
  windowDays: number,
  referenceDate?: Date | string,
) {
  const range = getDateRangeForLastDays(windowDays, referenceDate);
  const filtered = filterSignalsByRange(signals, range);

  if (filtered.length === 0) {
    return "Todavía no hay registros suficientes para resumir el sueño.";
  }

  const averageSleep = average(filtered.map((signal) => signal.sleepHours));
  // Energy only exists in older nightly closeouts.
  const averageEnergy = average(
    filtered.flatMap((signal) => (signal.energy === undefined ? [] : [signal.energy])),
  );

  return averageEnergy === undefined
    ? `En ${formatWindowLabel(windowDays)}, el sueño promedio fue ${averageSleep ?? "--"} h.`
    : `En ${formatWindowLabel(windowDays)}, el sueño promedio fue ${averageSleep ?? "--"} h y la energía promedio ${averageEnergy}/5.`;
}

export function buildStiffnessReport(
  signals: DailySignal[],
  windowDays: number,
  referenceDate?: Date | string,
) {
  const range = getDateRangeForLastDays(windowDays, referenceDate);
  const recorded = filterSignalsByRange(signals, range).filter(
    (signal) => signal.stiffnessLevel !== undefined,
  );

  if (recorded.length === 0) {
    return undefined;
  }

  const marked = recorded.filter(
    (signal) => signal.stiffnessLevel === "MODERATE" || signal.stiffnessLevel === "STRONG",
  ).length;
  const total = `${recorded.length} registro${recorded.length === 1 ? "" : "s"}`;

  if (marked === 0) {
    return `No hubo rigidez marcada (bastante o mucha) en ${total} con rigidez registrada.`;
  }

  return `La rigidez fue bastante o mucha en ${marked} de ${total} con rigidez registrada.`;
}

export function buildAppointmentQuestions(summary: MedicalReportSummary) {
  const questions: string[] = [];

  if (summary.painTrend.direction === "UP") {
    questions.push("¿Qué cambios recientes conviene revisar si el dolor va subiendo?");
  }

  if (summary.highPainDays.length > 0) {
    questions.push(
      "¿Hay algo en común en los días con dolor más alto que valga la pena revisar en consulta?",
    );
  }

  if (summary.reboundAssociationText.includes("coincidieron con rebote")) {
    questions.push("¿Estos ejercicios o combinaciones merecen algún ajuste cuando aparece rebote?");
  }

  if (summary.sleepEnergyText.includes("sueño promedio")) {
    questions.push(
      "¿Conviene observar alguna relación entre noches cortas, energía y respuesta del día siguiente?",
    );
  }

  if (questions.length === 0) {
    questions.push(
      "¿Qué variable conviene vigilar mejor en la siguiente semana: dolor, carga, rebote o sueño?",
    );
  }

  return questions.slice(0, 3);
}

export function createMedicalReportSummary(
  sessions: RehabSession[],
  signals: DailySignal[],
  windowDays: number,
  referenceDate?: Date | string,
): MedicalReportSummary {
  const dateRange = getDateRangeForLastDays(windowDays, referenceDate);
  const filteredSignals = filterSignalsByRange(signals, dateRange);
  const painTrend = calculatePainTrend(signals, windowDays, referenceDate);
  const averagePain = average(filteredSignals.map((signal) => signal.pain));
  const highPainDays = filteredSignals
    .filter((signal) => signal.pain >= 6)
    .sort((left, right) => right.pain - left.pain || left.date.localeCompare(right.date))
    .slice(0, 3)
    .map((signal) => ({
      date: signal.date,
      pain: signal.pain,
      source: signal.source,
      label: signalPainLabel(signal.source),
    }));
  const noteHighlights = [
    ...filteredSignals
      .map((signal) => signal.notes)
      .filter((note): note is string => typeof note === "string" && note.trim().length > 0),
    ...filterSessionsByRange(sessions, dateRange)
      .map((session) => session.notes)
      .filter((note): note is string => typeof note === "string" && note.trim().length > 0),
  ].slice(0, 4);

  const summary: MedicalReportSummary = {
    windowDays,
    dateRange,
    painTrend,
    averagePain,
    highPainDays,
    sessionResponseText: buildSessionResponseReport(sessions, windowDays, referenceDate),
    reboundAssociationText: buildReboundAssociationReport(
      sessions,
      filteredSignals,
      windowDays,
      referenceDate,
    ),
    sleepEnergyText: buildSleepEnergyReport(signals, windowDays, referenceDate),
    stiffnessText: buildStiffnessReport(signals, windowDays, referenceDate),
    noteHighlights,
    appointmentQuestions: [],
  };

  summary.appointmentQuestions = buildAppointmentQuestions(summary);
  return summary;
}
