import { router } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, ExternalLink, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
    destroy,
    requestClosure,
    requestExtension,
    store,
} from '@/actions/App/Http/Controllers/Marsad/RiskController';
import { MarsadPagination } from '@/components/marsad/MarsadPagination';
import { getSeverityStyle } from '@/lib/marsad-i18n';
import type {
    DepartmentItem,
    MarsadLocale,
    RiskItem,
    UserItem,
} from '@/types/marsad';

interface ModalBackdropProps {
    title: string;
    onClose: () => void;
    onBack?: () => void;
    backLabel?: string;
    children: React.ReactNode;
}

function ModalShell({
    title,
    onClose,
    onBack,
    backLabel,
    children,
}: ModalBackdropProps) {
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    const isRtl =
        typeof document !== 'undefined' &&
        document.documentElement.dir === 'rtl';
    const BackArrow = isRtl ? ArrowRight : ArrowLeft;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onClick={(e) => {
                if (e.target === e.currentTarget) {
                    onClose();
                }
            }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
            <div className="marsad-card max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-2xl rounded-b-none p-5 shadow-2xl sm:rounded-2xl sm:p-6">
                {/* Mobile Sheet Grabber (Apple HIG Sheets) */}
                <div
                    aria-hidden="true"
                    className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--marsad-line)] sm:hidden"
                />

                <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--marsad-line)] pb-3">
                    <div className="flex min-w-0 items-center gap-2">
                        {onBack && (
                            <button
                                type="button"
                                onClick={onBack}
                                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[var(--marsad-line)] px-2.5 py-1 text-xs font-semibold text-[var(--marsad-brand)] transition hover:bg-[var(--marsad-surface-tint)]"
                            >
                                <BackArrow
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                <span>{backLabel ?? 'Back'}</span>
                            </button>
                        )}
                        <h3 className="truncate text-lg font-bold">{title}</h3>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl hover:bg-[var(--marsad-surface-tint)]"
                    >
                        <X className="size-4" aria-hidden="true" />
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
}

export function NewRiskModal({
    locale,
    departments,
    users,
    onClose,
    onNotify,
}: {
    locale: MarsadLocale;
    departments: DepartmentItem[];
    users: UserItem[];
    onClose: () => void;
    onNotify: (msg: string) => void;
}) {
    const isAr = locale !== 'en';
    const [titleAr, setTitleAr] = useState('');
    const [titleEn, setTitleEn] = useState('');
    const [departmentId, setDepartmentId] = useState(departments[0]?.id ?? '');
    const [category, setCategory] = useState('operational');
    const [possibility, setPossibility] = useState(3);
    const [impact, setImpact] = useState(4);
    const [roleLabel, setRoleLabel] = useState('مدير القسم');
    const [assigneeId, setAssigneeId] = useState('');
    const [indicator, setIndicator] = useState('');
    const [consequences, setConsequences] = useState('');
    const [treatment, setTreatment] = useState('');
    const [closingDate, setClosingDate] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(
            store.url(),
            {
                department_id: departmentId,
                category,
                title_ar: titleAr.trim(),
                title_en: titleEn.trim() || null,
                indicator_text: indicator.trim() || '—',
                consequences_text: consequences.trim() || '—',
                possibility,
                impact,
                responsible_role_label: roleLabel.trim() || 'مدير القسم',
                assignee_user_id: assigneeId ? Number(assigneeId) : null,
                treatment_plan: treatment.trim() || 'متابعة ومراجعة دورية',
                closing_date: closingDate || null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    onNotify(
                        isAr
                            ? 'تم تسجيل الخطر الجديد بنجاح'
                            : 'New risk registered',
                    );
                    onClose();
                },
            },
        );
    };

    return (
        <ModalShell
            title={isAr ? 'تسجيل خطر جديد' : 'Register New Risk'}
            onClose={onClose}
        >
            <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                    <label
                        htmlFor="nr-title-ar"
                        className="mb-1 block text-xs font-medium"
                    >
                        {isAr ? 'عنوان الخطر (عربي)' : 'Risk Title (Arabic)'}
                    </label>
                    <input
                        id="nr-title-ar"
                        required
                        value={titleAr}
                        onChange={(e) => setTitleAr(e.target.value)}
                        className="min-h-[40px] w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                    />
                </div>

                <div>
                    <label
                        htmlFor="nr-title-en"
                        className="mb-1 block text-xs font-medium"
                    >
                        {isAr
                            ? 'عنوان الخطر (إنجليزي - اختياري)'
                            : 'Risk Title (English - optional)'}
                    </label>
                    <input
                        id="nr-title-en"
                        value={titleEn}
                        onChange={(e) => setTitleEn(e.target.value)}
                        className="min-h-[40px] w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                    />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                        <label
                            htmlFor="nr-dept"
                            className="mb-1 block text-xs font-medium"
                        >
                            {isAr ? 'القسم' : 'Department'}
                        </label>
                        <select
                            id="nr-dept"
                            value={departmentId}
                            onChange={(e) => setDepartmentId(e.target.value)}
                            className="min-h-[40px] w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                        >
                            {departments.map((d) => (
                                <option key={d.id} value={d.id}>
                                    {isAr ? d.name_ar : d.name_en}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label
                            htmlFor="nr-cat"
                            className="mb-1 block text-xs font-medium"
                        >
                            {isAr ? 'التصنيف' : 'Category'}
                        </label>
                        <select
                            id="nr-cat"
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="min-h-[40px] w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                        >
                            <option value="financial">
                                {isAr ? 'مالي' : 'Financial'}
                            </option>
                            <option value="compliance">
                                {isAr ? 'امتثال' : 'Compliance'}
                            </option>
                            <option value="hr">
                                {isAr ? 'موارد بشرية' : 'HR'}
                            </option>
                            <option value="contractual">
                                {isAr ? 'تعاقدي' : 'Contractual'}
                            </option>
                            <option value="technical">
                                {isAr ? 'فني وتقني' : 'Technical'}
                            </option>
                            <option value="professional">
                                {isAr ? 'مهني' : 'Professional'}
                            </option>
                            <option value="operational">
                                {isAr ? 'تشغيلي' : 'Operational'}
                            </option>
                            <option value="safety">
                                {isAr ? 'سلامة' : 'Safety'}
                            </option>
                            <option value="other">
                                {isAr ? 'أخرى' : 'Other'}
                            </option>
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                        <label
                            htmlFor="nr-p"
                            className="mb-1 block text-xs font-medium"
                        >
                            {isAr ? 'الاحتمال (1–5)' : 'Possibility'}
                        </label>
                        <select
                            id="nr-p"
                            value={possibility}
                            onChange={(e) =>
                                setPossibility(Number(e.target.value))
                            }
                            className="min-h-[40px] w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-2 text-sm"
                        >
                            {[1, 2, 3, 4, 5].map((n) => (
                                <option key={n} value={n}>
                                    {n}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label
                            htmlFor="nr-i"
                            className="mb-1 block text-xs font-medium"
                        >
                            {isAr ? 'الأثر (1–5)' : 'Impact'}
                        </label>
                        <select
                            id="nr-i"
                            value={impact}
                            onChange={(e) => setImpact(Number(e.target.value))}
                            className="min-h-[40px] w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-2 text-sm"
                        >
                            {[1, 2, 3, 4, 5].map((n) => (
                                <option key={n} value={n}>
                                    {n}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="col-span-2">
                        <label
                            htmlFor="nr-due"
                            className="mb-1 block text-xs font-medium"
                        >
                            {isAr ? 'تاريخ الإغلاق' : 'Target Closing Date'}
                        </label>
                        <input
                            id="nr-due"
                            type="date"
                            value={closingDate}
                            onChange={(e) => setClosingDate(e.target.value)}
                            className="min-h-[40px] w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                        />
                    </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                        <label
                            htmlFor="nr-role"
                            className="mb-1 block text-xs font-medium"
                        >
                            {isAr ? 'الدور المسؤول' : 'Responsible Role'}
                        </label>
                        <input
                            id="nr-role"
                            required
                            value={roleLabel}
                            onChange={(e) => setRoleLabel(e.target.value)}
                            className="min-h-[40px] w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                        />
                    </div>
                    <div>
                        <label
                            htmlFor="nr-assignee"
                            className="mb-1 block text-xs font-medium"
                        >
                            {isAr ? 'المسند إليه' : 'Assigned Individual'}
                        </label>
                        <select
                            id="nr-assignee"
                            value={assigneeId}
                            onChange={(e) => setAssigneeId(e.target.value)}
                            className="min-h-[40px] w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                        >
                            <option value="">—</option>
                            {users
                                .filter((u) => u.role !== 'AUDITOR')
                                .map((u) => (
                                    <option key={u.id} value={u.id}>
                                        {isAr ? u.name_ar : u.name}
                                    </option>
                                ))}
                        </select>
                    </div>
                </div>

                <div>
                    <label
                        htmlFor="nr-kri"
                        className="mb-1 block text-xs font-medium"
                    >
                        {isAr ? 'مؤشر الخطر (KRI)' : 'Key Risk Indicator'}
                    </label>
                    <input
                        id="nr-kri"
                        required
                        value={indicator}
                        onChange={(e) => setIndicator(e.target.value)}
                        className="min-h-[40px] w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                    />
                </div>

                <div>
                    <label
                        htmlFor="nr-cons"
                        className="mb-1 block text-xs font-medium"
                    >
                        {isAr ? 'العواقب' : 'Consequences'}
                    </label>
                    <input
                        id="nr-cons"
                        required
                        value={consequences}
                        onChange={(e) => setConsequences(e.target.value)}
                        className="min-h-[40px] w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                    />
                </div>

                <div>
                    <label
                        htmlFor="nr-tr"
                        className="mb-1 block text-xs font-medium"
                    >
                        {isAr ? 'خطة المعالجة' : 'Treatment Plan'}
                    </label>
                    <textarea
                        id="nr-tr"
                        required
                        rows={2}
                        value={treatment}
                        onChange={(e) => setTreatment(e.target.value)}
                        className="w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] p-2.5 text-sm"
                    />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="min-h-[40px] rounded-xl border border-[var(--marsad-line)] px-4 text-sm"
                    >
                        {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                        type="submit"
                        className="min-h-[40px] rounded-xl bg-[var(--marsad-brand)] px-5 text-sm font-semibold text-white dark:text-[#0d1417]"
                    >
                        {isAr ? 'حفظ الخطر' : 'Save Risk'}
                    </button>
                </div>
            </form>
        </ModalShell>
    );
}

export function ClosureEvidenceModal({
    locale,
    risk,
    onClose,
    onNotify,
}: {
    locale: MarsadLocale;
    risk: RiskItem;
    onClose: () => void;
    onNotify: (msg: string) => void;
}) {
    const isAr = locale !== 'en';
    const [evidence, setEvidence] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(
            requestClosure.url(risk.id),
            { evidence: evidence.trim() },
            {
                preserveScroll: true,
                onSuccess: () => {
                    onNotify(
                        isAr
                            ? 'تم تحويل الخطر إلى «قيد اعتماد الإقفال» وإرسال الطلب للموافقات'
                            : 'Risk transitioned to Pending Closure and queued for approval',
                    );
                    onClose();
                },
            },
        );
    };

    return (
        <ModalShell
            title={
                isAr
                    ? 'طلب إقفال الخطر وتقديم الأدلة'
                    : 'Submit Risk Closure Evidence'
            }
            onClose={onClose}
        >
            <p className="mb-3 text-sm font-semibold">
                {isAr ? risk.title_ar : risk.title_en || risk.title_ar}
            </p>
            <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                    <label
                        htmlFor="closure-evidence"
                        className="mb-1 block text-xs font-medium"
                    >
                        {isAr
                            ? 'ملاحظات وأدلة الإغلاق (إلزامي)'
                            : 'Mitigation completion evidence (required)'}
                    </label>
                    <textarea
                        id="closure-evidence"
                        required
                        minLength={3}
                        rows={3}
                        value={evidence}
                        onChange={(e) => setEvidence(e.target.value)}
                        placeholder={
                            isAr
                                ? 'مثال: تم التحقق من جميع التراخيص وإرفاق إشعار السداد النهائي…'
                                : 'Describe verification proof, documents, or sign-off notes…'
                        }
                        className="w-full rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-card)] p-3 text-sm"
                    />
                </div>
                <div className="flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="min-h-[40px] rounded-xl border border-[var(--marsad-line)] px-4 text-sm"
                    >
                        {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                        type="submit"
                        className="min-h-[40px] rounded-xl bg-[var(--marsad-brand)] px-5 text-sm font-semibold text-white dark:text-[#0d1417]"
                    >
                        {isAr ? 'إرسال للاعتماد' : 'Submit for Approval'}
                    </button>
                </div>
            </form>
        </ModalShell>
    );
}

export function ExtensionModal({
    locale,
    risk,
    onClose,
    onNotify,
}: {
    locale: MarsadLocale;
    risk: RiskItem;
    onClose: () => void;
    onNotify: (msg: string) => void;
}) {
    const isAr = locale !== 'en';
    const [newDate, setNewDate] = useState(
        new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    );
    const [justification, setJustification] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(
            requestExtension.url(risk.id),
            { new_closing_date: newDate, justification: justification.trim() },
            {
                preserveScroll: true,
                onSuccess: () => {
                    onNotify(
                        isAr
                            ? 'تم إرسال طلب تمديد الموعد للموافقات'
                            : 'Deadline extension queued for approval',
                    );
                    onClose();
                },
            },
        );
    };

    return (
        <ModalShell
            title={
                isAr ? 'طلب تمديد موعد الإقفال' : 'Request Deadline Extension'
            }
            onClose={onClose}
        >
            <p className="mb-3 text-sm font-semibold">
                {isAr ? risk.title_ar : risk.title_en || risk.title_ar}
            </p>
            <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                    <label
                        htmlFor="ext-date"
                        className="mb-1 block text-xs font-medium"
                    >
                        {isAr ? 'الموعد المقترح الجديد' : 'Proposed New Date'}
                    </label>
                    <input
                        id="ext-date"
                        type="date"
                        required
                        value={newDate}
                        onChange={(e) => setNewDate(e.target.value)}
                        className="min-h-[40px] w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                    />
                </div>
                <div>
                    <label
                        htmlFor="ext-just"
                        className="mb-1 block text-xs font-medium"
                    >
                        {isAr ? 'مبرر التمديد' : 'Justification'}
                    </label>
                    <textarea
                        id="ext-just"
                        required
                        rows={3}
                        value={justification}
                        onChange={(e) => setJustification(e.target.value)}
                        className="w-full rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-card)] p-3 text-sm"
                    />
                </div>
                <div className="flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="min-h-[40px] rounded-xl border border-[var(--marsad-line)] px-4 text-sm"
                    >
                        {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                        type="submit"
                        className="min-h-[40px] rounded-xl bg-[var(--marsad-brand)] px-5 text-sm font-semibold text-white dark:text-[#0d1417]"
                    >
                        {isAr ? 'إرسال الطلب' : 'Submit Request'}
                    </button>
                </div>
            </form>
        </ModalShell>
    );
}

export function DeleteConfirmModal({
    locale,
    risk,
    onClose,
    onNotify,
}: {
    locale: MarsadLocale;
    risk: RiskItem;
    onClose: () => void;
    onNotify: (msg: string) => void;
}) {
    const isAr = locale !== 'en';

    const handleDelete = () => {
        router.delete(destroy.url(risk.id), {
            preserveScroll: true,
            onSuccess: () => {
                onNotify(
                    isAr
                        ? 'تم حذف الخطر مع حفظ سجل التدقيق'
                        : 'Risk soft-deleted and logged in Internal Audit',
                );
                onClose();
            },
        });
    };

    return (
        <ModalShell
            title={isAr ? 'تأكيد حذف الخطر' : 'Confirm Soft Deletion'}
            onClose={onClose}
        >
            <p className="text-sm">
                {isAr
                    ? `هل أنت متأكد من حذف «${risk.title_ar}»؟ سيُخفى من السجل التشغيلي مع بقائه موثقًا في المراجعة الداخلية.`
                    : `Are you sure you want to soft-delete "${risk.title_en || risk.title_ar}"? Operational KPIs will decrement while preserving immutable audit history.`}
            </p>
            <div className="mt-5 flex justify-end gap-2">
                <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[40px] rounded-xl border border-[var(--marsad-line)] px-4 text-sm"
                >
                    {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                    type="button"
                    onClick={handleDelete}
                    className="min-h-[40px] rounded-xl bg-[#c82333] px-5 text-sm font-semibold text-white"
                >
                    {isAr ? 'تأكيد الحذف' : 'Delete Risk'}
                </button>
            </div>
        </ModalShell>
    );
}

export function HeatmapDrilldownModal({
    locale,
    cell,
    risks,
    canOpenRegister,
    onClose,
    onOpenInRegister,
}: {
    locale: MarsadLocale;
    cell: [number, number];
    risks: RiskItem[];
    canOpenRegister: boolean;
    onClose: () => void;
    onOpenInRegister: () => void;
}) {
    const isAr = locale !== 'en';
    const [page, setPage] = useState(1);
    const pageSize = 5;
    const [possibility, impact] = cell;
    const score = possibility * impact;
    const sev = getSeverityStyle(score);

    const matching = risks.filter(
        (r) =>
            r.status !== 'CLOSED' &&
            r.possibility === possibility &&
            r.impact === impact,
    );

    const paged = matching.slice((page - 1) * pageSize, page * pageSize);
    const BackArrow = isAr ? ArrowRight : ArrowLeft;

    return (
        <ModalShell
            title={
                isAr
                    ? `مخاطر الخلية (${possibility} × ${impact})`
                    : `Heatmap Cell (${possibility} × ${impact})`
            }
            onClose={onClose}
            onBack={onClose}
            backLabel={isAr ? 'رجوع' : 'Go Back'}
        >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                        style={{ backgroundColor: sev.bg, color: sev.text }}
                        className="rounded-full px-3 py-1 font-bold"
                    >
                        {isAr ? sev.labelAr : sev.labelEn} · {score} / 25
                    </span>
                    <span className="text-[var(--marsad-mute)]">
                        {isAr
                            ? `الاحتمال ${possibility} · الأثر ${impact} · ${matching.length} خطر`
                            : `Likelihood ${possibility} · Impact ${impact} · ${matching.length} risk(s)`}
                    </span>
                </div>

                {canOpenRegister && matching.length > 0 && (
                    <button
                        type="button"
                        onClick={onOpenInRegister}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--marsad-brand)] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-90 dark:text-[#0d1417]"
                    >
                        <span>
                            {isAr ? 'فتح في سجل المخاطر' : 'Open in Register'}
                        </span>
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                    </button>
                )}
            </div>

            {matching.length === 0 ? (
                <div className="rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-surface-alt)] p-6 text-center text-sm text-[var(--marsad-mute)]">
                    {isAr
                        ? 'لا توجد مخاطر نشطة في هذه الخلية حاليًا.'
                        : 'No active risks currently sit in this coordinate.'}
                </div>
            ) : (
                <ul className="divide-y divide-[var(--marsad-line)]">
                    {paged.map((risk) => (
                        <li key={risk.id} className="space-y-1 py-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-sm font-bold text-[var(--marsad-ink)]">
                                    {isAr
                                        ? risk.title_ar
                                        : risk.title_en || risk.title_ar}
                                </span>
                                <span className="rounded-full bg-[var(--marsad-surface-tint)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--marsad-brand)]">
                                    {isAr ? risk.status_ar : risk.status_en}
                                </span>
                            </div>
                            <p className="text-xs text-[var(--marsad-mute)]">
                                {isAr ? risk.department_ar : risk.department_en}{' '}
                                ·{' '}
                                {isAr
                                    ? risk.assignee_name_ar ||
                                      risk.responsible_role_label
                                    : risk.assignee_name_en ||
                                      risk.responsible_role_label}
                                {risk.closing_date
                                    ? ` · ${risk.closing_date}`
                                    : ''}
                            </p>
                            <p className="text-xs text-[var(--marsad-mute)]">
                                {risk.treatment_plan}
                            </p>
                        </li>
                    ))}
                </ul>
            )}

            <MarsadPagination
                locale={locale}
                totalItems={matching.length}
                currentPage={page}
                pageSize={pageSize}
                onPageChange={setPage}
            />

            <div className="mt-4 flex justify-start border-t border-[var(--marsad-line)] pt-3">
                <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--marsad-line)] px-4 py-2 text-sm font-semibold transition hover:bg-[var(--marsad-surface-tint)]"
                >
                    <BackArrow className="size-4" aria-hidden="true" />
                    <span>
                        {isAr ? 'رجوع للوحة المخاطر' : 'Go Back to Dashboard'}
                    </span>
                </button>
            </div>
        </ModalShell>
    );
}
