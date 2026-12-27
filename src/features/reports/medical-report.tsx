import Link from "@/components/app-link";

import { ReportActions } from "@/components/report-actions";
import { ReportQuestions } from "@/components/report-questions";
import { conditionSummary, type Condition } from "@/lib/condition";
import { buildPainTrendInsight } from "@/lib/recovery-insights";
import { createReportViewModel } from "@/lib/report-view-model";
import type { SessionGoal } from "@/lib/session-goal";
import { splitGoals } from "@/lib/goals";
import { getRecoveryDateKey } from "@/lib/recovery-date";
import type { RecoveryGoal } from "@/types/goals";
import type { DailySignal } from "@/lib/daily-signals";
import type { RehabSession } from "@/types/recovery";

const shortDateFormatter = new Intl.DateTimeFormat("es-PE", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const longDateFormatter = new Intl.DateTimeFormat("es-PE", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

function formatDate(value: string, style: "short" | "long" = "short") {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return value;
  return (style === "long" ? longDateFormatter : shortDateFormatter).format(date);
}

function formatNumber(value?: number) {
  return typeof value === "number"
    ? new Intl.NumberFormat("es-PE", { maximumFractionDigits: 1 }).format(value).replace(".", ",")
    : "--";
}

function painPolyline(points: Array<{ pain: number }>) {
  const width = 520;
  const height = 100;
  if (points.length === 0) return "";

  const coordinates = points.map((point, index) => {
    const x = points.length === 1 ? width : (index / (points.length - 1)) * width;
    const y = height - Math.min(1, point.pain / 6) * height;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  if (points.length === 1) coordinates.unshift(`0,${coordinates[0]!.split(",")[1]}`);
  return coordinates.join(" ");
}

function ReportCard({
  children,
  number,
  title,
}: {
  children: React.ReactNode;
  number: string;
  title: string;
}) {
  return (
    <article className="rr-report-card">
      <header>
        <span>{number}</span>
        <h2>{title}</h2>
      </header>
      {children}
    </article>
  );
}

interface MedicalReportProps {
  now: string;
  recentSessions: RehabSession[];
  /** Older nightly closeouts and morning check-ins, as one series (lib/daily-signals). */
  signals: DailySignal[];
  windowDays: 7 | 14 | 30;
  /** The injury of the account; shown under the title. */
  condition?: Condition | null;
  /** The patient's goals; the card only shows when there are some. */
  goals?: RecoveryGoal[];
  /** Sessions per day and days per week; adds the weekly adherence line. */
  sessionGoal?: SessionGoal;
}

export function MedicalReport({
  now,
  recentSessions,
  signals,
  windowDays,
  condition,
  goals = [],
  sessionGoal,
}: MedicalReportProps) {
  const report = createReportViewModel(recentSessions, signals, windowDays, now, sessionGoal);
  const { summary } = report;
  const line = painPolyline(summary.painTrend.points);
  const conditionLine = conditionSummary(condition, getRecoveryDateKey(now));
  const { pending: pendingGoals, achieved: achievedGoals } = splitGoals(goals);
  const hasData = report.recordCount > 0 || report.sessionCount > 0;
  const ranges = [
    { days: 30, href: "/reporte", label: "30 días" },
    { days: 14, href: "/reporte?range=14", label: "2 semanas" },
    { days: 7, href: "/reporte?range=7", label: "7 días" },
  ] as const;

  return (
    <div className="rr-report">
      <header className="rr-report-header">
        <div>
          <p className="rr-kicker">
            {formatDate(summary.dateRange.from, "long")} al{" "}
            {formatDate(summary.dateRange.to, "long")}
          </p>
          <h1 className="rr-page-title">Reporte</h1>
          {conditionLine ? <p className="rr-report-condition">{conditionLine}</p> : null}
        </div>
        <span className={`rr-report-status ${hasData ? "" : "is-empty"}`}>
          {hasData ? "Listo" : "Sin datos"}
        </span>
        <nav aria-label="Rango del reporte" className="rr-report-ranges">
          {ranges.map((range) => (
            <Link
              aria-current={windowDays === range.days ? "page" : undefined}
              className={windowDays === range.days ? "is-active" : ""}
              href={range.href}
              key={range.days}
            >
              {range.label}
            </Link>
          ))}
        </nav>
      </header>

      <div className="rr-report-main">
        <section aria-label="Resumen del reporte" className="rr-report-summary">
          <div>
            <span>Dolor medio</span>
            <strong>
              {formatNumber(summary.averagePain)}
              <small>/10</small>
            </strong>
          </div>
          <div>
            <span>Registros</span>
            <strong>
              {report.recordCount}
              <small>/{windowDays} días</small>
            </strong>
          </div>
          <div>
            <span>Sesiones</span>
            <strong>
              {report.sessionCount}
              <small>hechas</small>
            </strong>
          </div>
        </section>

        <section className="rr-report-grid">
          <ReportCard number="01" title="Evolución del dolor">
            {line ? (
              <div className="rr-report-pain-chart">
                <svg
                  aria-label="Evolución del dolor"
                  preserveAspectRatio="none"
                  role="img"
                  viewBox="0 0 520 100"
                >
                  <defs>
                    <linearGradient id="rr-report-pain-area" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0" stopColor="var(--rr-accent)" stopOpacity="0.32" />
                      <stop offset="1" stopColor="var(--rr-accent)" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <polygon fill="url(#rr-report-pain-area)" points={`0,100 ${line} 520,100`} />
                  <polyline fill="none" points={line} />
                </svg>
              </div>
            ) : (
              <p className="rr-report-empty">Aún no hay cierres en este rango.</p>
            )}
            <p className="rr-report-copy">{buildPainTrendInsight(summary.painTrend)}</p>
            <div className="rr-high-pain-days">
              <h3>Días con dolor alto (6 o más)</h3>
              {summary.highPainDays.length > 0 ? (
                summary.highPainDays.map((day) => (
                  <div key={day.date}>
                    <strong>{day.pain}</strong>
                    <span>{formatDate(day.date, "long")}</span>
                    <small>{day.label}</small>
                  </div>
                ))
              ) : (
                <p>No aparecen días de 6/10 o más.</p>
              )}
            </div>
          </ReportCard>

          <ReportCard number="02" title="Respuesta a las sesiones">
            <div className="rr-report-stats">
              <div>
                <strong>
                  {report.improvedSessionCount}/{report.sessionCount}
                </strong>
                <span>terminan mejor que antes</span>
              </div>
              <div>
                <strong>{formatNumber(report.averageSessionPainDelta)}</strong>
                <span>cambio medio de dolor</span>
              </div>
            </div>
            <p className="rr-report-copy">{summary.sessionResponseText}</p>
            {report.adherence ? (
              <p className="rr-report-copy">
                Meta: {report.adherence.goalText} · cumplida {report.adherence.metWeeks} de{" "}
                {report.adherence.weeks} semana{report.adherence.weeks === 1 ? "" : "s"} completa
                {report.adherence.weeks === 1 ? "" : "s"}.
              </p>
            ) : null}
            {report.physioSessionCount > 0 ? (
              <div className="rr-report-treatments">
                <h3>
                  Tratamientos del centro · {report.physioSessionCount}{" "}
                  {report.physioSessionCount === 1 ? "sesión" : "sesiones"} de fisio
                </h3>
                {report.treatments.length > 0 ? (
                  <ul>
                    {report.treatments.map((item) => (
                      <li key={item.key}>
                        <strong>{item.label}</strong>
                        <span>
                          {item.count} {item.count === 1 ? "vez" : "veces"}
                        </span>
                        {item.zones.length > 0 ? <small>{item.zones.join(", ")}</small> : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No se registraron tratamientos en este rango.</p>
                )}
              </div>
            ) : null}
          </ReportCard>

          <ReportCard number="03" title="Rebote y asociaciones">
            <p className="rr-report-copy">{summary.reboundAssociationText}</p>
          </ReportCard>

          <ReportCard
            number="04"
            title={report.averageEnergy === undefined ? "Sueño" : "Sueño y energía"}
          >
            <div className="rr-report-stats">
              <div>
                <strong>{formatNumber(report.averageSleepHours)} h</strong>
                <span>sueño medio</span>
              </div>
              {report.averageEnergy === undefined ? null : (
                <div>
                  <strong>{formatNumber(report.averageEnergy)}/5</strong>
                  <span>energía media al cierre</span>
                </div>
              )}
            </div>
            <p className="rr-report-copy">{summary.sleepEnergyText}</p>
            {summary.stiffnessText ? (
              <p className="rr-report-copy">{summary.stiffnessText}</p>
            ) : null}
          </ReportCard>

          <ReportCard number="05" title="Notas destacadas">
            <div className="rr-report-notes">
              {report.notes.length > 0 ? (
                report.notes.map((note, index) => (
                  <blockquote key={`${note.date}-${index}`}>
                    <p>“{note.text}”</p>
                    <cite>
                      {formatDate(note.date, "long")} · {note.source}
                    </cite>
                  </blockquote>
                ))
              ) : (
                <p className="rr-report-empty">No hay notas destacadas en este rango.</p>
              )}
            </div>
          </ReportCard>

          <ReportCard number="06" title="Preguntas para tu cita">
            <ReportQuestions questions={summary.appointmentQuestions} />
          </ReportCard>

          {goals.length > 0 ? (
            <ReportCard number="07" title="Mis metas">
              <p className="rr-report-copy">
                {pendingGoals.length === 0
                  ? "Todas las metas están logradas."
                  : `Pendientes: ${pendingGoals.map((goal) => goal.title).join(" · ")}.`}
              </p>
              {achievedGoals.length > 0 ? (
                <p className="rr-report-copy">
                  Logradas: {achievedGoals.map((goal) => goal.title).join(" · ")}.
                </p>
              ) : null}
            </ReportCard>
          ) : null}
        </section>
      </div>
      <ReportActions />
    </div>
  );
}
