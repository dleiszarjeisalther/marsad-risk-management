import { router } from '@inertiajs/react';
import { Check, Download, Pencil, Save, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { store as storeReport } from '@/actions/App/Http/Controllers/Marsad/ReportDocumentController';
import {
    decide,
    updateMatrix,
} from '@/actions/App/Http/Controllers/Marsad/ApprovalController';
import { MarsadPagination } from '@/components/marsad/MarsadPagination';
import { getSeverityStyle, isExecutive } from '@/lib/marsad-i18n';
import {
    downloadReport,
    reportDisplayDate,
    reportFileDate,
} from '@/lib/marsad-report';
import type {
    ApprovalItem,
    AuditLogItem,
    AuthorityRuleItem,
    DepartmentItem,
    MarsadLocale,
    OrganizationData,
    ReportDocuments,
    RiskItem,
    UserItem,
} from '@/types/marsad';

interface ApprovalsTabProps {
    locale: MarsadLocale;
    activeUser: UserItem;
    approvals: ApprovalItem[];
    authorityRules: AuthorityRuleItem[];
    onNotify: (msg: string) => void;
}

export function ApprovalsTab({
    locale,
    activeUser,
    approvals,
    authorityRules,
    onNotify,
}: ApprovalsTabProps) {
    const isAr = locale !== 'en';
    const [filter, setFilter] = useState<'mine' | 'pending' | 'my' | 'all'>(
        'pending',
    );
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(8);
    const [notes, setNotes] = useState<Record<string, string>>({});

    const canDecideItem = (item: ApprovalItem): boolean => {
        if (item.decision !== 'PENDING') {
            return false;
        }
        if (item.requested_by === activeUser.id) {
            return false;
        }
        if (isExecutive(activeUser)) {
            return true;
        }
        if (activeUser.role === 'DEPT_MANAGER') {
            return (
                item.risk_score < 20 &&
                item.department_id === activeUser.department_id
            );
        }
        return false;
    };

    const awaitingMine = approvals.filter(canDecideItem).length;
    const allPending = approvals.filter((a) => a.decision === 'PENDING').length;
    const approvedCount = approvals.filter(
        (a) => a.decision === 'APPROVED',
    ).length;
    const rejectedCount = approvals.filter(
        (a) => a.decision === 'REJECTED',
    ).length;

    const visible = approvals.filter((item) => {
        if (filter === 'mine') {
            return canDecideItem(item);
        }
        if (filter === 'pending') {
            return item.decision === 'PENDING';
        }
        if (filter === 'my') {
            return item.requested_by === activeUser.id;
        }
        return true;
    });

    const safePage = Math.min(
        page,
        Math.max(1, Math.ceil(visible.length / pageSize)),
    );
    const paged = visible.slice((safePage - 1) * pageSize, safePage * pageSize);

    const handleDecision = (
        item: ApprovalItem,
        decision: 'APPROVED' | 'REJECTED',
    ) => {
        const note = (notes[item.id] ?? '').trim();
        if (decision === 'REJECTED' && !note) {
            onNotify(
                isAr
                    ? 'يرجى كتابة سبب الرفض أولًا'
                    : 'Please enter a rejection reason',
            );
            return;
        }

        router.post(
            decide.url(item.id),
            { decision, reviewer_note: note || null },
            {
                preserveScroll: true,
                onSuccess: () =>
                    onNotify(
                        decision === 'APPROVED'
                            ? isAr
                                ? 'تم الاعتماد بنجاح'
                                : 'Approval recorded'
                            : isAr
                              ? 'تم رفض الطلب'
                              : 'Request rejected',
                    ),
            },
        );
    };

    return (
        <div className="space-y-4">
            <div className="marsad-card p-4 sm:p-6">
                <h2 className="text-xl font-bold">
                    {isAr
                        ? 'سلسلة الموافقات والحوكمة'
                        : 'Approvals Queue & Governance Gates'}
                </h2>
                <p className="mt-1 text-sm text-[var(--marsad-mute)]">
                    {isAr
                        ? 'الإجراءات الحساسة (إقفال، حذف، تخفيض تقييم، تمديد موعد) لا تُنفذ إلا بعد اعتماد مسؤول مخوّل، ولا يعتمد الشخص طلبه بنفسه.'
                        : 'Sensitive risk transitions require independent managerial/executive approval. Self-approval is strictly blocked.'}
                </p>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="marsad-card p-4">
                    <div className="marsad-kpi-num text-3xl">
                        {awaitingMine}
                    </div>
                    <div className="mt-1 text-xs text-[var(--marsad-mute)]">
                        {isAr ? 'بانتظار موافقتك' : 'Awaiting My Action'}
                    </div>
                </div>
                <div className="marsad-card p-4">
                    <div className="marsad-kpi-num text-3xl">{allPending}</div>
                    <div className="mt-1 text-xs text-[var(--marsad-mute)]">
                        {isAr ? 'كل الطلبات المعلقة' : 'All Pending'}
                    </div>
                </div>
                <div className="marsad-card p-4">
                    <div className="marsad-kpi-num text-3xl">
                        {approvedCount}
                    </div>
                    <div className="mt-1 text-xs text-[var(--marsad-mute)]">
                        {isAr ? 'معتمدة' : 'Approved'}
                    </div>
                </div>
                <div className="marsad-card p-4">
                    <div className="marsad-kpi-num text-3xl">
                        {rejectedCount}
                    </div>
                    <div className="mt-1 text-xs text-[var(--marsad-mute)]">
                        {isAr ? 'مرفوضة' : 'Rejected'}
                    </div>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <select
                    value={filter}
                    onChange={(e) => {
                        setFilter(
                            e.target.value as 'mine' | 'pending' | 'my' | 'all',
                        );
                        setPage(1);
                    }}
                    className="min-h-[42px] rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                >
                    <option value="mine">
                        {isAr ? 'بانتظار موافقتي' : 'Awaiting My Approval'}
                    </option>
                    <option value="pending">
                        {isAr ? 'كل الطلبات المعلقة' : 'All Pending Requests'}
                    </option>
                    <option value="my">
                        {isAr ? 'طلباتي' : 'My Requests'}
                    </option>
                    <option value="all">
                        {isAr ? 'السجل الكامل' : 'Full History'}
                    </option>
                </select>
            </div>

            <div className="grid gap-3">
                {paged.length === 0 ? (
                    <div className="marsad-card p-8 text-center text-sm text-[var(--marsad-mute)]">
                        {isAr
                            ? 'لا توجد طلبات موافقة في هذا التصنيف.'
                            : 'No approval requests in this view.'}
                    </div>
                ) : (
                    paged.map((item) => {
                        const sev = getSeverityStyle(item.risk_score);
                        const canAct = canDecideItem(item);
                        return (
                            <div
                                key={item.id}
                                className="marsad-card space-y-3 p-4 sm:p-5"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-full bg-[var(--marsad-surface-tint)] px-3 py-0.5 text-xs font-semibold text-[var(--marsad-brand)]">
                                            {isAr
                                                ? item.approval_type_ar
                                                : item.approval_type_en}
                                        </span>
                                        <span
                                            style={{
                                                backgroundColor: sev.bg,
                                                color: sev.text,
                                            }}
                                            className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                                        >
                                            {isAr ? sev.labelAr : sev.labelEn}{' '}
                                            {item.risk_score}
                                        </span>
                                    </div>

                                    <span className="text-xs font-semibold text-[var(--marsad-mute)]">
                                        {isAr
                                            ? item.decision_ar
                                            : item.decision_en}
                                    </span>
                                </div>

                                <div>
                                    <h3 className="text-base font-bold">
                                        {isAr
                                            ? item.risk_title_ar
                                            : item.risk_title_en ||
                                              item.risk_title_ar}
                                    </h3>
                                    <p className="mt-0.5 text-xs text-[var(--marsad-mute)]">
                                        {isAr ? 'مقدم الطلب:' : 'Requested by:'}{' '}
                                        {isAr
                                            ? item.requester_name_ar
                                            : item.requester_name_en}
                                    </p>
                                </div>

                                {item.submission_note && (
                                    <p className="rounded-lg bg-[var(--marsad-surface-alt)] p-3 text-sm">
                                        {item.submission_note}
                                    </p>
                                )}

                                {item.reviewer_note && (
                                    <p className="text-xs text-[var(--marsad-mute)]">
                                        <strong>
                                            {isAr
                                                ? 'ملاحظة المراجع:'
                                                : 'Reviewer Note:'}
                                        </strong>{' '}
                                        {item.reviewer_note}
                                    </p>
                                )}

                                {canAct && (
                                    <div className="flex flex-wrap items-center gap-2 pt-1">
                                        <input
                                            type="text"
                                            value={notes[item.id] ?? ''}
                                            onChange={(e) =>
                                                setNotes((prev) => ({
                                                    ...prev,
                                                    [item.id]: e.target.value,
                                                }))
                                            }
                                            placeholder={
                                                isAr
                                                    ? 'ملاحظة الاعتماد أو سبب الرفض (إلزامي عند الرفض)'
                                                    : 'Review note (required for rejection)'
                                            }
                                            className="min-h-[40px] min-w-[220px] flex-1 rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleDecision(item, 'APPROVED')
                                            }
                                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#1e7e52] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90"
                                        >
                                            <Check
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                {isAr ? 'اعتماد' : 'Approve'}
                                            </span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleDecision(item, 'REJECTED')
                                            }
                                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#c82333] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90"
                                        >
                                            <X
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                {isAr ? 'رفض' : 'Reject'}
                                            </span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            <MarsadPagination
                locale={locale}
                totalItems={visible.length}
                currentPage={safePage}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                    setPageSize(size);
                    setPage(1);
                }}
            />

            {/* Authority Matrix */}
            <div className="marsad-card p-4 sm:p-6">
                <h3 className="text-lg font-bold">
                    {isAr ? 'مصفوفة الصلاحيات' : 'Governance Authority Matrix'}
                </h3>
                <p className="mt-1 text-xs text-[var(--marsad-mute)]">
                    {isExecutive(activeUser)
                        ? isAr
                            ? 'يمكنك تعديل مسار الاعتماد لكل إجراء بصفتك من الإدارة العليا / مسؤول المخاطر.'
                            : 'You may adjust approval chain depth as an authorized executive.'
                        : isAr
                          ? 'الاطلاع فقط؛ التعديل متاح لمسؤول المخاطر والإدارة العليا.'
                          : 'Read-only view; modifications restricted to executives.'}
                </p>

                <div className="mt-3 overflow-x-auto">
                    <table className="marsad-stack-table w-full border-collapse text-sm">
                        <thead>
                            <tr className="border-b border-[var(--marsad-line)] text-xs text-[var(--marsad-mute)]">
                                <th className="px-2 py-2 text-start font-medium">
                                    {isAr ? 'الإجراء' : 'Procedure'}
                                </th>
                                <th className="px-2 py-2 text-start font-medium">
                                    {isAr ? 'سلسلة الموافقة' : 'Approval Chain'}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--marsad-line)]">
                            {authorityRules.map((rule) => (
                                <tr key={rule.id}>
                                    <td
                                        data-label={
                                            isAr ? 'الإجراء' : 'Procedure'
                                        }
                                        className="px-2 py-2.5 font-medium"
                                    >
                                        {isAr ? rule.label_ar : rule.label_en}
                                    </td>
                                    <td
                                        data-label={
                                            isAr
                                                ? 'سلسلة الموافقة'
                                                : 'Approval Chain'
                                        }
                                        className="px-2 py-2.5"
                                    >
                                        <select
                                            disabled={!isExecutive(activeUser)}
                                            value={rule.approval_levels}
                                            onChange={(e) =>
                                                router.patch(
                                                    updateMatrix.url(rule.id),
                                                    {
                                                        approval_levels: Number(
                                                            e.target.value,
                                                        ),
                                                    },
                                                    { preserveScroll: true },
                                                )
                                            }
                                            className="min-h-[38px] rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-2.5 text-xs disabled:opacity-70"
                                        >
                                            <option value={1}>
                                                {isAr
                                                    ? 'مسؤول المخاطر / مدير القسم'
                                                    : 'Risk Officer / Dept Manager'}
                                            </option>
                                            <option value={2}>
                                                {isAr
                                                    ? 'مسؤول المخاطر ← الإدارة العليا'
                                                    : 'Risk Officer → General Manager'}
                                            </option>
                                        </select>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

interface InternalAuditTabProps {
    locale: MarsadLocale;
    organization: OrganizationData;
    onNotify: (message: string) => void;
    activeUser: UserItem;
    auditLogs: AuditLogItem[];
    departments: DepartmentItem[];
    risks: RiskItem[];
    reportDocuments: ReportDocuments;
}

export function InternalAuditTab({
    locale,
    organization,
    onNotify,
    activeUser,
    auditLogs,
    departments,
    risks,
    reportDocuments,
}: InternalAuditTabProps) {
    const isAr = locale !== 'en';
    const [actionFilter, setActionFilter] = useState('');
    const [deptFilter, setDeptFilter] = useState('');
    const [query, setQuery] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const actionTypes = useMemo(
        () => Array.from(new Set(auditLogs.map((l) => l.action_type))),
        [auditLogs],
    );

    const filtered = auditLogs.filter((log) => {
        if (actionFilter && log.action_type !== actionFilter) {
            return false;
        }
        if (deptFilter && log.department_id !== deptFilter) {
            return false;
        }
        if (query.trim()) {
            const q = query.trim().toLowerCase();
            const text = [
                log.description ?? '',
                log.risk_title_ar ?? '',
                log.actor_name_ar,
                log.action_type,
            ]
                .join(' ')
                .toLowerCase();
            if (!text.includes(q)) {
                return false;
            }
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

    const activeRisks = risks.filter((risk) => risk.status !== 'CLOSED');
    const unassignedRisks = activeRisks.filter(
        (risk) => risk.assignee_user_id === null,
    );
    const criticalNotStarted = activeRisks.filter(
        (risk) => risk.risk_score >= 20 && risk.status === 'OPEN',
    );
    const reviewFlags = unassignedRisks.length + criticalNotStarted.length;
    const [downloading, setDownloading] = useState(false);
    const auditStart = new Date();
    auditStart.setHours(0, 0, 0, 0);
    auditStart.setDate(auditStart.getDate() - auditStart.getDay());
    const auditEnd = new Date(auditStart);
    auditEnd.setDate(auditEnd.getDate() + 6);
    auditEnd.setHours(23, 59, 59, 999);
    const period = `${reportDisplayDate(auditStart)} – ${reportDisplayDate(auditEnd)}`;
    const periodLogs = auditLogs.filter(
        (log) =>
            log.created_at &&
            new Date(log.created_at) >= auditStart &&
            new Date(log.created_at) <= auditEnd,
    );
    const actionCounts = Object.entries(
        periodLogs.reduce<Record<string, number>>((counts, log) => {
            counts[log.action_type] = (counts[log.action_type] ?? 0) + 1;
            return counts;
        }, {}),
    )
        .map(([action, count]) => `${action}: ${count}`)
        .join(' | ');
    const actors = [
        ...new Set(
            periodLogs.map((log) =>
                isAr ? log.actor_name_ar : log.actor_name_en,
            ),
        ),
    ].join(isAr ? '، ' : ', ');
    const today = new Date().toLocaleDateString('en-CA');
    const overdue = activeRisks.filter(
        (risk) => risk.closing_date && risk.closing_date < today,
    ).length;
    const preparer = isAr
        ? `${activeUser.name_ar} – ${activeUser.role_ar}`
        : `${activeUser.name} – ${activeUser.role_en}`;
    const auditReport = isAr
        ? [
              `${organization.name_ar} | الفترة: ${period}`,
              `النطاق: مراجعة أعمال مسؤول المخاطر خلال الفترة ووضع سجل المخاطر بتاريخ ${reportDisplayDate()}`,
              '',
              'أولًا: الرأي العام',
              reviewFlags
                  ? 'تشير الاستثناءات الآلية إلى الحاجة إلى تحسين المتابعة. يخضع الرأي النهائي لاعتماد المدقق الداخلي.'
                  : 'لم تُرصد استثناءات آلية من الفحوص الحالية. يخضع الرأي النهائي لاعتماد المدقق الداخلي.',
              '',
              'ثانيًا: ملخص النشاط',
              `إجمالي النشاطات: ${periodLogs.length} | ${actionCounts || 'لا توجد نشاطات خلال الفترة'}`,
              'قرارات مراجعة المدقق وملاحظاته: غير مسجلة في النظام.',
              '',
              'ثالثًا: وضع السجل',
              `مخاطر مفتوحة: ${activeRisks.length} | متأخرة عن الإقفال: ${overdue} | مغلقة: ${risks.length - activeRisks.length}`,
              '',
              'رابعًا: ملاحظات المراجعة',
              'لا تتوفر ملاحظات معتمدة من المدقق الداخلي.',
              '',
              'خامسًا: ملاحظات آلية (استثناءات)',
              `مخاطر بدون مسؤول: ${unassignedRisks.length}`,
              `مخاطر حرجة لم تبدأ معالجتها: ${criticalNotStarted.length}`,
              '',
              'سادسًا: التوصيات',
              reviewFlags
                  ? 'تعيين مالك لكل خطر بدون مسؤول ومتابعة المخاطر الحرجة أسبوعيًا.'
                  : 'الاستمرار في المتابعة الدورية وتوثيق قرارات المراجعة.',
              '',
              `منفذو النشاطات خلال الفترة: ${actors || 'لا يوجد'}`,
              `أعدّه: ${preparer}`,
              `المدقق الداخلي: __________   التوقيع: __________   التاريخ: ${reportDisplayDate()}`,
          ].join('\n')
        : [
              `${organization.name_en} | Period: ${period}`,
              `Scope: risk-owner activity during the period and register status as of ${reportDisplayDate()}`,
              '',
              '1. Overall Opinion',
              reviewFlags
                  ? 'Automated exceptions indicate follow-up is needed. Final opinion is subject to internal auditor approval.'
                  : 'No exceptions were detected by the current checks. Final opinion is subject to internal auditor approval.',
              '',
              '2. Activity Summary',
              `Total activities: ${periodLogs.length} | ${actionCounts || 'No activity during this period'}`,
              'Auditor review decisions and observations: not recorded in the system.',
              '',
              '3. Register Status',
              `Open: ${activeRisks.length} | Overdue: ${overdue} | Closed: ${risks.length - activeRisks.length}`,
              '',
              '4. Reviewer Observations',
              'No approved internal auditor observations are available.',
              '',
              '5. Automatic Exceptions',
              `Unassigned risks: ${unassignedRisks.length}`,
              `Critical risks not started: ${criticalNotStarted.length}`,
              '',
              '6. Recommendations',
              reviewFlags
                  ? 'Assign an owner to every unassigned risk and review critical risks weekly.'
                  : 'Continue periodic monitoring and document review decisions.',
              '',
              `Responsible actors during the period: ${actors || 'None'}`,
              `Prepared by: ${preparer}`,
              `Internal auditor: __________   Signature: __________   Date: ${reportDisplayDate()}`,
          ].join('\n');

    const [reportDraft, setReportDraft] = useState(
        reportDocuments.audit ?? auditReport,
    );
    const [savedDraft, setSavedDraft] = useState(
        reportDocuments.audit ?? auditReport,
    );
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [isSaved, setIsSaved] = useState(reportDocuments.audit !== null);
    const [saveError, setSaveError] = useState(false);
    const canEdit = isExecutive(activeUser) || activeUser.role === 'AUDITOR';

    useEffect(() => {
        const content = reportDocuments.audit ?? auditReport;
        setReportDraft(content);
        setSavedDraft(content);
        setIsSaved(reportDocuments.audit !== null);
        setIsEditing(false);
        setSaveError(false);
    }, [locale, reportDocuments.audit, auditReport]);

    const saveAuditReport = () => {
        setSaving(true);
        setSaveError(false);
        router.post(
            storeReport.url(),
            {
                report_type: 'audit',
                locale,
                content: reportDraft,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSavedDraft(reportDraft);
                    setIsSaved(true);
                    setIsEditing(false);
                    onNotify(
                        isAr ? 'تم حفظ تقرير المراجعة' : 'Audit report saved',
                    );
                },
                onError: () => setSaveError(true),
                onFinish: () => setSaving(false),
            },
        );
    };

    const exportPdf = async () => {
        setDownloading(true);
        try {
            await downloadReport({
                title: isAr
                    ? 'تقرير المراجعة الداخلية'
                    : 'Internal Audit Report',
                text: reportDraft,
                subtitle: `${isAr ? organization.name_ar : organization.name_en} · ${preparer} · ${reportDisplayDate()}`,
                locale,
                compact: true,
                filename: `${isAr ? 'تقرير-المراجعة-الداخلية' : 'internal-audit-report'}-${reportFileDate()}`,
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
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl font-bold">
                        {isAr ? 'المراجعة الداخلية' : 'Internal Audit'}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--marsad-mute)]">
                        {isAr
                            ? 'توثيق زمني كامل لكل إنشاء، تعديل تقييم، إسناد، موافقة، أو حذف ناعم مع اللقطات قبل وبعد التغيير.'
                            : 'Tamper-evident chronological history with actor identity and before/after JSON snapshots.'}
                    </p>
                </div>

                <button
                    type="button"
                    onClick={exportPdf}
                    disabled={downloading}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--marsad-brand)] px-3.5 py-2 text-xs font-semibold text-[var(--marsad-brand)] transition hover:bg-[var(--marsad-surface-tint)]"
                >
                    <Download className="size-4" aria-hidden="true" />
                    <span>
                        {isAr
                            ? 'تنزيل تقرير المراجعة PDF'
                            : 'Download Internal Audit PDF'}
                    </span>
                </button>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                    [
                        periodLogs.length,
                        isAr ? 'نشاط خلال الفترة' : 'Activities this week',
                    ],
                    ['—', isAr ? 'تحتاج مراجعة' : 'Needs review'],
                    ['—', isAr ? 'تمت مراجعتها' : 'Reviewed'],
                    [reviewFlags, isAr ? 'ملاحظات مفتوحة' : 'Open findings'],
                ].map(([value, label]) => (
                    <div key={String(label)} className="marsad-card p-4">
                        <div className="marsad-kpi-num text-2xl">{value}</div>
                        <div className="mt-1 text-xs text-[var(--marsad-mute)]">
                            {label}
                        </div>
                    </div>
                ))}
            </div>

            <div className="marsad-card mb-4 p-4 sm:p-6">
                <h3 className="text-lg font-bold">
                    {isAr
                        ? 'ملاحظات آلية على السجل'
                        : 'Automated Register Findings'}
                </h3>
                <p className="mt-1 text-sm text-[var(--marsad-mute)]">
                    {isAr
                        ? 'استثناءات يكتشفها البرنامج تلقائيًا في وضع السجل الحالي.'
                        : 'Exceptions detected automatically from the current register state.'}
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <div className="rounded-xl border-s-4 border-[#c82333] bg-[#fff1f1] p-3 text-sm dark:bg-[#2a1719]">
                        <strong>
                            {isAr
                                ? `مخاطر بدون مسؤول (${unassignedRisks.length})`
                                : `Unassigned risks (${unassignedRisks.length})`}
                        </strong>
                    </div>
                    <div className="rounded-xl border-s-4 border-[#c82333] bg-[#fff1f1] p-3 text-sm dark:bg-[#2a1719]">
                        <strong>
                            {isAr
                                ? `مخاطر حرجة لم تبدأ (${criticalNotStarted.length})`
                                : `Critical risks not started (${criticalNotStarted.length})`}
                        </strong>
                    </div>
                </div>
            </div>

            <div className="marsad-card mb-4 p-4 sm:p-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg font-bold">
                        {isAr
                            ? 'تقرير المراجعة الداخلية'
                            : 'Internal Audit Report'}
                    </h3>
                    <button
                        type="button"
                        onClick={exportPdf}
                        disabled={downloading}
                        className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--marsad-brand)] px-3 py-2 text-xs font-semibold text-white dark:text-[#0d1417]"
                    >
                        <Download className="size-4" aria-hidden="true" />
                        {downloading
                            ? isAr
                                ? 'جارٍ التجهيز…'
                                : 'Preparing…'
                            : isAr
                              ? 'تنزيل PDF'
                              : 'Download PDF'}
                    </button>
                    {canEdit && !isEditing && (
                        <button
                            type="button"
                            onClick={() => {
                                setReportDraft(savedDraft);
                                setSaveError(false);
                                setIsEditing(true);
                            }}
                            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--marsad-line)] px-3 py-2 text-sm font-medium transition hover:bg-[var(--marsad-surface-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--marsad-brand)]"
                        >
                            <Pencil className="size-4" aria-hidden="true" />
                            <span>
                                {isAr ? 'تعديل التقرير' : 'Edit report'}
                            </span>
                        </button>
                    )}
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
                            htmlFor="audit-report-content"
                            className="sr-only"
                        >
                            {isAr
                                ? 'محتوى تقرير المراجعة الداخلية'
                                : 'Internal audit report content'}
                        </label>
                        <textarea
                            id="audit-report-content"
                            dir={isAr ? 'rtl' : 'ltr'}
                            value={reportDraft}
                            maxLength={50000}
                            onChange={(event) =>
                                setReportDraft(event.target.value)
                            }
                            className="min-h-[28rem] w-full resize-y rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-surface-alt)] p-4 text-base leading-7 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--marsad-brand)]"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="text-sm text-[var(--marsad-mute)]">
                                {reportDraft.length.toLocaleString(locale)} /
                                50,000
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
                                    onClick={saveAuditReport}
                                    disabled={saving || !reportDraft.trim()}
                                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--marsad-brand)] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60 dark:text-[#0d1417]"
                                >
                                    <Save
                                        className="size-4"
                                        aria-hidden="true"
                                    />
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
                    <pre className="rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-surface-alt)] p-4 text-base leading-7 whitespace-pre-wrap">
                        {reportDraft}
                    </pre>
                )}
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
                <input
                    type="search"
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setPage(1);
                    }}
                    placeholder={isAr ? 'بحث في السجل…' : 'Filter audit log…'}
                    className="min-h-[40px] min-w-[200px] flex-1 rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm sm:flex-none"
                />
                <select
                    value={actionFilter}
                    onChange={(e) => {
                        setActionFilter(e.target.value);
                        setPage(1);
                    }}
                    className="min-h-[40px] rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                >
                    <option value="">
                        {isAr ? 'كل الإجراءات' : 'All Actions'}
                    </option>
                    {actionTypes.map((a) => (
                        <option key={a} value={a}>
                            {a}
                        </option>
                    ))}
                </select>
                <select
                    value={deptFilter}
                    onChange={(e) => {
                        setDeptFilter(e.target.value);
                        setPage(1);
                    }}
                    className="min-h-[40px] rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                >
                    <option value="">
                        {isAr ? 'كل الأقسام' : 'All Departments'}
                    </option>
                    {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                            {isAr ? d.name_ar : d.name_en}
                        </option>
                    ))}
                </select>
            </div>

            <div className="overflow-x-auto">
                <table className="marsad-stack-table w-full border-collapse text-sm">
                    <thead>
                        <tr className="border-b border-[var(--marsad-line)] text-xs text-[var(--marsad-mute)]">
                            <th className="px-2 py-2 text-start font-medium">
                                {isAr ? 'التاريخ والوقت' : 'Timestamp'}
                            </th>
                            <th className="px-2 py-2 text-start font-medium">
                                {isAr ? 'الإجراء' : 'Action'}
                            </th>
                            <th className="px-2 py-2 text-start font-medium">
                                {isAr ? 'المستخدم' : 'Actor'}
                            </th>
                            <th className="px-2 py-2 text-start font-medium">
                                {isAr ? 'الخطر والتفاصيل' : 'Risk & Details'}
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--marsad-line)]">
                        {paged.map((log) => (
                            <tr key={log.id} className="align-top">
                                <td
                                    data-label={isAr ? 'الوقت' : 'Time'}
                                    className="px-2 py-2.5 text-xs whitespace-nowrap text-[var(--marsad-mute)]"
                                >
                                    {log.created_at
                                        ? new Date(
                                              log.created_at,
                                          ).toLocaleString(
                                              isAr ? 'ar-SA' : 'en-US',
                                          )
                                        : '—'}
                                </td>
                                <td
                                    data-label={isAr ? 'الإجراء' : 'Action'}
                                    className="px-2 py-2.5"
                                >
                                    <span className="rounded-md bg-[var(--marsad-surface-tint)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--marsad-brand)]">
                                        {log.action_type}
                                    </span>
                                </td>
                                <td
                                    data-label={isAr ? 'المستخدم' : 'Actor'}
                                    className="px-2 py-2.5 text-xs font-medium"
                                >
                                    {isAr
                                        ? log.actor_name_ar
                                        : log.actor_name_en}
                                </td>
                                <td
                                    data-label={isAr ? 'التفاصيل' : 'Details'}
                                    className="px-2 py-2.5 text-xs"
                                >
                                    <p className="font-semibold">
                                        {log.description}
                                    </p>
                                    {log.risk_title_ar && (
                                        <p className="text-[var(--marsad-mute)]">
                                            {isAr
                                                ? log.risk_title_ar
                                                : log.risk_title_en ||
                                                  log.risk_title_ar}
                                        </p>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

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
    );
}
