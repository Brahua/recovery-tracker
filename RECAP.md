# Recap — Recovery Ritual (`recovery-tracker`)

> Resumen rápido del proyecto: de qué va, cómo está construido, en qué fase está y cómo empezar a desarrollar.
> Última actualización: 2026-11-16. Para el detalle, seguir los enlaces a `README.md`, `docs/` y `tasks/`.

## 1. Qué es

App en español, pensada primero para el celular, para llevar el control de una rehabilitación (de cualquier zona del cuerpo; empezó con una cirugía de rodilla). Una cuenta sigue una lesión activa. Tiene cuatro flujos principales:

- **Registrar sesión:** lo que se anota al salir de terapia; en Fisio guiada, también los tratamientos del centro (agentes físicos, terapia manual, punción, vendaje) y las indicaciones del fisio. El día se completa con la **meta de sesiones** de la cuenta (N al día, D días por semana).
- **¿Cómo amaneciste?:** registro opcional al despertar (sueño de anoche, dolor, rigidez y rebote de la sesión de ayer). Reemplazó al cierre nocturno el 2026-11-16; los cierres viejos se conservan.
- **Historial:** todo lo registrado, día a día; desde ahí se corrige o elimina una sesión, una mañana o un cierre viejo.
- **Insights:** tendencias de dolor, carga, sueño y ejercicios.
- **Reporte:** un resumen para llevar a la cita con el médico o el fisio.

Brief original: `recovery_tracker_app_brief.md`. Visión del producto: `docs/ideas/recovery-ritual.md`.

## 2. Tecnologías

| Capa | Tecnología |
|---|---|
| Framework | **Next.js 16.2.10** (App Router, carpeta `src/`, Server Actions, `proxy.ts` en lugar de `middleware.ts`) |
| UI | React 19.2, Tailwind CSS 4 |
| Validación | Zod 4 |
| Backend y datos | **Supabase** (Postgres con RLS, Auth solo con Google OAuth; login anónimo solo en el Supabase local de los tests), usando `@supabase/ssr` directamente, sin API propia |
| Tests | Vitest (tests unitarios), Playwright (E2E: CI corre todas las specs de `tests/e2e`, incluido axe de accesibilidad) |
| CI/CD | GitHub Actions → Supabase + Vercel (trunk-based, igual que `brahua-os`) |
| Hosting | Vercel: `brahua-lab/recovery-tracker`, en **https://recovery.brahua.com** |
| Node | 24 (`.nvmrc`) |

⚠️ `AGENTS.md` pide leer `node_modules/next/dist/docs/` antes de tocar rutas, formularios o Server Actions, porque Next 16 cambia varias APIs.

## 3. Cómo está construido

```
src/
  app/            Rutas: / (Hoy o landing), /registrar, /historial, /insights, /reporte, /ejercicios, /auth/*
  features/       UI por dominio: check-in (post-therapy, nightly-closeout, test-auth), history, today, dashboard, reports
  components/     Shell, landing, estados de éxito, editor de ejercicios, slider de dolor
  design-system/  CSS global: tokens --rr-*, base, componentes y un archivo por pantalla (ver su README)
  lib/            Lógica pura con tests: view-models, cálculos, insights, fechas (America/Lima), validación Zod, clientes Supabase
  data/           recovery-log-repository.ts (acceso a la BD) + mappers
  types/          Tipos del dominio
supabase/migrations/   Migraciones: esquema base, series de ejercicios e historial, permisos de API, catálogo de ejercicios, rutinas, recordatorios, tratamientos del centro y edición de sesiones
proxy.ts          Refresca la sesión de Supabase en cada request
```

**Patrón:** el componente de servidor pide los datos al repositorio, un *view-model* puro (con tests) los prepara y el componente los muestra. Los formularios usan Server Actions con `useActionState`, y el servidor vuelve a validar todo.

**Decisiones documentadas (ADR):** `docs/decisions/ADR-001` (Supabase directo), `ADR-002` (Google login), `ADR-003` (las series se guardan agregando datos, sin reemplazar los anteriores) y `ADR-004` (staging pasa a ser producción, flujo trunk-based).

### Reglas que no hay que romper

Vienen de `docs/archive/handoffs/session-handoff-2026-07-17.md`:

- Se permiten varias sesiones por día. Solo puede haber **un registro de la mañana (y un cierre viejo) por usuario y fecha**, y la base de datos también lo impide.
- No se aceptan mañanas ni cierres con fecha futura.
- El rebote de una mañana responde a las sesiones del día anterior: Insights y Reporte leen cierres y mañanas con `src/lib/daily-signals.ts`, nunca por separado.
- El "día" se calcula en `America/Lima`, pero los timestamps se guardan en UTC.
- Historial solo muestra datos (y lleva a editarlos). Las interpretaciones van en Insights y Reporte.
- Editar una sesión la reemplaza entera en una transacción (`update_rehab_session`); un ejercicio que no se toca conserva su nombre histórico.
- Las horas del formulario son de Lima: el servidor corre en UTC, así que se convierten con `parseRecoveryDateTimeLocal` / `toRecoveryDateTimeLocal`.
- Las lecturas se hacen por lotes, nunca una consulta por registro (N+1).
- Un archivo con `"use server"` solo puede exportar funciones async.

## 4. En qué fase está

- **Terminado:** el MVP, el rediseño con Claude Design (8 pantallas), el historial, las series individuales, los registros con fecha anterior, el CI/CD, el catálogo de ejercicios (`/ejercicios`), las rutinas, el feedback global de carga, el design system CSS (`src/design-system/`), la app instalable (PWA con pantalla offline), `/ajustes` (nombre, instalación y recordatorios) los recordatorios push programados con `pg_cron` los tratamientos del centro en Fisio guiada (registro, Historial, Hoy, Insights y Reporte; `docs/specs/physio-treatments-spec.md`) y la edición o eliminación de sesiones y cierres pasados (`docs/specs/edit-past-records-spec.md`).
- **Última verificación documentada (2026-10-02):** CI en verde en `main` (lint, typecheck, unitarios, E2E críticos con axe) y deploy a producción correcto.
- **Fase actual:** la validación de uso real se cerró (2026-10-01) y de ella salieron las features ya entregadas. La app de rehabilitación en general (lesión activa, rigidez, tipos de sesión y metas) se entregó el 2026-10-02. El modo demo público (botón en la landing, tres pacientes de ejemplo; `docs/specs/demo-mode-spec.md`) se entregó el 2026-10-03. El registro de la mañana y la meta de sesiones (`docs/specs/morning-checkin-and-daily-goal-spec.md`) se entregaron el 2026-11-16. **No hay una próxima feature elegida**; el portal para fisios tendrá su propia spec.
- **Linear:** hitos y tareas en el proyecto "Recovery Tracker"; el mapa está en `docs/linear.json` y se actualiza con la skill `linear-sync`.
- **Backlog:** todo lo pendiente (producto, diseño y técnico), con lo ya hecho verificado contra el código, está en `docs/ideas/recovery-ritual-backlog.md`.
- **Entornos:** desde el 2026-09-30 el antiguo staging **es producción** (ADR-004). Hay un solo entorno hospedado: Supabase `pevrupenrzueyzidfeah` y https://recovery.brahua.com (la URL `recovery-tracker-brahua-lab.vercel.app` sigue funcionando). Tiene los datos reales. Para desarrollar y probar se usa Supabase local.

## 5. Cómo empezar a desarrollar

### Proceso para una nueva feature

1. Anotar la observación real: fecha, ruta, qué se hizo, qué se esperaba y el impacto.
2. Clasificarla como defecto, fricción, instrumentación o nueva necesidad.
3. Escribir o actualizar una spec en `docs/specs/` antes de programar.
4. Actualizar `tasks/plan.md` y `tasks/todo.md`.
5. Crear una rama corta `feat/...`, `fix/...`, `chore/...` o `docs/...` desde `main` y abrir un PR.
6. Escribir los tests primero y revisar la pantalla en un navegador real.
7. Pasar todos los checks, actualizar `CHANGELOG.md` y el handoff, y hacer commit. Merge solo con CI en verde: eso despliega a producción.

### Comandos

```bash
npm run format && npm run lint && npm run design:check && npm run typecheck && npm test   # antes de commitear
npm run dev                                     # solo si el owner lo pide; .env.local apunta a producción
npm run supabase:push:dry                       # ver migraciones pendientes en producción (no aplica nada)
```

`next build`, Supabase local (Docker) y `npm run e2e:critical` corren en CI. En la PC del owner no se corren salvo que lo pida (ver `AGENTS.md`).

### CI/CD (`.github/workflows/ci-cd.yml`)

- En cada PR corren los checks de calidad y los E2E, con Supabase local en Docker. Si llega un commit nuevo, el run anterior se cancela.
- `.github/workflows/schema-drift.yml` compara cada lunes el esquema de producción con las migraciones (solo lectura); si falla, algo se cambió fuera de una migración (`docs/deployment.md`).
- En cada push a `main` corren los mismos checks y, **solo si todos pasan**, el job `deploy` hace `supabase db push` a producción y después `vercel deploy --prod`. Los runs de `main` nunca se cancelan y los deploys van de uno en uno.
- El auto-deploy de Vercel está apagado en `vercel.json` (`git.deploymentEnabled: false`), así que GitHub Actions es el único que despliega.
- Detalle completo: `docs/deployment.md`.

### Cuidados importantes

- Las env vars en Vercel deben ser de tipo **config** (antes "encrypted"), no *sensitive*. Con *sensitive* las variables `NEXT_PUBLIC_*` no están disponibles en el build y la app da un error 500.
- Para usar `gh`, cambiar a la cuenta **Brahua**: `gh auth switch --user Brahua`.
- **Nunca** correr E2E contra producción; solo contra Supabase local. Producción tiene un usuario real con datos que hay que conservar.
- Las migraciones son aditivas; algo destructivo necesita el OK del owner y un backup.
- El servidor en el puerto 3000 puede estar en uso por el desarrollador; no detenerlo sin preguntar.

### Pendientes detectados

- Ninguno del paso a producción: dominio, HTTPS, Auth (solo Google), login anónimo y token quedaron resueltos entre el 2026-09-30 y el 2026-10-01 (detalle en `docs/HANDOFF.md`).
- ⏰ **El token de CI (`SUPABASE_ACCESS_TOKEN`) vence ~30 sep 2027.** Renovarlo a inicios de septiembre de 2027: pasos en `docs/deployment.md` → "Vencimientos y renovaciones".

### Archivos para leer al empezar cada sesión

1. `AGENTS.md`
2. `RECAP.md` (este archivo)
3. `docs/HANDOFF.md` (estado exacto y trabajo en curso) y `docs/deployment.md`
4. `tasks/plan.md` y `tasks/todo.md`
5. `CHANGELOG.md`
6. La spec relacionada con la feature elegida

## 6. Skills y MCPs disponibles (Claude Code)

### Skills instaladas en el proyecto

Están en `.agents/skills/` (repo addyosmani/agent-skills; ver `skills-lock.json`).

| Para… | Skill |
|---|---|
| Decidir qué construir | `idea-refine`, `interview-me`, `spec-driven-development`, `planning-and-task-breakdown` |
| Implementar | `incremental-implementation`, `test-driven-development`, `source-driven-development`, `frontend-ui-engineering`, `api-and-interface-design` |
| Calidad | `code-review-and-quality`, `code-simplification`, `security-and-hardening`, `doubt-driven-development`, `debugging-and-error-recovery` |
| Navegador y rendimiento | `browser-testing-with-devtools` (usa el MCP `chrome-devtools`), `performance-optimization` |
| Entrega | `git-workflow-and-versioning`, `ci-cd-and-automation`, `shipping-and-launch`, `documentation-and-adrs`, `changelog-automation` |
| Otras | `context-engineering`, `observability-and-instrumentation`, `deprecation-and-migration`, `using-agent-skills` |

### Plugin de Vercel (skills con prefijo `vercel:`)

- **Next.js:** `nextjs`, `next-cache-components`, `turbopack`, `react-best-practices`, `shadcn`.
- **Operación:** `deploy`, `env`, `env-vars`, `status`, `deployments-cicd`, `vercel-cli`.
- **Otras:** `auth`, `vercel-storage`, `flags-sdk`, `ai-sdk`, `verification`.
- **Agentes especializados:** `vercel:deployment-expert` y `vercel:performance-optimizer`.

### Skills integradas de Claude Code

- `/code-review` y `/security-review`: revisar código antes de un merge.
- `/simplify`: limpiar código sin cambiar lo que hace.
- `/run`: levantar la app y verla funcionando.
- `/qa-deploy`: subir una rama a QA.
- `/design`: bocetos de pantallas (el proyecto usa referencias de Claude Design).
- `web-design-reviewer` y `web-design-guidelines`: revisar la interfaz.
- `/loop` y `/schedule`: tareas repetidas o programadas.

### MCPs

| MCP | Dónde se configura | Uso en este proyecto |
|---|---|---|
| `chrome-devtools` | `.mcp.json` (proyecto) | Revisar la app en Chrome: DOM, consola, red, rendimiento, Lighthouse |
| `supabase` | `.mcp.json` (proyecto), **solo lectura**, fijado a producción (`pevrupenrzueyzidfeah`) | Consultar esquema, tablas, logs y advisors de producción sin riesgo de modificar datos |
| `claude_design` | Configuración local del proyecto | Leer o crear diseños (ver `docs/design/claude-design-reference.md`) |
| `claude-in-chrome` | Extensión de Chrome | Automatizar el navegador sobre localhost o producción |
| Vercel | Plugin de Vercel | Deployments, logs y proyecto (requiere autenticación) |
| Claude Docs / Google Drive | Cuenta de claude.ai | Documentos vivos / archivos de Drive |

**Notas sobre los MCPs del proyecto:**

- La primera vez que se abre `claude` en el repo hay que **aprobar** los servidores de `.mcp.json`.
- `supabase` usa OAuth: al primer uso, ejecutar `/mcp` → `supabase` → autenticar con la cuenta de Supabase.
- Para permitir escrituras (por ejemplo, aplicar migraciones desde Claude), quitar `&read_only=true` de la URL. No se recomienda: el proyecto es producción y tiene datos reales. Las migraciones deben seguir pasando por `supabase/migrations/` y el CI.
