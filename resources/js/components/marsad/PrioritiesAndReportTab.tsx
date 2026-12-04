import { router } from '@inertiajs/react';
import { Copy, Download, Pencil, Save, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MarsadPagination } from '@/components/marsad/MarsadPagination';
import { store as storeReport } from '@/actions/App/Http/Controllers/Marsad/ReportDocumentController';
import { updateCash } from '@/actions/App/Http/Controllers/Marsad/WorkspaceSetupController';
import { formatNumber, getSeverityStyle, isLead } from '@/lib/marsad-i18n';
import {
    downloadReport,
    reportDisplayDate,
    reportFileDate,
} from '@/lib/marsad-report';
import type {
    DepartmentMatrixRow,
    CommitmentSummary,
    MarsadLocale,
    OrganizationData,
    ReportDocuments,
    RiskItem,
    UserItem,
} from '@/types/marsad';

interface PrioritiesTabProps {
    locale: MarsadLocale;
    organization: OrganizationData;
    activeUser: UserItem;
    risks: RiskItem[];
    onNotify: (msg: string) => void;
}

export function PrioritiesTab({
    locale,
    organization,
    activeUser,
    risks,
    onNotify,
}: PrioritiesTabProps) {
    const isAr = locale !== 'en';
    const [cash, setCash] = useState(String(organization.available_cash ?? 0));
    const [payroll, setPayroll] = useState(
        String(organization.monthly_payroll ?? 0),
    );
    const [urgencyFilter, setUrgencyFilter] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const activeRisks = risks
        .filter((r) => r.status !== 'CLOSED')
        .sort((a, b) => b.risk_score - a.risk_score);

    const totalCost = activeRisks.reduce(
        (sum, r) => sum + (r.mitigation_cost || 0),
        0,
    );
    const cashVal = Number(cash) || 0;
    const payrollVal = Number(payroll) || 0;
    const threeMonthReserve = payrollVal * 3;
    const surplusAfterSpend = cashVal - totalCost;
    const reserveCoverageMonths =
        payrollVal > 0 ? (surplusAfterSpend / payrollVal).toFixed(1) : '—';

    const veryUrgentCount = activeRisks.filter(
        (r) => r.risk_score >= 20,
    ).length;

    const filtered = activeRisks.filter((r) => {
        if (urgencyFilter === 'very_urgent') {
            return r.risk_score >= 20;
        }
        if (urgencyFilter === 'urgent') {
            return r.risk_score >= 10 && r.risk_score < 20;
        }
        if (urgencyFilter === 'funded') {
            return (r.mitigation_cost || 0) > 0;
        }
        return true;
    });

    const safePage = Math.min(
        page,
        Math.max(1, Math.ceil(filtered.length / pageSize)),
    );
    const paged = filtered.slice(
        (safePage - 1) * pageSize,
        safePage * pageSize,
    );

    const saveCash = () => {
        router.post(
            updateCash.url(),
            { available_cash: cashVal, monthly_payroll: payrollVal },
            {
                preserveScroll: true,
                onSuccess: () =>
                    onNotify(
                        isAr
                            ? 'تم تحديث الرصيد الاحتياطي'
                            : 'Liquidity reserve updated',
                    ),
            },
        );
    };

    return (
        <div className="space-y-4">
            <div className="marsad-card p-4 sm:p-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold">
                            {isAr
                                ? 'الأولويات وخطة العمل والسيولة'
                                : 'Priorities, Action Plan & Liquidity Reserve'}
                        </h2>
                        <p className="mt-1 text-sm text-[var(--marsad-mute)]">
                            {isAr
                                ? 'مرتبة حسب الأثر × الاستعجال، مع التحقق من قاعدة احتياطي 3 أشهر رواتب (BR-RULE-04).'
                                : 'Ranked by Impact × Urgency with 3-month payroll liquidity reserve verification (BR-RULE-04).'}
                        </p>
                    </div>

                    {isLead(activeUser) && (
                        <div className="flex flex-wrap items-end gap-2">
                            <div>
                                <label
                                    htmlFor="cash-input"
                                    className="mb-1 block text-xs font-medium"
                                >
                                    {isAr
                                        ? 'الرصيد المتاح (ريال)'
                                        : 'Available Cash (SAR)'}
                                </label>
                                <input
                                    id="cash-input"
                                    type="number"
                                    value={cash}
                                    onChange={(e) => setCash(e.target.value)}
                                    className="min-h-[40px] w-40 rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                                />
                            </div>
                            <div>
                                <label
                                    htmlFor="payroll-input"
                                    className="mb-1 block text-xs font-medium"
                                >
                                    {isAr
                                        ? 'الرواتب الشهرية (ريال)'
                                        : 'Monthly Payroll (SAR)'}
                                </label>
                                <input
                                    id="payroll-input"
                                    type="number"
                                    value={payroll}
                                    onChange={(e) => setPayroll(e.target.value)}
                                    className="min-h-[40px] w-40 rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={saveCash}
                                className="min-h-[40px] rounded-xl bg-[var(--marsad-brand)] px-4 py-2 text-xs font-semibold text-white dark:text-[#0d1417]"
                            >
                                {isAr ? 'حفظ' : 'Save'}
                            </button>
                        </div>
                    )}
                </div>

                {payrollVal > 0 && surplusAfterSpend < threeMonthReserve && (
                    <div className="mt-4 rounded-xl border-s-4 border-[#c82333] bg-[#fff1f1] p-3 text-sm text-[#14232a] dark:bg-[#2a1719] dark:text-[#fbe4e6]">
                        {isAr
                            ? `تنبيه السيولة: الفائض بعد الصرف (${formatNumber(surplusAfterSpend)} ريال) أقل من احتياطي 3 أشهر رواتب (${formatNumber(threeMonthReserve)} ريال).`
                            : `Liquidity Alert: Post-mitigation surplus (${formatNumber(surplusAfterSpend)} SAR) is below the 3-month payroll reserve (${formatNumber(threeMonthReserve)} SAR).`}
                    </div>
                )}
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="marsad-card p-4">
                    <div
                        className="marsad-kpi-num text-3xl"
                        style={{
                            color:
                                veryUrgentCount > 0
                                    ? 'var(--marsad-acc)'
                                    : 'inherit',
                        }}
                    >
                        {veryUrgentCount}
                    </div>
                    <div className="mt-1 text-xs text-[var(--marsad-mute)]">
                        {isAr ? 'إجراء عاجل جدًا' : 'Very Urgent Actions'}
                    </div>
                </div>
                <div className="marsad-card p-4">
                    <div className="marsad-kpi-num text-3xl">
                        {formatNumber(totalCost)}
                    </div>
                    <div className="mt-1 text-xs text-[var(--marsad-mute)]">
                        {isAr
                            ? 'المطلوب لمعالجة المخاطر (ريال)'
                            : 'Mitigation Budget (SAR)'}
                    </div>
                </div>
                <div className="marsad-card p-4">
                    <div className="marsad-kpi-num text-3xl">
                        {formatNumber(surplusAfterSpend)}
                    </div>
                    <div className="mt-1 text-xs text-[var(--marsad-mute)]">
                        {isAr
                            ? `الفائض بعد الصرف (${reserveCoverageMonths} شهر رواتب)`
                            : `Surplus (${reserveCoverageMonths} mo payroll)`}
                    </div>
                </div>
                <div className="marsad-card p-4">
                    <div className="marsad-kpi-num text-3xl">
                        {formatNumber(organization.overdue_fees_total)}
                    </div>
                    <div className="mt-1 text-xs text-[var(--marsad-mute)]">
                        {isAr
                            ? 'أتعاب متأخرة التحصيل (ريال)'
                            : 'Overdue Fee Arrears (SAR)'}
                    </div>
                </div>
            </div>

            <div className="marsad-card p-4 sm:p-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg font-bold">
                        {isAr ? 'قائمة الإجراءات' : 'Prioritized Action Queue'}
                    </h3>
                    <select
                        value={urgencyFilter}
                        onChange={(e) => {
                            setUrgencyFilter(e.target.value);
                            setPage(1);
                        }}
                        className="min-h-[40px] rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                    >
                        <option value="">{isAr ? 'الكل' : 'All'}</option>
                        <option value="very_urgent">
                            {isAr ? 'عاجل جدًا' : 'Very Urgent'}
                        </option>
                        <option value="urgent">
                            {isAr ? 'عاجل' : 'Urgent'}
                        </option>
                        <option value="funded">
                            {isAr ? 'يتطلب صرفًا ماليًا' : 'Requires Budget'}
                        </option>
                    </select>
                </div>

                <ul className="divide-y divide-[var(--marsad-line)]">
                    {paged.map((risk) => {
                        const sev = getSeverityStyle(risk.risk_score);
                        const isVeryUrgent = risk.risk_score >= 20;
                        return (
                            <li
                                key={risk.id}
                                className="flex flex-wrap items-center justify-between gap-3 py-3"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold">
                                        {isAr
                                            ? risk.title_ar
                                            : risk.title_en || risk.title_ar}
                                    </p>
                                    <p className="mt-0.5 text-xs text-[var(--marsad-mute)]">
                                        {risk.treatment_plan} ·{' '}
                                        {isAr ? 'المسؤول:' : 'Owner:'}{' '}
                                        {risk.responsible_role_label} ·{' '}
                                        {isAr ? 'الموعد:' : 'Due:'}{' '}
                                        {risk.closing_date ?? '—'}
                                        {risk.mitigation_cost > 0
                                            ? ` · ${formatNumber(risk.mitigation_cost)} ${isAr ? 'ريال' : 'SAR'}`
                                            : ''}
                                    </p>
                                </div>
                                <span
                                    style={{
                                        backgroundColor: isVeryUrgent
                                            ? '#c82333'
                                            : sev.bg,
                                        color: isVeryUrgent
                                            ? '#ffffff'
                                            : sev.text,
                                    }}
                                    className="rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap"
                                >
                                    {isVeryUrgent
                                        ? isAr
                                            ? 'عاجل جدًا'
                                            : 'Very Urgent'
                                        : risk.risk_score >= 10
                                          ? isAr
                                              ? 'عاجل'
                                              : 'Urgent'
                                          : isAr
                                            ? 'مهم'
                                            : 'Important'}
                                </span>
                            </li>
                        );
                    })}
                </ul>

                <MarsadPagination
                    locale={locale}
                    totalItems={filtered.length}
                    currentPage={safePage}
                    pageSize={pageSize}
                    onPageChange={setPage}
                    onPageSizeChange={(size) => {
                        setPageSize(size);
                        setPage(1);
                    }}
                />
            </div>
        </div>
    );
}

interface ManagementReportTabProps {
    locale: MarsadLocale;
    organization: OrganizationData;
    activeUser: UserItem;
    kpis: {
        total: number;
        critical: number;
        high: number;
        average_score: number;
    };
    risks: RiskItem[];
    departmentMatrix: DepartmentMatrixRow[];
    commitmentSummary: CommitmentSummary;
    reportDocuments: ReportDocuments;
    onNotify: (msg: string) => void;
}

export function ManagementReportTab({
    locale,
    organization,
    activeUser,
    kpis,
    risks,
    departmentMatrix: _departmentMatrix,
    commitmentSummary,
    reportDocuments,
    onNotify,
}: ManagementReportTabProps) {
    const isAr = locale !== 'en';
    const activeRisks = risks.filter((r) => r.status !== 'CLOSED');
    const prioritizedRisks = [...activeRisks].sort(
        (a, b) => b.risk_score - a.risk_score,
    );
    const top5 = prioritizedRisks.slice(0, 5);
    const actionRisks = prioritizedRisks.slice(0, 10);
    const avgCount = activeRisks.filter(
        (r) => r.risk_score >= 6 && r.risk_score <= 9,
    ).length;
    const lowCount = activeRisks.filter((r) => r.risk_score <= 5).length;
    const reportDate = reportDisplayDate();
    const [downloading, setDownloading] = useState(false);
    const financialAlerts =
        commitmentSummary.rows === 0
            ? isAr
                ? 'لم يتم رفع بيانات الصرف والالتزامات.'
                : 'No disbursements and commitments have been uploaded.'
            : isAr
              ? `البنود المستوردة: ${commitmentSummary.rows} | المستحق: ${formatNumber(commitmentSummary.outstanding_total)} ريال\nالمتأخر: ${formatNumber(commitmentSummary.overdue_total)} ريال | القادم: ${formatNumber(commitmentSummary.upcoming_total)} ريال`
              : `Imported items: ${commitmentSummary.rows} | Outstanding: SAR ${formatNumber(commitmentSummary.outstanding_total)}\nOverdue: SAR ${formatNumber(commitmentSummary.overdue_total)} | Upcoming: SAR ${formatNumber(commitmentSummary.upcoming_total)}`;
    const services = organization.specialty_tags
        .map((tag) => {
            const labels: Record<string, { ar: string; en: string }> = {
                common: { ar: 'المخاطر العامة للمكتب', en: 'Core firm risks' },
                arch: { ar: 'التصميم المعماري', en: 'Architectural design' },
                str: { ar: 'التصميم الإنشائي', en: 'Structural design' },
                mep: { ar: 'كهرباء وميكانيكا (MEP)', en: 'MEP engineering' },
                sup: { ar: 'الإشراف على التنفيذ', en: 'Site supervision' },
                lic: {
                    ar: 'التراخيص والخدمات البلدية',
                    en: 'Baladi licensing',
                },
                pm: {
                    ar: 'إدارة المشاريع والاستشارات',
                    en: 'Project management',
                },
            };

            return labels[tag]?.[isAr ? 'ar' : 'en'] ?? tag;
        })
        .join(isAr ? '، ' : ', ');

    const urgencyLabel = (score: number): string => {
        if (score >= 20) {
            return isAr ? 'عاجل جدًا' : 'Very Urgent';
        }

        if (score >= 10) {
            return isAr ? 'عاجل' : 'Urgent';
        }

        return isAr ? 'مهم' : 'Important';
    };

    const reportText = isAr
        ? [
              `تقرير المخاطر للإدارة العليا – ${organization.name_ar}`,
              `الخدمات: ${services || '—'}`,
              `أعدّه: ${activeUser.name_ar} – ${activeUser.role_ar} | التاريخ: ${reportDate}`,
              '',
              'أولًا: الملخص التنفيذي',
              `عدد المخاطر المسجلة: ${kpis.total}، منها ${activeRisks.length} مفتوحة أو قيد المعالجة.`,
              `حرجة: ${kpis.critical} | مرتفعة: ${kpis.high} | متوسطة: ${avgCount} | منخفضة: ${lowCount}`,
              '',
              'ثانيًا: أعلى المخاطر وخطط المعالجة',
              ...(top5.length === 0 ? ['لا توجد مخاطر مفتوحة.'] : []),
              ...top5.map(
                  (r, i) =>
                      `${i + 1}. ${r.title_ar} (${r.severity_ar} – ${r.risk_score} من 25)\n   المسؤول: ${r.responsible_role_label}\n   المعالجة: ${r.treatment_plan}\n   مؤشر المتابعة: ${r.indicator_text}`,
              ),
              '',
              'ثالثًا: خطة العمل حسب الأولوية',
              ...actionRisks.map(
                  (r, i) =>
                      `${i + 1}. [${urgencyLabel(r.risk_score)}] ${r.title_ar} – ${r.closing_date || '—'}\n   الإجراء: ${r.treatment_plan} (المسؤول: ${r.responsible_role_label})`,
              ),
              '',
              'رابعًا: تنبيهات البيانات المرفوعة',
              financialAlerts,
              '',
              'التوصية',
              `معالجة المخاطر الحرجة (${kpis.critical}) بشكل عاجل خلال 30 يوم، ومتابعتها أسبوعيًا مع الإدارة العليا.`,
              'تحديث سجل المخاطر شهريًا ومراجعة تنبيهات البيانات المالية والإدارية. لا تتغير درجات المخاطر تلقائيًا عند رفع البيانات.',
              '',
              `أعدّه: ${activeUser.name_ar} – ${activeUser.role_ar}    التوقيع: ____________________`,
          ].join('\n')
        : [
              `Executive Management Risk Report – ${organization.name_en}`,
              `Services: ${services || '—'}`,
              `Prepared by: ${activeUser.name} – ${activeUser.role_en} | Date: ${reportDate}`,
              '',
              '1. Executive Summary',
              `Total registered risks: ${kpis.total}; ${activeRisks.length} open or under treatment.`,
              `Critical: ${kpis.critical} | High: ${kpis.high} | Average: ${avgCount} | Low: ${lowCount}`,
              '',
              '2. Top Risks & Mitigation Plans',
              ...(top5.length === 0 ? ['No open risks.'] : []),
              ...top5.map(
                  (r, i) =>
                      `${i + 1}. ${r.title_en || r.title_ar} (${r.severity_en} – ${r.risk_score}/25)\n   Owner: ${r.responsible_role_label}\n   Treatment: ${r.treatment_plan}\n   KRI: ${r.indicator_text}`,
              ),
              '',
              '3. Priority Action Plan',
              ...actionRisks.map(
                  (r, i) =>
                      `${i + 1}. [${urgencyLabel(r.risk_score)}] ${r.title_en || r.title_ar} – ${r.closing_date || '—'}\n   Action: ${r.treatment_plan} (Owner: ${r.responsible_role_label})`,
              ),
              '',
              '4. Uploaded Data Alerts',
              financialAlerts,
              '',
              '5. Recommendation',
              `Treat the ${kpis.critical} critical risk(s) urgently within 30 days and review progress weekly with executive management.`,
              'Update the register monthly and review financial and operational alerts. Uploading data does not automatically change risk scores.',
              '',
              `Prepared by: ${activeUser.name} – ${activeUser.role_en}    Signature: ____________________`,
          ].join('\n');

    const [reportDraft, setReportDraft] = useState(
        reportDocuments.management ?? reportText,
    );
    const [savedDraft, setSavedDraft] = useState(
        reportDocuments.management ?? reportText,
    );
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [isSaved, setIsSaved] = useState(reportDocuments.management !== null);
    const [saveError, setSaveError] = useState(false);
    const canEdit = activeUser.role !== 'RISK_OWNER';

    useEffect(() => {
        const content = reportDocuments.management ?? reportText;
        setReportDraft(content);
        setSavedDraft(content);
        setIsSaved(reportDocuments.management !== null);
        setIsEditing(false);
        setSaveError(false);
    }, [locale, reportDocuments.management, reportText]);

    const saveReport = () => {
        setSaving(true);
        setSaveError(false);
        router.post(
            storeReport.url(),
            {
                report_type: 'management',
                locale,
                content: reportDraft,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSavedDraft(reportDraft);
                    setIsSaved(true);
                    setIsEditing(false);
                    onNotify(isAr ? 'تم حفظ التقرير' : 'Report saved');
                },
                onError: () => setSaveError(true),
                onFinish: () => setSaving(false),
            },
        );
    };

    const handleCopy = async () => {
        await navigator.clipboard.writeText(reportDraft);
        onNotify(
            isAr ? 'تم نسخ التقرير إلى الحافظة' : 'Report copied to clipboard',
        );
    };

    const handleDownload = async () => {
        setDownloading(true);
        try {
            await downloadReport({
                title: isAr
                    ? 'تقرير المخاطر للإدارة العليا'
                    : 'Management Risk Report',
                text: reportDraft,
                subtitle: `${isAr ? organization.name_ar : organization.name_en} · ${isAr ? activeUser.name_ar : activeUser.name} - ${isAr ? activeUser.role_ar : activeUser.role_en} · ${reportDate}`,
                locale,
                filename: `${isAr ? 'تقرير-المخاطر' : 'risk-report'}-${reportFileDate()}`,
            });
        } catch {
            onNotify(
                isAr
                    ? 'تعذر تنزيل التقرير. حاول مرة أخرى.'
                    : 'Unable to download the report. Please try again.',
            );
        } finally {
            setDownloading(false);
        }
    };

    return (
        <div className="marsad-card p-4 sm:p-6">
            <div className="mb-5 overflow-hidden rounded-2xl bg-[#0f3d4a] text-white">
                <div className="flex items-center justify-between gap-4 px-5 py-5 sm:px-7">
                    <div>
                        <p className="text-xs font-semibold tracking-[0.18em] text-[#9ed5df]">
                            MARSAD
                        </p>
                        <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">
                            {isAr
                                ? 'تقرير المخاطر للإدارة العليا'
                                : 'Executive Management Risk Report'}
                        </h2>
                        <p className="mt-1 text-sm text-[#cfe3e8]">
                            {isAr ? organization.name_ar : organization.name_en}
                        </p>
                    </div>
                    <div className="hidden text-end text-xs text-[#cfe3e8] sm:block">
                        <p>{reportDate}</p>
                        <p className="mt-1">
                            {isAr ? activeUser.name_ar : activeUser.name}
                        </p>
                    </div>
                </div>
            </div>
            <div className="marsad-no-print mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl font-bold">
                        {isAr
                            ? 'تقرير المخاطر للإدارة العليا'
                            : 'Executive Management Report'}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--marsad-mute)]">
                        {isAr
                            ? 'ملخص تنفيذي جاهز للتنزيل والمشاركة مع الإدارة العليا.'
                            : 'Consolidated board-ready summary for leadership review.'}
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    {canEdit && !isEditing && (
                        <button
                            type="button"
                            onClick={() => {
                                setReportDraft(savedDraft);
                                setSaveError(false);
                                setIsEditing(true);
                            }}
                            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--marsad-line)] px-4 py-2 text-sm font-medium transition hover:bg-[var(--marsad-surface-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--marsad-brand)]"
                        >
                            <Pencil className="size-4" aria-hidden="true" />
                            <span>
                                {isAr ? 'تعديل التقرير' : 'Edit report'}
                            </span>
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={handleDownload}
                        disabled={downloading}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--marsad-brand)] px-4 py-2 text-sm font-semibold text-white dark:text-[#0d1417]"
                    >
                        <Download className="size-4" aria-hidden="true" />
                        <span>
                            {downloading
                                ? isAr
                                    ? 'جارٍ التجهيز…'
                                    : 'Preparing…'
                                : isAr
                                  ? 'تنزيل PDF'
                                  : 'Download PDF'}
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={handleCopy}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--marsad-line)] px-4 py-2 text-sm font-medium"
                    >
                        <Copy className="size-4" aria-hidden="true" />
                        <span>{isAr ? 'نسخ التقرير' : 'Copy Report'}</span>
                    </button>
                </div>
            </div>

            {isSaved && !isEditing && (
                <p
                    className="mb-3 text-sm text-[var(--marsad-mute)]"
                    role="status"
                >
                    {isAr
                        ? 'تم حفظ نسخة مخصصة من هذا التقرير.'
                        : 'A customized version of this report is saved.'}
                </p>
            )}
            {saveError && (
                <p
                    className="mb-3 text-sm text-red-700 dark:text-red-300"
                    role="alert"
                >
                    {isAr
                        ? 'تعذر حفظ التقرير. تحقق من المحتوى وحاول مجددًا.'
                        : 'The report could not be saved. Check the content and try again.'}
                </p>
            )}
            {isEditing ? (
                <div className="space-y-3">
                    <label
                        htmlFor="management-report-content"
                        className="sr-only"
                    >
                        {isAr
                            ? 'محتوى تقرير الإدارة'
                            : 'Management report content'}
                    </label>
                    <textarea
                        id="management-report-content"
                        dir={isAr ? 'rtl' : 'ltr'}
                        value={reportDraft}
                        maxLength={50000}
                        onChange={(event) => setReportDraft(event.target.value)}
                        className="min-h-[28rem] w-full resize-y rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-surface-alt)] p-4 text-base leading-7 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--marsad-brand)]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm text-[var(--marsad-mute)]">
                            {reportDraft.length.toLocaleString(locale)} / 50,000
                        </p>
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setReportDraft(savedDraft);
                                    setIsEditing(false);
                                    setSaveError(false);
                                }}
                                disabled={saving}
                                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--marsad-line)] px-4 py-2 text-sm font-medium disabled:opacity-60"
                            >
                                <X className="size-4" aria-hidden="true" />
                                <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
                            </button>
                            <button
                                type="button"
                                onClick={saveReport}
                                disabled={saving || !reportDraft.trim()}
                                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--marsad-brand)] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60 dark:text-[#0d1417]"
                            >
                                <Save className="size-4" aria-hidden="true" />
                                <span>
                                    {saving
                                        ? isAr
                                            ? 'جارٍ الحفظ…'
                                            : 'Saving…'
                                        : isAr
                                          ? 'حفظ التغييرات'
                                          : 'Save changes'}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <pre className="max-h-[70vh] overflow-auto rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-surface-alt)] p-5 text-base leading-8 font-[var(--font-sans)] whitespace-pre-wrap">
                    {reportDraft}
                </pre>
            )}
        </div>
    );
}
