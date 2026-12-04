import { AlertTriangle, ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import { getSeverityStyle, isExecutive } from '@/lib/marsad-i18n';
import type {
    DepartmentMatrixRow,
    HeatmapCell,
    MarsadLocale,
    MarsadTab,
    OrganizationData,
    RiskItem,
    UserItem,
} from '@/types/marsad';

interface DashboardTabProps {
    locale: MarsadLocale;
    organization: OrganizationData;
    activeUser: UserItem;
    kpis: {
        total: number;
        critical: number;
        high: number;
        average_score: number;
    };
    heatmap: HeatmapCell[];
    risks: RiskItem[];
    departmentMatrix: DepartmentMatrixRow[];
    pendingApprovalsCount: number;
    selectedHeatmapCell: [number, number] | null;
    onSelectHeatmapCell: (possibility: number, impact: number) => void;
    onNavigateTab: (tab: MarsadTab) => void;
}

export function DashboardTab({
    locale,
    organization,
    activeUser,
    kpis,
    heatmap,
    risks,
    departmentMatrix,
    pendingApprovalsCount,
    selectedHeatmapCell,
    onSelectHeatmapCell,
    onNavigateTab,
}: DashboardTabProps) {
    const isAr = locale !== 'en';
    const DirArrow = isAr ? ArrowLeft : ArrowRight;

    const activeRisks = risks.filter((r) => r.status !== 'CLOSED');
    const top5 = activeRisks.slice(0, 5);
    const todayIso = new Date().toISOString().slice(0, 10);
    const overdueRisks = activeRisks.filter(
        (r) => r.closing_date && r.closing_date < todayIso,
    );

    const scopeHeading =
        isExecutive(activeUser) || activeUser.role === 'AUDITOR'
            ? isAr
                ? 'لوحة المخاطر – كل الشركة'
                : 'Executive Risk Dashboard – Organization Wide'
            : activeUser.role === 'DEPT_MANAGER'
              ? isAr
                  ? `لوحة مخاطر قسم ${activeUser.department_name_ar ?? ''}`
                  : `${activeUser.department_name_en ?? ''} Department Risk Dashboard`
              : isAr
                ? `لوحتي – ${activeUser.name_ar}`
                : `My Risk Summary – ${activeUser.name}`;

    const scopeSubheading =
        isExecutive(activeUser) || activeUser.role === 'AUDITOR'
            ? isAr
                ? 'متابعة فورية لجميع المخاطر عبر الأقسام السبعة.'
                : 'Real-time visibility across all 7 engineering and operational departments.'
            : activeUser.role === 'DEPT_MANAGER'
              ? isAr
                  ? 'مخاطر قسمك والمخاطر المسندة إليك.'
                  : 'Risks within your department and assigned to your oversight.'
              : isAr
                ? 'المخاطر المسندة إليك للمتابعة والمعالجة.'
                : 'Risks currently assigned to you for mitigation.';

    return (
        <div className="space-y-4">
            {/* Scope Banner */}
            <div className="marsad-card p-4 sm:p-5">
                <h2 className="text-xl font-bold">{scopeHeading}</h2>
                <p className="mt-1 text-sm text-[var(--marsad-mute)]">
                    {scopeSubheading}
                </p>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="marsad-card p-4 sm:p-5">
                    <div className="marsad-kpi-num text-3xl sm:text-4xl">
                        {kpis.total}
                    </div>
                    <div className="mt-1 text-sm text-[var(--marsad-mute)]">
                        {isAr ? 'إجمالي المخاطر' : 'Total Risks'}
                    </div>
                </div>

                <div className="marsad-card p-4 sm:p-5">
                    <div
                        className="marsad-kpi-num text-3xl sm:text-4xl"
                        style={{
                            color:
                                kpis.critical > 0
                                    ? 'var(--marsad-acc)'
                                    : 'inherit',
                        }}
                    >
                        {kpis.critical}
                    </div>
                    <div className="mt-1 text-sm text-[var(--marsad-mute)]">
                        {isAr ? 'حرجة' : 'Critical'}
                    </div>
                </div>

                <div className="marsad-card p-4 sm:p-5">
                    <div className="marsad-kpi-num text-3xl sm:text-4xl">
                        {kpis.high}
                    </div>
                    <div className="mt-1 text-sm text-[var(--marsad-mute)]">
                        {isAr ? 'مرتفعة' : 'High'}
                    </div>
                </div>

                <div className="marsad-card p-4 sm:p-5">
                    <div className="marsad-kpi-num text-3xl sm:text-4xl">
                        <span dir="ltr">
                            {kpis.average_score.toFixed(1)} / 25
                        </span>
                    </div>
                    <div className="mt-1 text-sm text-[var(--marsad-mute)]">
                        {isAr ? 'متوسط الدرجة' : 'Average Score'}
                    </div>
                </div>
            </div>

            {/* 5x5 Heatmap + Top 5 Leaderboard & Actions */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.15fr_1fr]">
                {/* 5x5 Heatmap */}
                <div className="marsad-card p-4 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-lg font-bold">
                            {isAr
                                ? 'الخريطة الحرارية (5×5)'
                                : '5×5 Risk Heatmap'}
                        </h3>
                        <span className="text-xs text-[var(--marsad-mute)]">
                            {isAr
                                ? 'اضغط على أي خانة لتصفية سجل المخاطر'
                                : 'Click a populated cell to drill down'}
                        </span>
                    </div>

                    <div className="mt-4 flex items-center gap-2" dir="ltr">
                        <span
                            className="text-xs font-medium text-[var(--marsad-mute)]"
                            style={{ writingMode: 'vertical-rl' }}
                        >
                            {isAr ? 'الأثر (Impact)' : 'Impact ↑'}
                        </span>

                        <div className="grid flex-1 grid-cols-[26px_repeat(5,minmax(0,1fr))] gap-1.5">
                            {[5, 4, 3, 2, 1].map((impactVal) => (
                                <div
                                    key={`row-${impactVal}`}
                                    className="contents"
                                >
                                    <div className="flex items-center justify-center text-xs font-semibold text-[var(--marsad-mute)]">
                                        {impactVal}
                                    </div>
                                    {[1, 2, 3, 4, 5].map((possVal) => {
                                        const cell = heatmap.find(
                                            (c) =>
                                                c.possibility === possVal &&
                                                c.impact === impactVal,
                                        );
                                        const count = cell?.count ?? 0;
                                        const score = possVal * impactVal;
                                        const style = getSeverityStyle(score);
                                        const isSelected =
                                            selectedHeatmapCell?.[0] ===
                                                possVal &&
                                            selectedHeatmapCell?.[1] ===
                                                impactVal;

                                        return (
                                            <button
                                                key={`${possVal}-${impactVal}`}
                                                type="button"
                                                onClick={() =>
                                                    onSelectHeatmapCell(
                                                        possVal,
                                                        impactVal,
                                                    )
                                                }
                                                aria-label={`Possibility ${possVal}, Impact ${impactVal}: ${count} risks`}
                                                style={{
                                                    backgroundColor: style.bg,
                                                    color: style.text,
                                                }}
                                                className={`marsad-heat-cell flex aspect-[1.25] items-center justify-center rounded-[10px] text-lg font-[var(--font-display)] font-extrabold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#e2b93b] ${
                                                    count === 0
                                                        ? 'opacity-30'
                                                        : 'opacity-95 shadow-xs'
                                                } ${
                                                    isSelected
                                                        ? 'ring-3 ring-[var(--marsad-ink)] ring-offset-2'
                                                        : ''
                                                }`}
                                            >
                                                {count > 0 ? count : ''}
                                            </button>
                                        );
                                    })}
                                </div>
                            ))}

                            {/* X-axis numbers */}
                            <div />
                            {[1, 2, 3, 4, 5].map((n) => (
                                <div
                                    key={`ax-${n}`}
                                    className="pt-1 text-center text-xs font-semibold text-[var(--marsad-mute)]"
                                >
                                    {n}
                                </div>
                            ))}
                        </div>
                    </div>

                    <p className="mt-2 text-center text-xs text-[var(--marsad-mute)]">
                        {isAr
                            ? 'الاحتمال (Likelihood 1 → 5)'
                            : 'Likelihood (1 → 5)'}
                    </p>
                </div>

                {/* Top 5 Risks + Top Actions */}
                <div className="marsad-card flex flex-col justify-between p-4 sm:p-6">
                    <div>
                        <h3 className="text-lg font-bold">
                            {isAr ? 'أعلى ٥ مخاطر' : 'Top 5 Active Risks'}
                        </h3>

                        {top5.length === 0 ? (
                            <p className="py-6 text-sm text-[var(--marsad-mute)]">
                                {isAr
                                    ? 'لا توجد مخاطر نشطة مسجلة حاليًا.'
                                    : 'No active risks registered yet.'}
                            </p>
                        ) : (
                            <ul className="mt-2 divide-y divide-[var(--marsad-line)]">
                                {top5.map((risk) => {
                                    const sev = getSeverityStyle(
                                        risk.risk_score,
                                    );
                                    return (
                                        <li
                                            key={risk.id}
                                            className="flex items-center justify-between gap-3 py-2.5"
                                        >
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium text-[var(--marsad-ink)]">
                                                    {isAr
                                                        ? risk.title_ar
                                                        : risk.title_en ||
                                                          risk.title_ar}
                                                </p>
                                                <p className="text-xs text-[var(--marsad-mute)]">
                                                    {isAr
                                                        ? risk.department_ar
                                                        : risk.department_en}{' '}
                                                    ·{' '}
                                                    {isAr
                                                        ? risk.assignee_name_ar ||
                                                          risk.responsible_role_label
                                                        : risk.assignee_name_en ||
                                                          risk.responsible_role_label}
                                                </p>
                                            </div>
                                            <span
                                                style={{
                                                    backgroundColor: sev.bg,
                                                    color: sev.text,
                                                }}
                                                className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"
                                            >
                                                {isAr
                                                    ? sev.labelAr
                                                    : sev.labelEn}{' '}
                                                {risk.risk_score}
                                            </span>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}

                        {/* Alerts strip */}
                        {(pendingApprovalsCount > 0 ||
                            overdueRisks.length > 0) && (
                            <div className="mt-3 space-y-2">
                                {pendingApprovalsCount > 0 && (
                                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-s-4 border-[#c2410c] bg-[#fff7ed] px-3 py-2 text-xs text-[#14232a] dark:bg-[#2b1a10] dark:text-[#f8e6d8]">
                                        <span className="inline-flex items-center gap-1.5 font-medium">
                                            <Clock
                                                className="size-3.5 shrink-0"
                                                aria-hidden="true"
                                            />
                                            {isAr
                                                ? `${pendingApprovalsCount} طلب بانتظار الاعتماد`
                                                : `${pendingApprovalsCount} pending approval request(s)`}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onNavigateTab('appr')
                                            }
                                            className="font-semibold underline"
                                        >
                                            {isAr
                                                ? 'افتح الموافقات'
                                                : 'Open Approvals'}
                                        </button>
                                    </div>
                                )}

                                {overdueRisks.length > 0 && (
                                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-s-4 border-[#c82333] bg-[#fff1f1] px-3 py-2 text-xs text-[#14232a] dark:bg-[#2a1719] dark:text-[#fbe4e6]">
                                        <span className="inline-flex items-center gap-1.5 font-medium">
                                            <AlertTriangle
                                                className="size-3.5 shrink-0"
                                                aria-hidden="true"
                                            />
                                            {isAr
                                                ? `${overdueRisks.length} خطر متأخر عن موعد الإقفال`
                                                : `${overdueRisks.length} overdue risk(s)`}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onNavigateTab('close')
                                            }
                                            className="font-semibold underline"
                                        >
                                            {isAr
                                                ? 'متابعة الإقفال'
                                                : 'Review SLA'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Top Actions Now */}
                        <h3 className="mt-5 text-base font-bold">
                            {isAr ? 'أهم الإجراءات الآن' : 'Top Priority Actions'}
                        </h3>
                        <ul className="mt-2 divide-y divide-[var(--marsad-line)]">
                            {top5.slice(0, 3).map((risk) => {
                                const isUrgent = risk.risk_score >= 20;
                                return (
                                    <li
                                        key={`act-${risk.id}`}
                                        className="flex items-start justify-between gap-3 py-2.5"
                                    >
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium">
                                                {isAr
                                                    ? risk.title_ar
                                                    : risk.title_en ||
                                                      risk.title_ar}
                                            </p>
                                            <p className="line-clamp-2 text-xs text-[var(--marsad-mute)]">
                                                {risk.treatment_plan} (
                                                {isAr ? 'المسؤول:' : 'Owner:'}{' '}
                                                {risk.responsible_role_label})
                                            </p>
                                        </div>
                                        <span
                                            style={{
                                                backgroundColor: isUrgent
                                                    ? '#c82333'
                                                    : '#c2410c',
                                                color: '#ffffff',
                                            }}
                                            className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"
                                        >
                                            {isUrgent
                                                ? isAr
                                                    ? 'عاجل جدًا'
                                                    : 'Very Urgent'
                                                : isAr
                                                  ? 'عاجل'
                                                  : 'Urgent'}
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>

                    <div className="mt-3 pt-2">
                        <button
                            type="button"
                            onClick={() => onNavigateTab('prio')}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--marsad-brand)] px-3.5 py-1.5 text-sm font-medium text-[var(--marsad-brand)] transition hover:bg-[var(--marsad-surface-tint)]"
                        >
                            <span>
                                {isAr ? 'كل الأولويات' : 'All Priorities'}
                            </span>
                            <DirArrow className="size-4" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Risks by Department Matrix */}
            <div className="marsad-card p-4 sm:p-6">
                <h3 className="mb-3 text-lg font-bold">
                    {isAr
                        ? 'المخاطر حسب الأقسام'
                        : 'Risks by Department Accountability Matrix'}
                </h3>
                <div className="overflow-x-auto">
                    <table className="marsad-stack-table w-full border-collapse text-sm">
                        <thead>
                            <tr className="border-b border-[var(--marsad-line)] text-xs text-[var(--marsad-mute)]">
                                <th className="px-2 py-2.5 text-start font-medium">
                                    {isAr ? 'القسم' : 'Department'}
                                </th>
                                <th className="px-2 py-2.5 text-start font-medium">
                                    {isAr ? 'مدير القسم' : 'Dept. Manager'}
                                </th>
                                <th className="px-2 py-2.5 text-start font-medium">
                                    {isAr ? 'مفتوحة' : 'Open'}
                                </th>
                                <th className="px-2 py-2.5 text-start font-medium">
                                    {isAr ? 'حرجة ومرتفعة' : 'Critical & High'}
                                </th>
                                <th className="px-2 py-2.5 text-start font-medium">
                                    {isAr ? 'متأخرة' : 'Overdue'}
                                </th>
                                <th className="px-2 py-2.5 text-start font-medium">
                                    {isAr ? 'بدون إسناد' : 'Unassigned'}
                                </th>
                                <th className="px-2 py-2.5 text-start font-medium">
                                    {isAr ? 'قيد الاعتماد' : 'Pending Approval'}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--marsad-line)]">
                            {departmentMatrix.map((row) => {
                                const mgr = isAr
                                    ? row.manager_name_ar
                                    : row.manager_name_en;
                                return (
                                    <tr key={row.id}>
                                        <td
                                            data-label={
                                                isAr ? 'القسم' : 'Department'
                                            }
                                            className="px-2 py-2.5 font-semibold"
                                        >
                                            {isAr ? row.name_ar : row.name_en}
                                        </td>
                                        <td
                                            data-label={
                                                isAr
                                                    ? 'مدير القسم'
                                                    : 'Dept. Manager'
                                            }
                                            className="px-2 py-2.5 text-[var(--marsad-mute)]"
                                        >
                                            {mgr || '—'}
                                        </td>
                                        <td
                                            data-label={
                                                isAr ? 'مفتوحة' : 'Open'
                                            }
                                            className="px-2 py-2.5 font-medium"
                                        >
                                            {row.open_count}
                                        </td>
                                        <td
                                            data-label={
                                                isAr
                                                    ? 'حرجة ومرتفعة'
                                                    : 'Critical & High'
                                            }
                                            className="px-2 py-2.5"
                                        >
                                            {row.critical_high_count}
                                        </td>
                                        <td
                                            data-label={
                                                isAr ? 'متأخرة' : 'Overdue'
                                            }
                                            className={`px-2 py-2.5 ${row.overdue_count > 0 ? 'font-bold text-[#c82333]' : ''}`}
                                        >
                                            {row.overdue_count}
                                        </td>
                                        <td
                                            data-label={
                                                isAr
                                                    ? 'بدون إسناد'
                                                    : 'Unassigned'
                                            }
                                            className="px-2 py-2.5"
                                        >
                                            {row.unassigned_count}
                                        </td>
                                        <td
                                            data-label={
                                                isAr
                                                    ? 'قيد الاعتماد'
                                                    : 'Pending Approval'
                                            }
                                            className="px-2 py-2.5"
                                        >
                                            {row.pending_approvals_count}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
