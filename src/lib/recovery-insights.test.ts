import { describe, expect, it } from "vitest";
import { toDailySignals } from "@/lib/daily-signals";

import {
  buildAppointmentQuestions,
  buildReboundAssociationReport,
  buildSessionResponseReport,
  buildSleepEnergyReport,
  buildStiffnessReport,
  createMedicalReportSummary,
} from "@/lib/recovery-insights";
import type { NightlyCloseout, RehabSession } from "@/types/recovery";

const sessions: RehabSession[] = [
  {
    id: "session-1",
    occurredAt: "2026-07-08T18:00:00.000Z",
    sessionType: "HOME",
    painBefore: 5,
    painAfter: 4,
    perceivedLoad: 3,
    exercises: [
      { name: "Step-up", sets: [] },
      { name: "TKE", sets: [] },
    ],
    finalState: "BETTER",
    treatments: [],
    notes: "La rodilla respondió mejor de lo esperado.",
    createdAt: "2026-07-08T18:10:00.000Z",
    updatedAt: "2026-07-08T18:10:00.000Z",
  },
  {
    id: "session-2",
    occurredAt: "2026-07-10T18:00:00.000Z",
    sessionType: "PHYSIOTHERAPY",
    painBefore: 4,
    painAfter: 5,
    perceivedLoad: 4,
    exercises: [{ name: "Step-up", sets: [] }],
    finalState: "WORSE",
    treatments: [],
    createdAt: "2026-07-10T18:10:00.000Z",
    updatedAt: "2026-07-10T18:10:00.000Z",
  },
];

const closeouts: NightlyCloseout[] = [
  {
    id: "closeout-1",
    date: "2026-07-08",
    endOfDayPain: 6,
    energy: 2,
    sleepHours: 5,
    sleepQuality: 2,
    reboundPainLevel: "MODERATE",
    notes: "Dolor alto al final del día.",
    createdAt: "2026-07-08T23:00:00.000Z",
    updatedAt: "2026-07-08T23:00:00.000Z",
  },
  {
    id: "closeout-2",
    date: "2026-07-10",
    endOfDayPain: 4,
    energy: 4,
    sleepHours: 7.5,
    sleepQuality: 4,
    reboundPainLevel: "NONE",
    createdAt: "2026-07-10T23:00:00.000Z",
    updatedAt: "2026-07-10T23:00:00.000Z",
  },
];

describe("medical report insights", () => {
  it("builds a session response summary without advice", () => {
    const text = buildSessionResponseReport(sessions, 7, "2026-07-10T12:00:00.000Z");

    expect(text).toContain("2 sesiones");
    expect(text).toContain("1 terminaron mejor");
  });

  it("detects rebound-related exercise repetition", () => {
    const text = buildReboundAssociationReport(
      sessions,
      toDailySignals(closeouts),
      7,
      "2026-07-10T12:00:00.000Z",
    );

    expect(text).toContain("coincidieron con rebote");
    expect(text).toContain("Step-up");
  });

  it("summarizes sleep and energy conservatively", () => {
    const text = buildSleepEnergyReport(toDailySignals(closeouts), 7, "2026-07-10T12:00:00.000Z");

    expect(text).toContain("sueño promedio");
    expect(text).toContain("energía promedio");
  });

  it("summarizes stiffness only from closeouts that recorded it", () => {
    expect(
      buildStiffnessReport(toDailySignals(closeouts), 7, "2026-07-10T12:00:00.000Z"),
    ).toBeUndefined();

    const withStiffness: NightlyCloseout[] = [
      { ...closeouts[0]!, stiffnessLevel: "STRONG" },
      { ...closeouts[1]!, stiffnessLevel: "MILD" },
    ];
    expect(buildStiffnessReport(toDailySignals(withStiffness), 7, "2026-07-10T12:00:00.000Z")).toBe(
      "La rigidez fue bastante o mucha en 1 de 2 registros con rigidez registrada.",
    );
    expect(
      buildStiffnessReport(
        toDailySignals([{ ...closeouts[1]!, stiffnessLevel: "NONE" }]),
        7,
        "2026-07-10T12:00:00.000Z",
      ),
    ).toBe("No hubo rigidez marcada (bastante o mucha) en 1 registro con rigidez registrada.");
  });

  it("creates a medical report summary with questions and notes", () => {
    const summary = createMedicalReportSummary(
      sessions,
      toDailySignals(closeouts),
      7,
      "2026-07-10T12:00:00.000Z",
    );

    expect(summary.highPainDays).toEqual([
      { date: "2026-07-08", pain: 6, source: "closeout", label: "Dolor al final del día" },
    ]);
    expect(summary.noteHighlights[0]).toContain("Dolor alto");
    expect(summary.appointmentQuestions.length).toBeGreaterThan(0);
  });

  it("adds targeted appointment questions when the report shows rising pain and rebound patterns", () => {
    const questions = buildAppointmentQuestions({
      windowDays: 7,
      dateRange: { from: "2026-07-04", to: "2026-07-10" },
      painTrend: {
        windowDays: 7,
        sampleCount: 3,
        averagePain: 6,
        startAverage: 4.5,
        endAverage: 6.5,
        delta: 2,
        direction: "UP",
        points: [
          { date: "2026-07-08", pain: 5 },
          { date: "2026-07-09", pain: 6 },
          { date: "2026-07-10", pain: 7 },
        ],
      },
      averagePain: 6,
      highPainDays: [
        { date: "2026-07-10", pain: 7, source: "closeout", label: "Dolor al final del día" },
      ],
      sessionResponseText: "En 7 días hubo 2 sesiones.",
      reboundAssociationText:
        "Las sesiones que coincidieron con rebote fueron 1. Los ejercicios que más se repiten en ese grupo son: Step-up.",
      sleepEnergyText: "En 7 días, el sueño promedio fue 6 h y la energía promedio 3/5.",
      noteHighlights: [],
      appointmentQuestions: [],
    });

    expect(questions).toContain("¿Qué cambios recientes conviene revisar si el dolor va subiendo?");
    expect(questions).toContain(
      "¿Estos ejercicios o combinaciones merecen algún ajuste cuando aparece rebote?",
    );
  });
});
