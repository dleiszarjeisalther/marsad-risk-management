import { router } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Plus, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MarsadPagination } from '@/components/marsad/MarsadPagination';
import { getSeverityStyle, isExecutive, isLead } from '@/lib/marsad-i18n';
import { update } from '@/routes/marsad/risks';
import type {
    DepartmentItem,
    MarsadLocale,
    RiskItem,
    UserItem,
} from '@/types/marsad';

interface RiskRegisterTabProps {
    locale: MarsadLocale;
    activeUser: UserItem;
    risks: RiskItem[];
    departments: DepartmentItem[];
    users: UserItem[];
    selectedHeatmapCell: [number, number] | null;
    onClearHeatmapCell: () => void;
    onBackToHeatmap: () => void;
    onOpenNewRisk: () => void;
    onRequestClosure: (risk: RiskItem) => void;
    onConfirmDelete: (risk: RiskItem) => void;
    onNotify: (msg: string) => void;
}

export function RiskRegisterTab({
    locale,
    activeUser,
    risks,
    departments,
    users,
    selectedHeatmapCell,
    onClearHeatmapCell,
    onBackToHeatmap,
    onOpenNewRisk,
    onRequestClosure,
    onConfirmDelete,
    onNotify,
}: RiskRegisterTabProps) {
    const isAr = locale !== 'en';
    const [keyword, setKeyword] = useState('');
    const [deptFilter, setDeptFilter] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [severityFilter, setSeverityFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const canEvaluate = isExecutive(activeUser) || activeUser.can_evaluate;
    const canAssign = isLead(activeUser);
    const canAdd =
        activeUser.role !== 'AUDITOR' &&
        (isLead(activeUser) || activeUser.can_add_risk);
    const canDelete = isExecutive(activeUser);
    const isAuditor = activeUser.role === 'AUDITOR';

    const categories = useMemo(() => {
        const seen = new Map<string, { ar: string; en: string }>();
        for (const r of risks) {
            if (!seen.has(r.category)) {
                seen.set(r.category, { ar: r.category_ar, en: r.category_en });
            }
        }
        return Array.from(seen.entries());
    }, [risks]);

    const filteredRisks = useMemo(() => {
        const q = keyword.trim().toLowerCase();
        return risks.filter((r) => {
            if (selectedHeatmapCell) {
                if (
                    r.possibility !== selectedHeatmapCell[0] ||
                    r.impact !== selectedHeatmapCell[1]
                ) {
                    return false;
                }
            }
            if (deptFilter && r.department_id !== deptFilter) {
                return false;
            }
            if (categoryFilter && r.category !== categoryFilter) {
                return false;
            }
            if (severityFilter && r.severity_level !== severityFilter) {
                return false;
            }
            if (statusFilter && r.status !== statusFilter) {
                return false;
            }
            if (q) {
                const haystack = [
                    r.title_ar,
                    r.title_en ?? '',
                    r.indicator_text,
                    r.treatment_plan,
                    r.responsible_role_label,
                ]
                    .join(' ')
                    .toLowerCase();
                if (!haystack.includes(q)) {
                    return false;
                }
            }
            return true;
        });
    }, [
        risks,
        selectedHeatmapCell,
        deptFilter,
        categoryFilter,
        severityFilter,
        statusFilter,
        keyword,
    ]);

    const safePage = Math.min(
        page,
        Math.max(1, Math.ceil(filteredRisks.length / pageSize)),
    );
    const pagedRisks = filteredRisks.slice(
        (safePage - 1) * pageSize,
        safePage * pageSize,
    );
    const BackArrow = isAr ? ArrowRight : ArrowLeft;

    const patchRisk = (
        risk: RiskItem,
        payload: Record<string, string | number | null>,
        toastMessage: string,
    ) => {
        router.patch(update.url(risk.id), payload, {
            preserveScroll: true,
            onSuccess: () => onNotify(toastMessage),
        });
    };

    return (
        <div className="marsad-card p-4 sm:p-6">
            {/* Header & Multi-Criteria Filter Bar */}
            <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold">
                        {isAr ? 'سجل المخاطر' : 'Risk Register'}
                    </h2>
                    <span className="text-sm text-[var(--marsad-mute)]">
                        · {filteredRisks.length}{' '}
                        {isAr ? `من ${risks.length}` : `of ${risks.length}`}
                    </span>

                    {selectedHeatmapCell && (
                        <>
                            <button
                                type="button"
                                onClick={onBackToHeatmap}
                                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--marsad-line)] bg-[var(--marsad-surface-alt)] px-3 py-1 text-xs font-semibold text-[var(--marsad-brand)] transition hover:bg-[var(--marsad-surface-tint)]"
                            >
                                <BackArrow
                                    className="size-3.5"
                                    aria-hidden="true"
                                />
                                <span>
                                    {isAr
                                        ? 'العودة للخريطة الحرارية'
                                        : 'Back to Heatmap'}
                                </span>
                            </button>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--marsad-surface-tint)] px-3 py-1 text-xs font-semibold text-[var(--marsad-brand)]">
                                {isAr
                                    ? `احتمال: ${selectedHeatmapCell[0]} | أثر: ${selectedHeatmapCell[1]}`
                                    : `Possibility: ${selectedHeatmapCell[0]} | Impact: ${selectedHeatmapCell[1]}`}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setPage(1);
                                        onClearHeatmapCell();
                                    }}
                                    aria-label={
                                        isAr ? 'إلغاء التصفية' : 'Clear Filter'
                                    }
                                    className="rounded-full p-0.5 hover:bg-black/10"
                                >
                                    <X
                                        className="size-3.5"
                                        aria-hidden="true"
                                    />
                                </button>
                            </span>
                        </>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[190px] flex-1 sm:flex-none">
                        <Search
                            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-[var(--marsad-mute)]"
                            aria-hidden="true"
                        />
                        <input
                            type="search"
                            value={keyword}
                            onChange={(e) => {
                                setKeyword(e.target.value);
                                setPage(1);
                            }}
                            placeholder={
                                isAr ? 'بحث في المخاطر…' : 'Search risks…'
                            }
                            className="min-h-[42px] w-full rounded-[10px] border border-[var(--marsad-line)] bg-[var(--marsad-card)] ps-9 pe-3 text-sm"
                        />
                    </div>

                    <select
                        value={deptFilter}
                        onChange={(e) => {
                            setDeptFilter(e.target.value);
                            setPage(1);
                        }}
                        aria-label={isAr ? 'تصفية حسب القسم' : 'Department'}
                        className="min-h-[42px] rounded-[10px] border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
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

                    <select
                        value={categoryFilter}
                        onChange={(e) => {
                            setCategoryFilter(e.target.value);
                            setPage(1);
                        }}
                        aria-label={isAr ? 'تصفية حسب الفئة' : 'Category'}
                        className="min-h-[42px] rounded-[10px] border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                    >
                        <option value="">
                            {isAr ? 'كل الفئات' : 'All Categories'}
                        </option>
                        {categories.map(([code, lbl]) => (
                            <option key={code} value={code}>
                                {isAr ? lbl.ar : lbl.en}
                            </option>
                        ))}
                    </select>

                    <select
                        value={severityFilter}
                        onChange={(e) => {
                            setSeverityFilter(e.target.value);
                            setPage(1);
                        }}
                        aria-label={isAr ? 'مستوى الخطورة' : 'Severity'}
                        className="min-h-[42px] rounded-[10px] border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                    >
                        <option value="">
                            {isAr ? 'كل المستويات' : 'All Severities'}
                        </option>
                        <option value="CRITICAL">
                            {isAr ? 'حرج' : 'Critical'}
                        </option>
                        <option value="HIGH">{isAr ? 'مرتفع' : 'High'}</option>
                        <option value="AVERAGE">
                            {isAr ? 'متوسط' : 'Average'}
                        </option>
                        <option value="LOW">{isAr ? 'منخفض' : 'Low'}</option>
                    </select>

                    <select
                        value={statusFilter}
                        onChange={(e) => {
                            setStatusFilter(e.target.value);
                            setPage(1);
                        }}
                        aria-label={isAr ? 'الحالة' : 'Status'}
                        className="min-h-[42px] rounded-[10px] border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                    >
                        <option value="">
                            {isAr ? 'كل الحالات' : 'All Statuses'}
                        </option>
                        <option value="OPEN">{isAr ? 'مفتوح' : 'Open'}</option>
                        <option value="UNDER_PROCESSING">
                            {isAr ? 'قيد المعالجة' : 'Under Processing'}
                        </option>
                        <option value="PENDING_CLOSURE">
                            {isAr ? 'قيد اعتماد الإقفال' : 'Pending Closure'}
                        </option>
                        <option value="CLOSED">
                            {isAr ? 'مغلق' : 'Closed'}
                        </option>
                    </select>

                    {canAdd && (
                        <button
                            type="button"
                            onClick={onOpenNewRisk}
                            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--marsad-brand)] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 dark:text-[#0d1417]"
                        >
                            <Plus className="size-4" aria-hidden="true" />
                            <span>{isAr ? 'خطر جديد' : 'New Risk'}</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Register Table */}
            <div className="overflow-x-auto">
                <table className="marsad-stack-table w-full border-collapse text-sm">
                    <thead>
                        <tr className="border-b border-[var(--marsad-line)] text-xs text-[var(--marsad-mute)]">
                            <th className="px-2 py-2.5 text-start font-medium">
                                {isAr ? 'الخطر والمؤشر' : 'Risk & KRI'}
                            </th>
                            <th className="px-2 py-2.5 text-start font-medium">
                                {isAr ? 'الاحتمال' : 'P'}
                            </th>
                            <th className="px-2 py-2.5 text-start font-medium">
                                {isAr ? 'الأثر' : 'I'}
                            </th>
                            <th className="px-2 py-2.5 text-start font-medium">
                                {isAr ? 'المستوى' : 'Severity'}
                            </th>
                            <th className="px-2 py-2.5 text-start font-medium">
                                {isAr ? 'المسؤول' : 'Role'}
                            </th>
                            <th className="px-2 py-2.5 text-start font-medium">
                                {isAr ? 'المسند له' : 'Assignee'}
                            </th>
                            <th className="px-2 py-2.5 text-start font-medium">
                                {isAr ? 'الحالة' : 'Status'}
                            </th>
                            <th className="px-2 py-2.5 text-start font-medium">
                                {isAr ? 'خطة المعالجة' : 'Treatment Plan'}
                            </th>
                            {canDelete && (
                                <th className="px-2 py-2.5 text-start font-medium" />
                            )}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--marsad-line)]">
                        {filteredRisks.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={canDelete ? 9 : 8}
                                    className="py-8 text-center text-[var(--marsad-mute)]"
                                >
                                    {isAr
                                        ? 'لا توجد مخاطر مطابقة لمعايير التصفية.'
                                        : 'No risks match the active filters.'}
                                </td>
                            </tr>
                        ) : (
                            pagedRisks.map((risk) => {
                                const sev = getSeverityStyle(risk.risk_score);
                                const isPending =
                                    risk.status === 'PENDING_CLOSURE';

                                return (
                                    <tr key={risk.id} className="align-top">
                                        <td
                                            data-label={isAr ? 'الخطر' : 'Risk'}
                                            className="min-w-[230px] px-2 py-3"
                                        >
                                            <p className="font-semibold text-[var(--marsad-ink)]">
                                                {isAr
                                                    ? risk.title_ar
                                                    : risk.title_en ||
                                                      risk.title_ar}
                                            </p>
                                            <p className="mt-0.5 text-xs text-[var(--marsad-mute)]">
                                                {isAr
                                                    ? risk.category_ar
                                                    : risk.category_en}{' '}
                                                · {isAr ? 'المؤشر:' : 'KRI:'}{' '}
                                                {risk.indicator_text}
                                            </p>
                                            <p className="mt-0.5 text-xs text-[var(--marsad-mute)]">
                                                {isAr
                                                    ? 'العواقب:'
                                                    : 'Consequences:'}{' '}
                                                {risk.consequences_text}
                                            </p>
                                            {isPending && (
                                                <span className="mt-1 inline-block rounded-md bg-[#fff7ed] px-2 py-0.5 text-[11px] font-semibold text-[#c2410c] dark:bg-[#2b1a10]">
                                                    {isAr
                                                        ? '⏳ قيد اعتماد الإقفال'
                                                        : '⏳ Pending Closure Approval'}
                                                </span>
                                            )}
                                        </td>

                                        <td
                                            data-label={
                                                isAr ? 'الاحتمال' : 'Possibility'
                                            }
                                            className="px-2 py-3"
                                        >
                                            <select
                                                disabled={!canEvaluate}
                                                value={risk.possibility}
                                                onChange={(e) =>
                                                    patchRisk(
                                                        risk,
                                                        {
                                                            possibility: Number(
                                                                e.target.value,
                                                            ),
                                                        },
                                                        isAr
                                                            ? 'تم تحديث الاحتمال وإعادة احتساب التقييم'
                                                            : 'Possibility updated and score recalculated',
                                                    )
                                                }
                                                aria-label={
                                                    isAr
                                                        ? 'الاحتمال'
                                                        : 'Possibility'
                                                }
                                                className="min-h-[38px] rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-2 py-1 text-sm disabled:opacity-60"
                                            >
                                                {[1, 2, 3, 4, 5].map((n) => (
                                                    <option key={n} value={n}>
                                                        {n}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>

                                        <td
                                            data-label={
                                                isAr ? 'الأثر' : 'Impact'
                                            }
                                            className="px-2 py-3"
                                        >
                                            <select
                                                disabled={!canEvaluate}
                                                value={risk.impact}
                                                onChange={(e) =>
                                                    patchRisk(
                                                        risk,
                                                        {
                                                            impact: Number(
                                                                e.target.value,
                                                            ),
                                                        },
                                                        isAr
                                                            ? 'تم تحديث الأثر وإعادة احتساب التقييم'
                                                            : 'Impact updated and score recalculated',
                                                    )
                                                }
                                                aria-label={
                                                    isAr ? 'الأثر' : 'Impact'
                                                }
                                                className="min-h-[38px] rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-2 py-1 text-sm disabled:opacity-60"
                                            >
                                                {[1, 2, 3, 4, 5].map((n) => (
                                                    <option key={n} value={n}>
                                                        {n}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>

                                        <td
                                            data-label={
                                                isAr ? 'المستوى' : 'Severity'
                                            }
                                            className="px-2 py-3"
                                        >
                                            <span
                                                style={{
                                                    backgroundColor: sev.bg,
                                                    color: sev.text,
                                                }}
                                                className="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"
                                            >
                                                {isAr
                                                    ? sev.labelAr
                                                    : sev.labelEn}{' '}
                                                {risk.risk_score}
                                            </span>
                                        </td>

                                        <td
                                            data-label={
                                                isAr ? 'المسؤول' : 'Role'
                                            }
                                            className="px-2 py-3 text-xs"
                                        >
                                            <span className="font-medium">
                                                {risk.responsible_role_label}
                                            </span>
                                            <div className="mt-0.5 text-[var(--marsad-mute)]">
                                                {isAr
                                                    ? risk.department_ar
                                                    : risk.department_en}
                                            </div>
                                        </td>

                                        <td
                                            data-label={
                                                isAr ? 'المسند له' : 'Assignee'
                                            }
                                            className="px-2 py-3"
                                        >
                                            {canAssign ? (
                                                <select
                                                    value={
                                                        risk.assignee_user_id ??
                                                        ''
                                                    }
                                                    onChange={(e) =>
                                                        patchRisk(
                                                            risk,
                                                            {
                                                                assignee_user_id:
                                                                    e.target
                                                                        .value
                                                                        ? Number(
                                                                              e
                                                                                  .target
                                                                                  .value,
                                                                          )
                                                                        : null,
                                                            },
                                                            e.target.value
                                                                ? isAr
                                                                    ? 'تم إسناد الخطر وإرسال تنبيه للموظف'
                                                                    : 'Risk assigned and employee notified'
                                                                : isAr
                                                                  ? 'تم إلغاء الإسناد'
                                                                  : 'Assignee cleared',
                                                        )
                                                    }
                                                    aria-label={
                                                        isAr
                                                            ? 'المسند له'
                                                            : 'Assignee'
                                                    }
                                                    className="min-h-[38px] max-w-[165px] rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-2 py-1 text-xs"
                                                >
                                                    <option value="">—</option>
                                                    {users
                                                        .filter(
                                                            (u) =>
                                                                u.role !==
                                                                    'AUDITOR' &&
                                                                (isExecutive(
                                                                    activeUser,
                                                                ) ||
                                                                    u.department_id ===
                                                                        activeUser.department_id),
                                                        )
                                                        .map((u) => (
                                                            <option
                                                                key={u.id}
                                                                value={u.id}
                                                            >
                                                                {isAr
                                                                    ? u.name_ar
                                                                    : u.name}
                                                            </option>
                                                        ))}
                                                </select>
                                            ) : (
                                                <span className="text-xs">
                                                    {isAr
                                                        ? risk.assignee_name_ar ||
                                                          '—'
                                                        : risk.assignee_name_en ||
                                                          '—'}
                                                </span>
                                            )}
                                        </td>

                                        <td
                                            data-label={
                                                isAr ? 'الحالة' : 'Status'
                                            }
                                            className="px-2 py-3"
                                        >
                                            <select
                                                disabled={isAuditor}
                                                value={risk.status}
                                                onChange={(e) => {
                                                    const next = e.target.value;
                                                    if (next === 'CLOSED') {
                                                        onRequestClosure(risk);
                                                        return;
                                                    }
                                                    patchRisk(
                                                        risk,
                                                        { status: next },
                                                        isAr
                                                            ? 'تم تحديث حالة الخطر'
                                                            : 'Risk status updated',
                                                    );
                                                }}
                                                aria-label={
                                                    isAr ? 'الحالة' : 'Status'
                                                }
                                                className="min-h-[38px] rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-2 py-1 text-xs disabled:opacity-60"
                                            >
                                                <option value="OPEN">
                                                    {isAr ? 'مفتوح' : 'Open'}
                                                </option>
                                                <option value="UNDER_PROCESSING">
                                                    {isAr
                                                        ? 'قيد المعالجة'
                                                        : 'Under Processing'}
                                                </option>
                                                <option value="PENDING_CLOSURE">
                                                    {isAr
                                                        ? 'قيد اعتماد الإقفال'
                                                        : 'Pending Closure'}
                                                </option>
                                                <option value="CLOSED">
                                                    {isAr ? 'مغلق' : 'Closed'}
                                                </option>
                                            </select>
                                        </td>

                                        <td
                                            data-label={
                                                isAr
                                                    ? 'خطة المعالجة'
                                                    : 'Treatment'
                                            }
                                            className="min-w-[200px] px-2 py-3 text-xs text-[var(--marsad-mute)]"
                                        >
                                            <p>{risk.treatment_plan}</p>
                                            {risk.closing_date && (
                                                <p className="mt-1 font-medium">
                                                    {isAr
                                                        ? 'موعد الإقفال:'
                                                        : 'Due:'}{' '}
                                                    {risk.closing_date}
                                                </p>
                                            )}
                                        </td>

                                        {canDelete && (
                                            <td
                                                data-label={
                                                    isAr ? 'إجراء' : 'Action'
                                                }
                                                className="px-2 py-3"
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onConfirmDelete(risk)
                                                    }
                                                    aria-label={
                                                        isAr
                                                            ? 'حذف الخطر'
                                                            : 'Delete risk'
                                                    }
                                                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--marsad-line)] px-2.5 py-1 text-xs text-[#c82333] transition hover:bg-[#fff1f1] dark:hover:bg-[#2a1719]"
                                                >
                                                    <Trash2
                                                        className="size-3.5"
                                                        aria-hidden="true"
                                                    />
                                                    <span>
                                                        {isAr
                                                            ? 'حذف'
                                                            : 'Delete'}
                                                    </span>
                                                </button>
                                            </td>
                                        )}
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            <MarsadPagination
                locale={locale}
                totalItems={filteredRisks.length}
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
