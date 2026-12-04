# PROGRESS (refactor/simple-structure)

Read this first when resuming. Update after every phase / page.

## Tags and branches
- `pre-swarm` = `8659942` (last commit before the swarm, same as `main`).
- `swarm-snapshot` / branch `wip/swarm-snapshot` = the swarm's planning docs (`REFACTOR_PLAN.md`, `BEHAVIOUR_CHECKLIST.md`, `docs/FRONTEND_ARCHITECTURE_AND_FLOW.md`).
- Work branch: `refactor/simple-structure` (pushed to `origin`).

## Status
- [x] Step 0 snapshot + tags
- [x] Phase 0: `REFACTOR_AUDIT.md`, `BEHAVIOUR_CHECKLIST.md`
- [x] Phase 1: `REFACTOR_PLAN.md` reviewed & approved
- [x] Phase 2: **Foundation complete, built, linted, committed and pushed**
  - `src/locales/{ar,en}.js` (1,090 keys each) + `scripts/checkLocales.mjs`
  - `src/utils/{format,validators,nationalId,roles,download}.js`
  - `src/api/client.js` + all 15 endpoint modules (`auth`, `reference`, `settings`, `services`, `applications`, `credentials`, `verify`, `notifications`, `adminApplications`, `adminServices`, `adminDeliveries`, `agentDeliveries`, `adminPeople`, `auditLogs`, `adminStats`)
  - `src/mock/{store,fixtures,servicesData,seedData,authMock,catalogMock,applicationsMock,notificationsMock,adminReviewMock,adminServicesMock,deliveriesMock,adminOpsMock}.js` + `DevRoleBar.jsx`
  - `src/context/{LanguageContext,ToastContext,AuthContext}.jsx`
  - `src/components/` (18 clean shared components, all <= 150 lines)
  - `src/layouts/{PublicLayout,CitizenLayout,AdminLayout,AgentLayout,RoleLayout}.jsx`
  - `src/pages/{NotFound,Forbidden}.jsx` + 28 Phase 2 placeholder pages
  - `src/App.jsx` (explicit route table) & `src/main.jsx` (3 contexts + Router)
- [ ] **Phase 3 — Migrate pages (order: public → citizen → admin → agent → shared)**
  - [x] **Public & Auth (9 pages) — DONE, verified, old files deleted, committed and pushed**: Landing, Services, ServiceDetail, Verify, VerifyResult, Login, Register, ForgotPassword, ResetPassword (+ ServiceCard, AuthCard)
  - [x] **Citizen (4 pages) — DONE, verified, old files deleted, committed and pushed**: Applications, ApplicationDetail (+ 4 sub-components), Apply (+ 6 sub-components), Credentials (+ CredentialCard)
  - [x] **Admin Part A (5 pages) — DONE, verified, old files deleted, committed and pushed**: Dashboard, ReviewQueue (+ QueueFilters), ReviewDetail (+ ApplicationSections, DecisionModals), ServicesList, ServiceEditor (+ 5 sub-components)
  - [x] **Admin Part B (5 pages) — DONE, verified, old files deleted, committed and pushed**: Deliveries (+ DeliveryPanel, AssignModal), Staff (+ StaffModal), Citizens, AuditLogs (+ AuditFilters), Settings
  - [ ] **Next: Agent (2 pages) & Shared (3 pages)**: MyDeliveries, DeliveryDetail, Profile, ChangePassword, Notifications
- [ ] Phase 4: Cleanup (`npm uninstall` 7 forbidden libraries, delete legacy `src/features`, `src/lib`, `src/i18n`, `src/mocks`, `@/` alias)
- [ ] Phase 5: End-to-end verification + `CODE_GUIDE.md` (Egyptian Arabic), `MIGRATION_NOTES.md`, `REFACTOR_REPORT.md`, `README.md`

## Known problems
- None. `node scripts/checkLocales.mjs`, `npm run build`, `npm run build:demo` pass; `npm run lint` has 0 errors and only the 4 pre-existing warnings in legacy `src/features/*` (to be deleted in Phase 3/4).
