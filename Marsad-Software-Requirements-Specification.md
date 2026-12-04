# Software Requirements Specification (SRS)

## Marsad / Mirsad (`مرصاد`) — Enterprise Risk Management (ERM) Platform

---

## Document Control

| Attribute                | Details                                                                                  |
| :----------------------- | :--------------------------------------------------------------------------------------- |
| **Document Title**       | Software Requirements Specification — Marsad (`مرصاد`) Enterprise Risk Management System |
| **Document Version**     | 1.0 (Baseline Complete Specification)                                                    |
| **Target Domain**        | Engineering, Architectural & MEP (Mechanical, Electrical, and Plumbing) Consultancies    |
| **Reference Deployment** | Enmaa Al-Sharq Engineering Consulting Company (Kingdom of Saudi Arabia)                  |
| **Supported Locales**    | Arabic (`ar-SA`, Native RTL) & English (`en-US`, LTR)                                    |
| **Hosting Architecture** | Serverless Edge Application (Cloudflare Workers) with Relational SQL Backend             |

---

## 1. Introduction

### 1.1 Purpose

This Software Requirements Specification (SRS) defines the complete business, functional, and non-functional requirements, agile user stories, relational database schema, and quality assurance (QA) test plan for **Marsad (`مرصاد`)**. It serves as the authoritative technical blueprint for product managers, software engineers, database architects, and QA engineers building, maintaining, or extending the platform.

### 1.2 Scope & Domain Context

Engineering and MEP consulting firms operating in the Kingdom of Saudi Arabia face specialized operational, contractual, financial, and regulatory hazards—ranging from client fee collection delays and unbilled scope creep to **Saudi Council of Engineers (`الهيئة السعودية للمهندسين`)** membership expirations and **Civil Defense (`الدفاع المدني`)** compliance failures.

**Marsad** replaces fragmented spreadsheets with a unified, governance-driven Enterprise Risk Management platform spanning **7 organizational departments** and **13 integrated operational modules**, enforcing executive accountability, approval workflows, and audit readiness.

### 1.3 Bilingual Terminology & Module Glossary

| Arabic Term            | English Equivalent        | System Role / Context                                                  |
| :--------------------- | :------------------------ | :--------------------------------------------------------------------- |
| **مرصاد (`Marsad`)**   | Observatory / Risk Radar  | Platform brand identity                                                |
| **لوحة المخاطر**       | Executive Risk Dashboard  | Primary KPI summary, Top 5 risks, and 5×5 heatmap overview             |
| **الخريطة الحرارية**   | 5×5 Risk Heatmap          | Interactive matrix plotting Impact (`الأثر`) vs. Likelihood (`الاحتمال`) |
| **سجل المخاطر**        | Risk Register / Record    | Central repository of all organizational and project risks             |
| **متابعة الإقفال**      | Closure Monitoring        | Verification queue for risks pending closure sign-off                  |
| **حلّل خطر**            | Risk Analyzer             | Guided evaluation tool for new or emerging risks                       |
| **الأولويات**           | Priorities / Action Queue | Ranked corrective actions (`عاجل جدًا` Very Urgent vs. `عاجل` Urgent)   |
| **المخاطر حسب الأقسام** | Risks by Department       | Cross-departmental accountability and exception matrix                 |
| **الموافقات**          | Approvals Queue           | Governance gate for new risks, score revisions, and closures           |
| **المراجعة الداخلية**  | Internal Audit            | Immutable audit trail and compliance verification view                 |
| **مهامي**              | My Tasks                  | Personalized worklist of assigned mitigation actions                   |
| **الفريق**             | Team Directory            | Staff, department managers, and risk owner assignments                 |
| **التنبيهات**          | Notifications / Alerts    | Automated escalation and regulatory deadline notifications             |
| **تقرير الإدارة**       | Management Report         | Executive summary export for leadership and board reviews              |
| **رفع البيانات**       | Bulk Data Upload          | Spreadsheet (CSV/XLSX) ingestion pipeline for risk registers           |
| **إعداد جديد**         | New Workspace Setup       | Tenant onboarding, department configuration, and specialty tagging     |

---

## 2. Business Requirements (BR)

### 2.1 Strategic Business Objectives

- **BR-01 — Centralized Enterprise Risk Visibility:** Consolidate operational, financial, contractual, HR, safety, design, and IT risks across all 7 departments into a single real-time executive command center (`لوحة المخاطر`).
- **BR-02 — Cashflow & Contractual Revenue Protection:** Prevent revenue leakage and liquidity shortfalls by enforcing systematic monitoring of overdue client fees (`أتعاب`), unbilled out-of-scope engineering revisions, and payroll liquidity buffers.
- **BR-03 — Engineering Workforce & Regulatory Continuity:** Eliminate statutory work stoppages and fines by tracking key engineer turnover and enforcing proactive renewals for **Saudi Council of Engineers** accreditations and municipal/Civil Defense permits.
- **BR-04 — Ownership Accountability & Zero-Orphan Governance:** Eliminate unowned hazards (`بدون إسناد`) by requiring every active risk to be mapped to both a responsible managerial role and a named individual owner.
- **BR-05 — Gated Closure & Audit Readiness:** Prevent premature risk closure without verification evidence by mandating executive approval gates (`الموافقات`) and maintaining a tamper-evident audit log (`المراجعة الداخلية`).
- **BR-06 — Rapid Consultancy Onboarding:** Enable engineering offices to migrate legacy Excel risk logs into structured digital governance in minutes via validated bulk upload (`رفع البيانات`) and guided setup (`إعداد جديد`).

### 2.2 Target Stakeholders & User Personas

| Persona                              | Arabic Title                   | Primary Responsibilities & Goals                                                                                                                                                                                                              |
| :----------------------------------- | :----------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **General Manager / Top Management** | `المدير العام / الإدارة العليا` | Reviews company-wide KPIs, monitors Top 5 critical/high risks, resolves cross-departmental bottlenecks, and approves critical risk closures.                                                                                                  |
| **Department Managers (7 Units)**    | `مديرو الأقسام`                 | Manage risk exposure within **Management (`الإدارة`), Finance (`المالية`), HR (`الموارد البشرية`), Projects (`المشاريع`), IT (`تقنية المعلومات`), Design (`التصميم`), and Safety (`السلامة`)**; assign owners and approve departmental actions. |
| **Risk Owners & Specialists**        | `مسؤولو المخاطر / المختصون`    | Execute assigned mitigation plans (`مهامي`), update risk progress, and submit closure requests with supporting evidence.                                                                                                                      |
| **Internal Auditors**                | `المراجعة الداخلية`            | Inspect historical changes, verify control effectiveness, and flag overdue or unapproved risk transitions.                                                                                                                                    |
| **Workspace Administrator**          | `مدير النظام`                  | Configures company profile, engineering specializations (MEP, Structural, Project Management), departments, and bulk data imports.                                                                                                            |

### 2.3 Core Business Rules

- **BR-RULE-01 (5×5 Quantitative Scoring Formula):** Every risk must be evaluated using two integer dimensions from `1` to `5`:
  $$	ext{Risk Score} = 	ext{Possibility (Likelihood)} 	imes 	ext{Impact}$$
  yielding an integer score in the range $[1, 25]$.
- **BR-RULE-02 (Severity Tier Classification):** Computed scores map deterministically to four severity tiers:

| Score Range | English Severity | Arabic Severity | Visual Badge Color | Escalation Policy                                                     |
| :---------- | :--------------- | :-------------- | :----------------- | :-------------------------------------------------------------------- |
| **20 – 25** | Critical         | `حرج`           | Crimson Red        | Immediate executive alert; mandatory GM sign-off for closure          |
| **10 – 19** | High             | `مرتفع`         | Amber / Gold       | Prioritized in weekly leadership review; Department Manager oversight |
| **6 – 9**   | Average / Medium | `متوسط`         | Teal / Blue        | Monitored within departmental operations                              |
| **1 – 5**   | Low              | `منخفض`         | Slate / Green      | Routine periodic review                                               |

- **BR-RULE-03 (Contractual Milestone & Change Order Controls):**
    - Client invoicing must be tied to verified project deliverables; subsequent design/supervision phases are held if fee arrears exceed contractual grace periods.
    - No out-of-scope engineering modifications may commence without a formally signed Change Order (`أمر تغيير موقّع`).
- **BR-RULE-04 (Financial Liquidity Reserve Rule):** Finance must track weekly cash inflows/outflows and maintain an operating liquidity reserve sufficient to cover a minimum of **3 months of employee payroll**.
- **BR-RULE-05 (60-Day Regulatory Renewal Lead Time):** HR and Compliance risks tied to **Saudi Council of Engineers** memberships, work permits, or Civil Defense certifications must trigger automated warning notifications **60 calendar days prior** to expiration.
- **BR-RULE-06 (Mandatory Dual-Stage Closure):** No risk may transition directly from `Open` or `Under Processing` to `Closed` by a non-executive user; all closure requests must pass through `Pending Approval: Risk Closure` (`قيد الاعتماد`).

---

## 3. Functional Requirements (FR)

### FR-01: Identity, Connection Telemetry & Role Switching

- **FR-01.1 Active User Context:** The persistent top header shall display the active user's full name, organizational role title, assigned department, and live backend synchronization indicator (`متصل ✓` / Connected).
- **FR-01.2 User / Perspective Switching (`تبديل المستخدم`):** Authorized evaluators and administrators shall be able to switch active user profiles or role views to inspect departmental vs. enterprise-wide permissions and task queues.

### FR-02: Executive Risk Dashboard (`لوحة المخاطر`)

- **FR-02.1 Dynamic Portfolio KPI Cards:** The dashboard shall compute and render four real-time summary cards:
    1. **Total Registered Risks (`إجمالي المخاطر`):** Count of all non-deleted active risks across the organization.
    2. **Critical Risks (`حرجة`):** Count of open risks with `risk_score >= 20`.
    3. **High Risks (`مرتفعة`):** Count of open risks with `10 <= risk_score <= 19`.
    4. **Average Portfolio Score (`متوسط الدرجة`):** Arithmetic mean of `risk_score` across all active risks formatted to 1 decimal place out of `25` (e.g., `12.6 / 25`).
- **FR-02.2 Top 5 Risks Leaderboard (`أعلى ٥ مخاطر`):** Automatically rank all open risks in descending order of `risk_score` (tie-broken by `impact` descending, then `closing_date` ascending) and display the top 5 items with title, department, assigned owner, severity pill, and score.

### FR-03: Interactive 5×5 Risk Heatmap (`الخريطة الحرارية`)

- **FR-03.1 Matrix Grid Rendering:** Render a 5×5 coordinate grid with **Impact (`الأثر`: 5 down to 1)** on the vertical axis and **Likelihood / Possibility (`الاحتمال`: 1 to 5)** on the horizontal axis. Each cell shall display the exact count of active risks matching `(possibility, impact)` and be color-coded by its corresponding severity tier.
- **FR-03.2 Interactive Cell Drill-Down:** Clicking any cell with `count > 0` shall filter the Risk Register view (or open a filtered drawer) showing only the risks matching that exact `(possibility, impact)` pair, with a one-click reset filter option.

### FR-04: Risk Register Management (`سجل المخاطر`)

- **FR-04.1 Risk Creation (`خطر جديد`):** Users shall be able to register a new risk with required fields: Title (Arabic/English), Department, Category (`financial`, `compliance`, `hr`, `contractual`, `technical`, `professional`, `other`), Key Risk Indicator (`المؤشر`), Consequences (`العواقب`), Possibility (`1–5`), Impact (`1–5`), Responsible Role, Assigned Individual (`المسند إليه`), Treatment Plan (`خطة المعالجة`), and Target Closing Date (`تاريخ الإغلاق`).
- **FR-04.2 Inline Scoring & Assignment Updates:** Authorized users shall be able to modify Possibility, Impact, Status, or Assigned Owner inline within the register table, triggering immediate recalculation of `risk_score`, `severity_level`, dashboard KPIs, and departmental counters.
- **FR-04.3 Multi-Criteria Search & Filtering:** Support simultaneous filtering by:
    - Keyword search across risk title, indicator, and treatment plan
    - Department (`القسم`)
    - Risk Category (`التصنيف`)
    - Severity Tier (`مستوى الخطورة`) and Status (`الحالة`)
- **FR-04.4 Soft Deletion with Confirmation:** Deleting a risk record shall require explicit confirmation, set a `deleted_at` timestamp (preserving audit history), and decrement active KPI counts.

### FR-05: Closure Lifecycle & Verification (`متابعة الإقفال`)

- **FR-05.1 Pending Closure Interception:** Selecting `Closed` (`مغلق`) on an active risk shall transition the record to `PENDING_CLOSURE` (`قيد اعتماد الإقفال`) and prompt the user for mitigation completion notes/evidence.
- **FR-05.2 Closure Monitoring Queue:** Provide a dedicated view (`متابعة الإقفال`) listing all risks awaiting closure verification, displaying days pending, submitted evidence, and target vs. actual completion dates.

### FR-06: Structured Risk Analyzer (`حلّل خطر`)

- **FR-06.1 Guided Hazard Assessment:** Provide a step-by-step evaluation form allowing engineers or managers to assess a scenario's **Inherent Risk** (before controls) vs. **Residual Risk** (after proposed controls).
- **FR-06.2 Domain Control Recommendations:** Suggest standardized engineering consultancy controls (e.g., milestone payment holds, signed change orders, dual-review QA checklists) based on the selected risk category.

### FR-07: Prioritized Action Plans (`الأولويات` & `أهم الإجراءات الآن`)

- **FR-07.1 Urgent Action Cards:** Surface immediate mitigation actions paired with their parent risk, assigned individual owner (`المسؤول`), due date, and urgency badge (`عاجل جدًا` Very Urgent for Critical/overdue items; `عاجل` Urgent for High risks).
- **FR-07.2 Full Priority Queue (`كل الأولويات`):** Provide a sortable, filterable action tracker across all departments so leadership can monitor execution velocity.

### FR-08: Departmental Accountability Matrix (`المخاطر حسب الأقسام`)

- **FR-08.1 Cross-Department Aggregation Table:** Aggregate and display 6 governance metrics across all 7 organizational units (**Management, Finance, HR, Projects, IT, Design, Safety**):
    1. **Department & Manager (`القسم ومدير القسم`):** Displays unit name and manager name, or `—` if the managerial seat is vacant.
    2. **Open Risks (`مفتوحة`):** Total active risks owned by the department.
    3. **Critical & High Exposure (`حرجة ومرتفعة`):** Count of risks scoring `>= 10`.
    4. **Overdue Actions (`متأخرة`):** Count of open risks past their `closing_date`.
    5. **Unassigned Risks (`بدون إسناد`):** Count of open risks where `assignee_user_id IS NULL` (`—`).
    6. **Pending Approvals (`قيد الاعتماد`):** Count of risks awaiting managerial or GM sign-off.

### FR-09: Approvals & Governance Sign-Off (`الموافقات`)

- **FR-09.1 Approval Inbox:** Consolidate all pending governance requests (`NEW_RISK`, `SCORE_CHANGE`, `RISK_CLOSURE`) into a structured review queue for Department Managers and the General Manager.
- **FR-09.2 Approve / Reject with Notes:** Approvers can click **Approve (`اعتماد`)** or **Reject (`رفض`)** with mandatory rationale when rejecting, automatically updating the parent risk's status and notifying the requester.

### FR-10: Internal Audit & Compliance Trail (`المراجعة الداخلية`)

- **FR-10.1 Immutable Event History:** Automatically record every create, update, score change, owner reassignment, approval decision, and soft deletion with actor ID, timestamp, and before/after JSON snapshots.
- **FR-10.2 Audit Inspection & Filtering:** Allow Internal Auditors (`المراجعة الداخلية`) to filter audit logs by department, action type, user, and date range, and export compliance snapshots.

### FR-11: Personal Worklist, Team Directory & Notifications (`مهامي`، `الفريق`، `التنبيهات`)

- **FR-11.1 My Tasks (`مهامي`):** Filter all open risks, overdue mitigations, and pending approvals assigned specifically to the currently logged-in user.
- **FR-11.2 Team Directory (`الفريق`):** List all staff members by department, displaying their role title, active risk workload count, and overdue item count.
- **FR-11.3 Automated Notifications (`التنبيهات`):** Generate in-app alerts for:
    - New Critical risk (`score >= 20`) creation or escalation
    - Upcoming regulatory/membership expirations (`<= 60 days`)
    - Overdue risk closing dates
    - Newly assigned tasks or approval requests

### FR-12: Executive Management Reporting (`تقرير الإدارة`)

- **FR-12.1 Consolidated Leadership Report:** Generate a clean, printable/exportable executive summary aggregating portfolio KPIs, Top 5 risks, departmental accountability metrics, and overdue compliance items.

### FR-13: Bulk Data Ingestion & Workspace Setup (`رفع البيانات` & `إعداد جديد`)

- **FR-13.1 Spreadsheet Import (`رفع البيانات`):** Accept `.csv` and `.xlsx` files, validate column mappings, check numeric bounds (`1–5` for Possibility and Impact), verify department codes, display row-level validation errors, and commit valid records in a single transaction.
- **FR-13.2 Workspace Configuration (`إعداد جديد`):** Allow administrators to configure organization metadata (Arabic/English names), select engineering specializations (e.g., MEP, Project Management, Electrical, Mechanical, Architectural), and initialize default departments.

---

## 4. Non-Functional Requirements (NFR)

### NFR-01: Localization & Cultural Ergonomics

- **NFR-01.1 Bi-Directional Layout Architecture:** The UI shall natively support **Right-to-Left (RTL)** layout for Arabic (`dir="rtl"`) and **Left-to-Right (LTR)** layout for English (`dir="ltr"`), dynamically mirroring navigation bars, table column order, heatmap axes, form labels, and directional icons (`←` / `→`).
- **NFR-01.2 Regional Domain Accuracy:** All Arabic labels, validation prompts, and report templates shall adhere to standard Saudi engineering consultancy terminology (`الهيئة السعودية للمهندسين`, `أمر تغيير موقّع`, `الدفاع المدني`, `أتعاب`).

### NFR-02: Usability, Visual Hierarchy & Accessibility

- **NFR-02.1 Executive Dark-Mode Palette:** Render a high-contrast dark teal/slate interface (`#0F292E` / `#12181B` surface tones) paired with accessible semantic status badges (crimson red for Critical, amber/gold for High, teal for Medium, slate for Low) to reduce visual fatigue during prolonged operational monitoring.
- **NFR-02.2 Scannable Navigation:** Accommodate all 13 functional modules in a responsive, horizontally scrollable top navigation bar with active-tab indicators and badge counters for pending approvals/alerts.
- **NFR-02.3 WCAG Contrast Compliance:** Maintain a minimum text-to-background contrast ratio of **4.5:1** for body copy and **3:1** for large KPI figures and status pills.

### NFR-03: Performance & Edge Responsiveness

- **NFR-03.1 Edge Deployment Latency:** Hosted on Cloudflare Workers (`*.workers.dev`), static assets and initial shell payloads shall achieve a Time to First Byte (TTFB) under **150 ms** globally and under **80 ms** within the Middle East (Riyadh/Dammam edge nodes).
- **NFR-03.2 Instant Client-Side Filtering:** Heatmap cell drill-downs, search queries, and multi-dropdown register filtering shall execute in under **50 ms** for datasets up to 1,000 active risks.

### NFR-04: Security, Access Control & Data Isolation

- **NFR-04.1 Role-Based Access Control (RBAC):** Enforce server-side authorization rules across all API endpoints:

| Capability                         | `SUPER_ADMIN` | `GM` |     `DEPT_MANAGER`      | `RISK_OWNER`  |    `AUDITOR`    |
| :--------------------------------- | :-----------: | :--: | :---------------------: | :-----------: | :-------------: |
| View Dashboard, Heatmap & Register |      Yes      | Yes  |           Yes           |      Yes      | Yes (Read-Only) |
| Create / Edit Risks                |      Yes      | Yes  |     Own Dept / All      | Assigned Only |       No        |
| Request Risk Closure               |      Yes      | Yes  |           Yes           |   Own Risks   |       No        |
| Approve / Reject Risk Closures     |      Yes      | Yes  | Own Dept (Non-Critical) |      No       |       No        |
| Delete Risks (Soft Delete)         |      Yes      | Yes  |           No            |      No       |       No        |
| View Internal Audit Trail          |      Yes      | Yes  |        Own Dept         |      No       |    Full Read    |
| Bulk Upload & Workspace Setup      |      Yes      |  No  |           No            |      No       |       No        |

- **NFR-04.2 Multi-Tenant Isolation:** Every database query shall enforce `org_id` tenant scoping at the data-access layer to guarantee zero cross-company data leakage.
- **NFR-04.3 Transport & Session Security:** Enforce HTTPS (TLS 1.3), HTTP-only secure session tokens, and CSRF protection on all state-mutating requests.

### NFR-05: Reliability & Data Integrity

- **NFR-05.1 Zero-State Mathematical Safety:** When an organization has `0` active risks, the dashboard shall gracefully render `0` counts and `0.0 / 25` for the average risk score without `NaN` or division-by-zero runtime exceptions.
- **NFR-05.2 Transactional Consistency:** Risk status transitions (`OPEN` → `PENDING_CLOSURE` → `CLOSED`), approval creation, and audit log insertion must execute within atomic database transactions.

### NFR-06: Scalability & Maintainability

- **NFR-06.1 Modular Domain Architecture:** Each of the 13 modules shall be structured as an independent UI and API domain module, enabling future AI-assisted risk scoring (`حلّل خطر`) without modifying core register or audit schemas.
- **NFR-06.2 Portfolio Scaling:** Database indexing and paginated API queries shall support scaling from an initial 20 enterprise risks to **10,000+ multi-project engineering risks** per tenant without query degradation.

---

## 5. Agile User Stories & Gherkin Acceptance Criteria

### US-01: Inline Risk Scoring & Dynamic KPI Recalculation

**As a** Department Manager or General Manager,  
**I want to** adjust a risk's **Possibility (1–5)** and **Impact (1–5)** directly inside the **Risk Register (`سجل المخاطر`)**,  
**So that** the risk score, severity badge, heatmap, and executive KPIs update immediately.

```gherkin
Feature: Inline Risk Scoring and Dynamic Recalculation

  Scenario: Escalating a risk from High to Critical
    Given the Risk Register contains "Customer delays in fee payments" with Possibility 4 and Impact 4 (High 16)
    And the Executive Dashboard currently displays 1 Critical risk and 14 High risks
    When an authorized user changes the Impact value to 5
    Then the system recalculates the risk score to 20
    And updates the severity badge to "Critical 20" ("حرج 20")
    And increments the Executive Dashboard Critical risk counter to 2
    And decrements the High risk counter to 13
    And records a "SCORE_UPDATED" entry in the Internal Audit log

  Scenario: Multi-criteria filtering in the Risk Register
    Given the Risk Register contains 20 active risks across 7 departments
    When the user selects "Finance" in the Department filter
    And selects "financial" in the Category filter
    And enters "liquidity" in the search input
    Then only "Financial liquidity shortage and payroll coverage issues" is displayed
    And the visible record counter reflects "1 of 20"
```

### US-02: Governed Risk Closure & Executive Approval Gate

**As a** General Manager,  
**I want** all risk closure requests to enter a `Pending Approval: Risk Closure` state before finalizing as `Closed`,  
**So that** high-impact engineering or regulatory hazards cannot be closed prematurely without verification.

```gherkin
Feature: Dual-Stage Risk Closure Governance

  Scenario: Risk Owner submits a risk for closure
    Given a risk "Expiration of Engineers' Membership in the Saudi Council of Engineers" has status "Under Processing"
    And the logged-in user has role "RISK_OWNER"
    When the user changes the status dropdown to "Closed" and submits closure notes
    Then the risk status is set to "PENDING_CLOSURE" ("قيد اعتماد الإقفال")
    And a pending approval record is created in the "Approvals" ("الموافقات") queue
    And the risk appears in the "Closure Monitoring" ("متابعة الإقفال") view

  Scenario: General Manager approves a pending risk closure
    Given a pending closure request exists in the "Approvals" queue
    And the logged-in user has role "GM"
    When the General Manager clicks "Approve" ("اعتماد")
    Then the risk status transitions to "CLOSED" ("مغلق")
    And the pending approval badge is removed
    And an immutable "APPROVED" record is written to "Internal Audit" ("المراجعة الداخلية")
```

### US-03: Interactive 5×5 Heatmap Drill-Down

**As an** Executive or Risk Officer,  
**I want to** click any populated cell on the **5×5 Risk Heatmap (`الخريطة الحرارية`)**,  
**So that** I can inspect the exact subset of risks sharing that Possibility and Impact coordinate.

```gherkin
Feature: Interactive Heatmap Drill-Down

  Scenario: Filtering risks by clicking a heatmap coordinate cell
    Given the 5x5 Heatmap displays a count of "5" in cell (Possibility = 3, Impact = 5)
    When the user clicks cell (3, 5)
    Then the application filters the displayed risks to the 5 matching risks
    And displays an active filter chip indicating "Possibility: 3 | Impact: 5"
    When the user clicks "Clear Filter"
    Then all 20 active risks are restored
```

### US-04: Departmental Accountability & Unassigned Risk Assignment

**As a** General Manager,  
**I want to** identify unassigned risks (`—` / `بدون إسناد`) in the **Risks by Department (`المخاطر حسب الأقسام`)** matrix and assign individual owners,  
**So that** every risk has clear personal accountability before its target deadline.

```gherkin
Feature: Departmental Unassigned Risk Remediation

  Scenario: Assigning an individual owner to an unassigned risk
    Given the "Design" department shows 2 unassigned risks ("بدون إسناد")
    And the risk "Design errors due to unreviewed shop drawings" has assignee set to "—"
    When the manager assigns the risk to "Eng. Tariq (Design Manager)"
    Then the "Design" department's unassigned counter decrements from 2 to 1
    And the risk appears in Eng. Tariq's "My Tasks" ("مهامي") worklist
    And a task assignment notification is generated in "Notifications" ("التنبيهات")
```

### US-05: 60-Day Regulatory & Membership Expiration Alerts

**As an** HR Manager or Compliance Officer,  
**I want** automated alerts triggered 60 days before regulatory or professional membership deadlines,  
**So that** engineering staff accreditations never lapse unexpectedly.

```gherkin
Feature: Automated 60-Day Compliance Expiration Alerts

  Scenario: Scheduled alert generation for upcoming expiration
    Given a compliance risk "Saudi Council of Engineers Membership Renewal" has a closing date 59 days from today
    When the daily compliance check worker executes
    Then a high-priority notification of type "EXPIRY_60_DAYS" is created in "Notifications" ("التنبيهات")
    And the notification is routed to the HR Department Manager and assigned Risk Owner
```

### US-06: Bulk Spreadsheet Ingestion & Validation (`رفع البيانات`)

**As a** Workspace Administrator,  
**I want to** upload an existing CSV/XLSX risk register with pre-import validation,  
**So that** malformed rows are caught before corrupting organizational data.

```gherkin
Feature: Bulk Risk Register Upload and Validation

  Scenario: Uploading a spreadsheet containing invalid risk scores
    Given the Administrator uploads "enmaa_risks_2026.xlsx" containing 15 rows
    And Row 7 specifies Possibility = 6 (out of 1-5 range)
    And Row 11 specifies an unrecognized department code "LOGISTICS"
    When the validation engine parses the file
    Then the system blocks database commit and highlights Row 7 and Row 11 with specific error descriptions
    And allows the Administrator to download an error report or fix values inline
```

---

## 6. Relational Database Schema & Data Dictionary

### 6.1 Entity-Relationship Overview

```text
organizations (1) ──────< (N) departments (1) ──────< (N) risks
      │                          │                          │
      │                          │ (manager_user_id)        ├───< (N) risk_approvals
      │                          ▼                          ├───< (N) risk_audit_logs
      └───────────────────< (N) users ──────────────────────┴───< (N) notifications
```

### 6.2 PostgreSQL / Relational DDL Specification

```sql
-- 1. Tenant Organizations (Engineering Consultancies)
CREATE TABLE organizations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name_ar         VARCHAR(255) NOT NULL,
    name_en         VARCHAR(255) NOT NULL,
    specialty_tags  JSONB NOT NULL DEFAULT '[]'::jsonb, -- e.g. ["MEP", "Project Management", "Structural"]
    default_locale  VARCHAR(10) NOT NULL DEFAULT 'ar-SA',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Organizational Departments (7 Core Engineering & Operational Units)
CREATE TABLE departments (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id           UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    code             VARCHAR(32) NOT NULL, -- ADMIN, FIN, HR, PROJ, IT, DESIGN, SAFETY
    name_ar          VARCHAR(100) NOT NULL,
    name_en          VARCHAR(100) NOT NULL,
    manager_user_id  UUID NULL, -- FK added after users table creation; NULL renders as '—'
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (org_id, code)
);

-- 3. System Users & RBAC Roles
CREATE TYPE user_system_role AS ENUM (
    'SUPER_ADMIN',
    'GM',
    'DEPT_MANAGER',
    'RISK_OWNER',
    'AUDITOR'
);

CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id          UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    department_id   UUID NULL REFERENCES departments(id) ON DELETE SET NULL,
    full_name_ar    VARCHAR(150) NOT NULL,
    full_name_en    VARCHAR(150) NOT NULL,
    email           VARCHAR(255) NOT NULL,
    role_title_ar   VARCHAR(100) NOT NULL,
    role_title_en   VARCHAR(100) NOT NULL,
    system_role     user_system_role NOT NULL DEFAULT 'RISK_OWNER',
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (org_id, email)
);

ALTER TABLE departments
    ADD CONSTRAINT fk_departments_manager
    FOREIGN KEY (manager_user_id) REFERENCES users(id) ON DELETE SET NULL;

-- 4. Core Risk Register (سجل المخاطر)
CREATE TYPE risk_category_enum AS ENUM (
    'financial',
    'compliance',
    'hr',
    'contractual',
    'technical',
    'professional',
    'other'
);

CREATE TYPE risk_status_enum AS ENUM (
    'OPEN',
    'UNDER_PROCESSING',
    'PENDING_CLOSURE',
    'CLOSED'
);

CREATE TABLE risks (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id                  UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    department_id           UUID NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    category                risk_category_enum NOT NULL,
    title_ar                VARCHAR(255) NOT NULL,
    title_en                VARCHAR(255) NULL,
    indicator_text          TEXT NOT NULL, -- Measurable KRI trigger
    consequences_text       TEXT NOT NULL, -- Business/regulatory impact
    possibility             SMALLINT NOT NULL CHECK (possibility BETWEEN 1 AND 5),
    impact                  SMALLINT NOT NULL CHECK (impact BETWEEN 1 AND 5),
    risk_score              SMALLINT GENERATED ALWAYS AS (possibility * impact) STORED,
    severity_level          VARCHAR(20) GENERATED ALWAYS AS (
        CASE
            WHEN (possibility * impact) >= 20 THEN 'CRITICAL'
            WHEN (possibility * impact) >= 10 THEN 'HIGH'
            WHEN (possibility * impact) >= 6  THEN 'AVERAGE'
            ELSE 'LOW'
        END
    ) STORED,
    responsible_role_label  VARCHAR(100) NOT NULL, -- e.g. 'المدير المالي'
    assignee_user_id        UUID NULL REFERENCES users(id) ON DELETE SET NULL, -- NULL = Unassigned ('بدون إسناد')
    status                  risk_status_enum NOT NULL DEFAULT 'OPEN',
    treatment_plan          TEXT NOT NULL,
    closing_date            DATE NULL,
    created_by              UUID NOT NULL REFERENCES users(id),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at              TIMESTAMPTZ NULL -- Soft deletion for audit preservation
);

-- 5. Governance Approvals Queue (الموافقات)
CREATE TYPE approval_type_enum AS ENUM (
    'NEW_RISK',
    'SCORE_CHANGE',
    'RISK_CLOSURE'
);

CREATE TYPE approval_decision_enum AS ENUM (
    'PENDING',
    'APPROVED',
    'REJECTED'
);

CREATE TABLE risk_approvals (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id          UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    risk_id         UUID NOT NULL REFERENCES risks(id) ON DELETE CASCADE,
    approval_type   approval_type_enum NOT NULL,
    requested_by    UUID NOT NULL REFERENCES users(id),
    reviewed_by     UUID NULL REFERENCES users(id),
    decision        approval_decision_enum NOT NULL DEFAULT 'PENDING',
    submission_note TEXT NULL,
    reviewer_note   TEXT NULL,
    requested_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    decided_at      TIMESTAMPTZ NULL
);

-- 6. Immutable Internal Audit Trail (المراجعة الداخلية)
CREATE TABLE risk_audit_logs (
    id              BIGSERIAL PRIMARY KEY,
    org_id          UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    risk_id         UUID NOT NULL REFERENCES risks(id) ON DELETE CASCADE,
    actor_user_id   UUID NOT NULL REFERENCES users(id),
    action_type     VARCHAR(50) NOT NULL, -- CREATED, SCORE_UPDATED, ASSIGNEE_CHANGED, CLOSURE_REQUESTED, APPROVED, REJECTED, SOFT_DELETED
    old_values      JSONB NULL,
    new_values      JSONB NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Automated Notifications & Compliance Alerts (التنبيهات)
CREATE TYPE notification_trigger_enum AS ENUM (
    'CRITICAL_SCORE',
    'EXPIRY_60_DAYS',
    'OVERDUE_CLOSURE',
    'APPROVAL_NEEDED',
    'TASK_ASSIGNED'
);

CREATE TABLE notifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id          UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    risk_id         UUID NULL REFERENCES risks(id) ON DELETE CASCADE,
    trigger_type    notification_trigger_enum NOT NULL,
    message_ar      TEXT NOT NULL,
    message_en      TEXT NOT NULL,
    is_read         BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance & Analytical Indexes
CREATE INDEX idx_risks_org_dept_status ON risks (org_id, department_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_risks_heatmap_coords ON risks (org_id, possibility, impact) WHERE deleted_at IS NULL AND status <> 'CLOSED';
CREATE INDEX idx_risks_top_score ON risks (org_id, risk_score DESC, impact DESC) WHERE deleted_at IS NULL AND status <> 'CLOSED';
CREATE INDEX idx_risks_assignee ON risks (org_id, assignee_user_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_approvals_pending ON risk_approvals (org_id, decision, requested_at DESC);
CREATE INDEX idx_audit_org_risk ON risk_audit_logs (org_id, risk_id, created_at DESC);
CREATE INDEX idx_notifications_user_unread ON notifications (user_id, is_read, created_at DESC);
```

---

## 7. Comprehensive QA Test Plan & Edge-Case Matrix

### 7.1 Test Strategy & Coverage Scope

- **Functional & Workflow Testing:** Verifies scoring formulas, heatmap drill-downs, status state machines, and approval routing.
- **Security & RBAC Testing:** Verifies role privilege boundaries, direct API bypass prevention, and tenant isolation.
- **Localization & UI Layout Testing:** Validates RTL/LTR mirroring, Arabic/English text truncation, and responsive scrolling across desktop (`1440px`), laptop (`1280px`), and tablet (`768px`) viewports.
- **Boundary & Data Integrity Testing:** Validates empty states, mathematical edge cases, bulk import error handling, and audit log immutability.

### 7.2 Detailed Test Case Matrix

| Test ID   | Module                    | Test Scenario                                  | Steps & Input Data                                                                                                                    | Expected Result                                                                                                                                                           | Priority |
| :-------- | :------------------------ | :--------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :------: |
| **TC-01** | Risk Register & Dashboard | **5×5 Scoring Boundary Calculation**           | Test coordinates `(1,1)=1`, `(2,3)=6`, `(3,3)=9`, `(2,5)=10`, `(4,4)=16`, `(4,5)=20`, `(5,5)=25`.                                     | Score strictly equals `P × I`; severity badges render `LOW` (`1–5`), `AVERAGE` (`6–9`), `HIGH` (`10–19`), and `CRITICAL` (`20–25`); average score KPI updates accurately. |    P0    |
| **TC-02** | Risk Register & Approvals | **Unauthorized Closure Bypass Prevention**     | Authenticate as `RISK_OWNER`; attempt to set risk status to `CLOSED` via UI or `PATCH /api/risks/:id` payload `{"status": "CLOSED"}`. | UI routes to `PENDING_CLOSURE`; direct API attempt to force `CLOSED` returns `HTTP 403 Forbidden` with RBAC violation message.                                            |    P0    |
| **TC-03** | Approvals & Audit         | **End-to-End Closure Approval Lifecycle**      | 1) `RISK_OWNER` submits closure note.<br>2) `GM` views `الموافقات` and clicks **Approve**.<br>3) `AUDITOR` opens `المراجعة الداخلية`. | Risk status becomes `CLOSED`; pending counter decrements; audit log records both `CLOSURE_REQUESTED` and `APPROVED` with timestamps and actor IDs.                        |    P0    |
| **TC-04** | 5×5 Heatmap               | **Cell Drill-Down & Filter Reset**             | Click cell `(Possibility=3, Impact=5)` displaying count `5`; verify filtered list; click **Reset**.                                   | Exactly the 5 matching risks display (including _Saudi Council of Engineers Membership_); resetting restores full register.                                               |    P1    |
| **TC-05** | Risks by Department       | **Vacant Manager & Unassigned Risk Rendering** | Configure a department with `manager_user_id = NULL` and 2 risks with `assignee_user_id = NULL`.                                      | Department row renders `—` for manager without null-reference errors and displays `2` under `بدون إسناد` (Unassigned).                                                    |    P1    |
| **TC-06** | Notifications             | **60-Day Regulatory Expiration Trigger**       | Create a compliance risk with `closing_date = CURRENT_DATE + 59 days`; run scheduled alert job.                                       | Notification of type `EXPIRY_60_DAYS` is delivered to HR Manager and Risk Owner in `التنبيهات`.                                                                           |    P1    |
| **TC-07** | Dashboard                 | **Zero-Risk Empty Workspace State**            | Initialize a clean organization via `إعداد جديد` with `0` risks.                                                                      | Dashboard displays `0` Total, `0` Critical, `0` High, and `0.0 / 25` Average Score (no `NaN` or division-by-zero crash).                                                  |    P1    |
| **TC-08** | Localization (RTL/LTR)    | **Bilingual Layout & Table Mirroring**         | Toggle between Arabic (`ar-SA`, RTL) and English (`en-US`, LTR) across `Risk Register` and `Heatmap`.                                 | Direction attribute flips (`rtl` ↔ `ltr`), horizontal scroll anchors correctly, badges and dropdowns align cleanly without text overlap.                                  |    P1    |
| **TC-09** | Bulk Data Upload          | **Malformed CSV/XLSX Row Rejection**           | Upload spreadsheet with `possibility = 0` on Row 3 and invalid `department_code = "XYZ"` on Row 5.                                    | Import halts cleanly before DB commit; UI highlights Row 3 and Row 5 with actionable field validation errors.                                                             |    P2    |
| **TC-10** | Risk Register             | **Soft Deletion & Audit Preservation**         | Click delete on an active risk (`total = 20`) and confirm modal.                                                                      | Active total decrements to `19`; risk disappears from operational views; `SOFT_DELETED` record remains queryable in `risk_audit_logs`.                                    |    P1    |
| **TC-11** | Multi-Tenancy             | **Cross-Tenant Data Isolation**                | Authenticate as User in `Org A`; request `GET /api/risks/:id` using a valid UUID belonging to `Org B`.                                | API returns `HTTP 404 Not Found` (preventing tenant enumeration) and logs zero data leakage.                                                                              |    P0    |
| **TC-12** | Performance               | **Large Portfolio Filter Responsiveness**      | Seed `2,500` risks into a test tenant; filter by department, category, and keyword search.                                            | Search and filter results render in `< 100 ms` with smooth scrolling and accurate KPI aggregation.                                                                        |    P2    |
