import { CalendarClock, CheckCircle2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MarsadPagination } from '@/components/marsad/MarsadPagination';
import { getSeverityStyle } from '@/lib/marsad-i18n';
import type { MarsadLocale, RiskItem, UserItem } from '@/types/marsad';

interface ClosureMonitoringTabProps {
    locale: MarsadLocale;
    activeUser: UserItem;
    risks: RiskItem[];
    onRequestClosure: (risk: RiskItem) => void;
    onRequestExtension: (risk: RiskItem) => void;
}

export function ClosureMonitoringTab({
    locale,
    activeUser,
    risks,
    onRequestClosure,
    onRequestExtension,
}: ClosureMonitoringTabProps) {
    const isAr = locale !== 'en';
    const [filter, setFilter] = useState<
        'open' | 'late' | 'pending' | 'closed'
    >('open');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(8);

    const today = useMemo(() => {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        return d;
    }, []);

    const daysRemaining = (closingDate: string | null): number | null => {
        if (!closingDate) {
            return null;
        }
        const target = new Date(closingDate);
        target.setHours(0, 0, 0, 0);
        return Math.round((target.getTime() - today.getTime()) / 86400000);
    };

    const overdueCount = risks.filter((r) => {
        const d = daysRemaining(r.closing_date);
        return r.status !== 'CLOSED' && d !== null && d < 0;
    }).length;

    const dueSoonCount = risks.filter((r) => {
        const d = daysRemaining(r.closing_date);
        return r.status !== 'CLOSED' && d !== null && d >= 0 && d <= 7;
    }).length;

    const pendingCount = risks.filter(
        (r) => r.status === 'PENDING_CLOSURE',
    ).length;
    const closedCount = risks.filter((r) => r.status === 'CLOSED').length;

    const visible = risks.filter((r) => {
        const d = daysRemaining(r.closing_date);
        if (filter === 'late') {
            return r.status !== 'CLOSED' && d !== null && d < 0;
        }
        if (filter === 'pending') {
            return r.status === 'PENDING_CLOSURE';
        }
        if (filter === 'closed') {
            return r.status === 'CLOSED';
        }
        return r.status !== 'CLOSED';
    });

    const safePage = Math.min(
        page,
        Math.max(1, Math.ceil(visible.length / pageSize)),
    );
    const paged = visible.slice((safePage - 1) * pageSize, safePage * pageSize);

    const isAuditor = activeUser.role === 'AUDITOR';

    return (
        <div className="space-y-4">
            <div className="marsad-card p-4 sm:p-6">
                <h2 className="text-xl font-bold">
                    {isAr
                        ? 'متابعة إقفال المخاطر'
                        : 'Closure Lifecycle & SLA Monitoring'}
                </h2>
                <p className="mt-1 text-sm text-[var(--marsad-mute)]">
                    {isAr
                        ? 'مهلة الإقفال المعتمدة: الحرج 30 يوم، المرتفع 60 يوم، المتوسط 90 يوم، المنخفض 180 يوم. أي إقفال يمر عبر بوابة الاعتماد بالأدلة.'
                        : 'SLA windows: Critical 30d, High 60d, Average 90d, Low 180d. All closures require verification evidence and executive sign-off.'}
                </p>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="marsad-card p-4">
                    <div
                        className="marsad-kpi-num text-3xl"
                        style={{
                            color:
                                overdueCount > 0
                                    ? 'var(--marsad-acc)'
                                    : 'inherit',
                        }}
                    >
                        {overdueCount}
                    </div>
                    <div className="mt-1 text-xs text-[var(--marsad-mute)]">
                        {isAr ? 'متأخرة عن الإقفال' : 'Overdue'}
                    </div>
                </div>
                <div className="marsad-card p-4">
                    <div className="marsad-kpi-num text-3xl">
                        {dueSoonCount}
                    </div>
                    <div className="mt-1 text-xs text-[var(--marsad-mute)]">
                        {isAr ? 'تنتهي خلال 7 أيام' : 'Due Within 7 Days'}
                    </div>
                </div>
                <div className="marsad-card p-4">
                    <div className="marsad-kpi-num text-3xl">
                        {pendingCount}
                    </div>
                    <div className="mt-1 text-xs text-[var(--marsad-mute)]">
                        {isAr ? 'قيد اعتماد الإقفال' : 'Pending Approval'}
                    </div>
                </div>
                <div className="marsad-card p-4">
                    <div className="marsad-kpi-num text-3xl">{closedCount}</div>
                    <div className="mt-1 text-xs text-[var(--marsad-mute)]">
                        {isAr ? 'مقفلة' : 'Closed'}
                    </div>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <select
                    value={filter}
                    onChange={(e) => {
                        setFilter(
                            e.target.value as
                                | 'open'
                                | 'late'
                                | 'pending'
                                | 'closed',
                        );
                        setPage(1);
                    }}
                    className="min-h-[42px] rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                >
                    <option value="open">
                        {isAr ? 'المفتوحة وقيد المعالجة' : 'All Active'}
                    </option>
                    <option value="late">
                        {isAr ? 'المتأخرة فقط' : 'Overdue Only'}
                    </option>
                    <option value="pending">
                        {isAr ? 'قيد اعتماد الإقفال' : 'Pending Verification'}
                    </option>
                    <option value="closed">
                        {isAr ? 'المقفلة' : 'Closed'}
                    </option>
                </select>
            </div>

            <div className="grid gap-3">
                {paged.length === 0 ? (
                    <div className="marsad-card p-8 text-center text-sm text-[var(--marsad-mute)]">
                        {isAr
                            ? 'لا توجد مخاطر في هذا التصنيف حاليًا.'
                            : 'No risks in this closure view.'}
                    </div>
                ) : (
                    paged.map((risk) => {
                        const sev = getSeverityStyle(risk.risk_score);
                        const days = daysRemaining(risk.closing_date);
                        const isOverdue =
                            risk.status !== 'CLOSED' &&
                            days !== null &&
                            days < 0;

                        return (
                            <div
                                key={risk.id}
                                className="marsad-card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
                            >
                                <div className="min-w-0 space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span
                                            style={{
                                                backgroundColor: sev.bg,
                                                color: sev.text,
                                            }}
                                            className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                                        >
                                            {isAr ? sev.labelAr : sev.labelEn}{' '}
                                            {risk.risk_score}
                                        </span>
                                        <span className="rounded-full bg-[var(--marsad-surface-tint)] px-2.5 py-0.5 text-xs font-medium text-[var(--marsad-brand)]">
                                            {isAr
                                                ? risk.status_ar
                                                : risk.status_en}
                                        </span>
                                        {isOverdue && (
                                            <span className="rounded-full bg-[#fff1f1] px-2.5 py-0.5 text-xs font-bold text-[#c82333]">
                                                {isAr
                                                    ? `متأخر ${Math.abs(days ?? 0)} يوم`
                                                    : `${Math.abs(days ?? 0)}d overdue`}
                                            </span>
                                        )}
                                    </div>

                                    <h3 className="text-base font-bold">
                                        {isAr
                                            ? risk.title_ar
                                            : risk.title_en || risk.title_ar}
                                    </h3>

                                    <p className="text-xs text-[var(--marsad-mute)]">
                                        {isAr
                                            ? risk.department_ar
                                            : risk.department_en}{' '}
                                        ·{' '}
                                        {isAr
                                            ? 'تاريخ الإقفال المستهدف:'
                                            : 'Target Due Date:'}{' '}
                                        <strong>
                                            {risk.closing_date ?? '—'}
                                        </strong>
                                        {days !== null &&
                                            risk.status !== 'CLOSED' &&
                                            days >= 0 && (
                                                <span>
                                                    {' '}
                                                    (
                                                    {isAr
                                                        ? `متبقي ${days} يوم`
                                                        : `${days}d remaining`}
                                                    )
                                                </span>
                                            )}
                                    </p>

                                    {risk.closure_evidence && (
                                        <p className="rounded-lg bg-[var(--marsad-surface-alt)] p-2.5 text-xs">
                                            <strong>
                                                {isAr
                                                    ? 'أدلة الإقفال:'
                                                    : 'Submitted Evidence:'}
                                            </strong>{' '}
                                            {risk.closure_evidence}
                                        </p>
                                    )}
                                </div>

                                {!isAuditor && risk.status !== 'CLOSED' && (
                                    <div className="flex shrink-0 flex-wrap gap-2">
                                        {risk.status !== 'PENDING_CLOSURE' && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onRequestClosure(risk)
                                                }
                                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--marsad-brand)] px-3.5 py-2 text-xs font-semibold text-white transition hover:opacity-90 dark:text-[#0d1417]"
                                            >
                                                <CheckCircle2
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                <span>
                                                    {isAr
                                                        ? 'طلب إقفال بأدلة'
                                                        : 'Submit for Closure'}
                                                </span>
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() =>
                                                onRequestExtension(risk)
                                            }
                                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--marsad-line)] px-3.5 py-2 text-xs font-semibold transition hover:bg-[var(--marsad-surface-tint)]"
                                        >
                                            <CalendarClock
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                {isAr
                                                    ? 'تمديد الموعد'
                                                    : 'Extend Deadline'}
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
        </div>
    );
}
