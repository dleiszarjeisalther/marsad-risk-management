import { router } from '@inertiajs/react';
import { CheckCircle2, Copy, Pencil, Plus, Trash2, UserPlus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MarsadPagination } from '@/components/marsad/MarsadPagination';
import { update as updateRisk } from '@/routes/marsad/risks';
import {
    autoAssign,
    destroy as destroyEmployee,
    store as storeEmployee,
    update as updateEmployee,
} from '@/actions/App/Http/Controllers/Marsad/TeamController';
import { getSeverityStyle, isExecutive, isLead } from '@/lib/marsad-i18n';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import type {
    DepartmentItem,
    MarsadLocale,
    RiskItem,
    UserItem,
    UserRoleCode,
} from '@/types/marsad';

interface MyTasksTabProps {
    locale: MarsadLocale;
    activeUser: UserItem;
    risks: RiskItem[];
    onOpenNewRisk: () => void;
    onRequestClosure: (risk: RiskItem) => void;
    onNotify: (msg: string) => void;
}

export function MyTasksTab({
    locale,
    activeUser,
    risks,
    onOpenNewRisk,
    onRequestClosure,
    onNotify,
}: MyTasksTabProps) {
    const isAr = locale !== 'en';
    const [notes, setNotes] = useState<Record<string, string>>({});
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(8);

    const myRisks = risks.filter(
        (r) =>
            r.assignee_user_id === activeUser.id ||
            (isExecutive(activeUser) && r.status === 'PENDING_CLOSURE'),
    );
    const activeMine = myRisks.filter((r) => r.status !== 'CLOSED');
    const safePage = Math.min(
        page,
        Math.max(1, Math.ceil(activeMine.length / pageSize)),
    );
    const pagedMine = activeMine.slice(
        (safePage - 1) * pageSize,
        safePage * pageSize,
    );
    const todayIso = new Date().toISOString().slice(0, 10);
    const overdueMine = activeMine.filter(
        (r) => r.closing_date && r.closing_date < todayIso,
    );

    const saveProgress = (risk: RiskItem) => {
        const note = (notes[risk.id] ?? risk.action_note ?? '').trim();
        router.patch(
            updateRisk.url(risk.id),
            {
                action_note: note,
                status:
                    risk.status === 'OPEN' ? 'UNDER_PROCESSING' : risk.status,
            },
            {
                preserveScroll: true,
                onSuccess: () =>
                    onNotify(isAr ? 'تم حفظ التحديث' : 'Progress update saved'),
            },
        );
    };

    return (
        <div className="space-y-4">
            <div className="marsad-card flex flex-wrap items-center justify-between gap-3 p-4 sm:p-6">
                <div>
                    <h2 className="text-xl font-bold">
                        {isAr
                            ? `مهامي – ${activeUser.name_ar}`
                            : `My Tasks – ${activeUser.name}`}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--marsad-mute)]">
                        {isAr
                            ? 'المخاطر المسندة لك. سجّل ما تم تنفيذه، وعند الاكتمال أرسل طلب اعتماد الإقفال.'
                            : 'Mitigation plans assigned to you. Record progress notes and submit evidence for closure sign-off.'}
                    </p>
                </div>

                {activeUser.role !== 'AUDITOR' && activeUser.can_add_risk && (
                    <button
                        type="button"
                        onClick={onOpenNewRisk}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--marsad-brand)] px-4 py-2 text-sm font-semibold text-white dark:text-[#0d1417]"
                    >
                        <Plus className="size-4" aria-hidden="true" />
                        <span>{isAr ? 'خطر جديد' : 'New Risk'}</span>
                    </button>
                )}
            </div>

            <div className="grid grid-cols-3 gap-3">
                <div className="marsad-card p-4">
                    <div className="marsad-kpi-num text-2xl sm:text-3xl">
                        {activeMine.length}
                    </div>
                    <div className="mt-1 text-xs text-[var(--marsad-mute)]">
                        {isAr ? 'مهام مفتوحة' : 'Open Tasks'}
                    </div>
                </div>
                <div className="marsad-card p-4">
                    <div
                        className="marsad-kpi-num text-2xl sm:text-3xl"
                        style={{
                            color:
                                overdueMine.length > 0
                                    ? 'var(--marsad-acc)'
                                    : 'inherit',
                        }}
                    >
                        {overdueMine.length}
                    </div>
                    <div className="mt-1 text-xs text-[var(--marsad-mute)]">
                        {isAr ? 'متأخرة' : 'Overdue'}
                    </div>
                </div>
                <div className="marsad-card p-4">
                    <div className="marsad-kpi-num text-2xl sm:text-3xl">
                        {myRisks.filter((r) => r.status === 'CLOSED').length}
                    </div>
                    <div className="mt-1 text-xs text-[var(--marsad-mute)]">
                        {isAr ? 'منجزة ومقفلة' : 'Completed'}
                    </div>
                </div>
            </div>

            <div className="grid gap-3">
                {pagedMine.length === 0 ? (
                    <div className="marsad-card p-8 text-center text-sm text-[var(--marsad-mute)]">
                        {isAr
                            ? 'لا توجد مهام مسندة لك حاليًا.'
                            : 'No active risks assigned to you.'}
                    </div>
                ) : (
                    pagedMine.map((risk) => {
                        const sev = getSeverityStyle(risk.risk_score);
                        return (
                            <div
                                key={risk.id}
                                className="marsad-card space-y-3 p-4 sm:p-5"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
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
                                        <span className="text-xs text-[var(--marsad-mute)]">
                                            {isAr
                                                ? risk.department_ar
                                                : risk.department_en}{' '}
                                            · {risk.closing_date ?? '—'}
                                        </span>
                                    </div>
                                    <span className="rounded-full bg-[var(--marsad-surface-tint)] px-2.5 py-0.5 text-xs font-medium text-[var(--marsad-brand)]">
                                        {isAr ? risk.status_ar : risk.status_en}
                                    </span>
                                </div>

                                <div>
                                    <h3 className="text-base font-bold">
                                        {isAr
                                            ? risk.title_ar
                                            : risk.title_en || risk.title_ar}
                                    </h3>
                                    <p className="mt-1 text-xs text-[var(--marsad-mute)]">
                                        {risk.treatment_plan}
                                    </p>
                                </div>

                                <textarea
                                    rows={2}
                                    value={
                                        notes[risk.id] ?? risk.action_note ?? ''
                                    }
                                    onChange={(e) =>
                                        setNotes((prev) => ({
                                            ...prev,
                                            [risk.id]: e.target.value,
                                        }))
                                    }
                                    placeholder={
                                        isAr
                                            ? 'اكتب ما تم إنجازه من خطة المعالجة…'
                                            : 'Describe mitigation progress or actions taken…'
                                    }
                                    className="w-full rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-card)] p-2.5 text-sm"
                                />

                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={() => saveProgress(risk)}
                                        className="min-h-[40px] rounded-xl border border-[var(--marsad-brand)] px-4 py-1.5 text-xs font-semibold text-[var(--marsad-brand)] transition hover:bg-[var(--marsad-surface-tint)]"
                                    >
                                        {isAr ? 'حفظ التحديث' : 'Save Update'}
                                    </button>
                                    {risk.status !== 'PENDING_CLOSURE' && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onRequestClosure(risk)
                                            }
                                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--marsad-brand)] px-4 py-1.5 text-xs font-semibold text-white dark:text-[#0d1417]"
                                        >
                                            <CheckCircle2
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                {isAr
                                                    ? 'إرسال لاعتماد الإقفال'
                                                    : 'Submit for Closure'}
                                            </span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            <MarsadPagination
                locale={locale}
                totalItems={activeMine.length}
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

interface TeamTabProps {
    locale: MarsadLocale;
    activeUser: UserItem;
    departments: DepartmentItem[];
    users: UserItem[];
    risks: RiskItem[];
    onNotify: (msg: string) => void;
}

export function TeamTab({
    locale,
    activeUser,
    departments,
    users,
    risks,
    onNotify,
}: TeamTabProps) {
    const isAr = locale !== 'en';
    const [nameAr, setNameAr] = useState('');
    const [deptId, setDeptId] = useState(departments[0]?.id ?? '');
    const [newDeptName, setNewDeptName] = useState('');
    const [role, setRole] = useState<UserRoleCode>('RISK_OWNER');
    const [duties, setDuties] = useState('');
    const [editingUser, setEditingUser] = useState<UserItem | null>(null);
    const [editNameAr, setEditNameAr] = useState('');
    const [editNameEn, setEditNameEn] = useState('');
    const [editDeptId, setEditDeptId] = useState('');
    const [editRole, setEditRole] = useState<UserRoleCode>('RISK_OWNER');
    const [editJobTitleAr, setEditJobTitleAr] = useState('');
    const [editJobTitleEn, setEditJobTitleEn] = useState('');
    const [editDuties, setEditDuties] = useState('');
    const [editCanAddRisk, setEditCanAddRisk] = useState(true);
    const [editCanEvaluate, setEditCanEvaluate] = useState(false);
    const [editCanManage, setEditCanManage] = useState(false);
    const [isSavingEmployee, setIsSavingEmployee] = useState(false);
    const [copiedCode, setCopiedCode] = useState<string | null>(null);
    const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const safePage = Math.min(
        page,
        Math.max(1, Math.ceil(users.length / pageSize)),
    );
    const pagedUsers = users.slice(
        (safePage - 1) * pageSize,
        safePage * pageSize,
    );

    const canManage =
        isExecutive(activeUser) || activeUser.can_manage_employees;
    const canEditEmployees = isExecutive(activeUser);
    const canAssign = isLead(activeUser);
    const isEditingSelf = editingUser?.id === activeUser.id;
    const unassignedRisks = risks.filter(
        (r) => r.assignee_user_id === null && r.status !== 'CLOSED',
    );
    const pendingReviews = risks.filter((r) => r.status === 'PENDING_CLOSURE');
    const todayIso = new Date().toISOString().slice(0, 10);

    const openEmployeeEditor = (employee: UserItem) => {
        setEditingUser(employee);
        setEditNameAr(employee.name_ar);
        setEditNameEn(employee.name);
        setEditDeptId(employee.department_id ?? '');
        setEditRole(employee.role);
        setEditJobTitleAr(employee.job_title_ar ?? '');
        setEditJobTitleEn(employee.job_title_en ?? '');
        setEditDuties(employee.duties ?? '');
        setEditCanAddRisk(employee.can_add_risk);
        setEditCanEvaluate(employee.can_evaluate);
        setEditCanManage(employee.can_manage_employees);
    };

    const saveEmployee = (event: React.FormEvent) => {
        event.preventDefault();
        if (!editingUser) {
            return;
        }

        setIsSavingEmployee(true);
        router.patch(
            updateEmployee.url(editingUser.id),
            {
                name_ar: editNameAr.trim(),
                name_en: editNameEn.trim() || null,
                department_id: editDeptId || null,
                role: isEditingSelf ? editingUser.role : editRole,
                job_title_ar: editJobTitleAr.trim() || null,
                job_title_en: editJobTitleEn.trim() || null,
                duties: editDuties.trim() || null,
                can_add_risk: editCanAddRisk,
                can_evaluate: editCanEvaluate,
                can_manage_employees: isEditingSelf ? true : editCanManage,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingUser(null);
                    onNotify(isAr ? 'تم تحديث الموظف' : 'Employee updated');
                },
                onFinish: () => setIsSavingEmployee(false),
            },
        );
    };

    useEffect(() => () => {
        if (copiedTimer.current) {
            clearTimeout(copiedTimer.current);
        }
    }, []);

    const copyEmployeeCode = async (code: string) => {
        let copied = false;

        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(code);
                copied = true;
            }
        } catch {
            copied = false;
        }

        if (!copied) {
            const textarea = document.createElement('textarea');
            textarea.value = code;
            textarea.setAttribute('readonly', '');
            textarea.style.position = 'fixed';
            textarea.style.left = '-9999px';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.focus();
            textarea.select();
            copied = document.execCommand('copy');
            document.body.removeChild(textarea);
        }

        if (!copied) {
            onNotify(isAr ? 'تعذر نسخ رمز الدخول' : 'Unable to copy login code');
            return;
        }

        setCopiedCode(code);
        if (copiedTimer.current) {
            clearTimeout(copiedTimer.current);
        }
        copiedTimer.current = setTimeout(() => setCopiedCode(null), 2000);
        onNotify(isAr ? 'تم نسخ رمز الدخول' : 'Login code copied');
    };

    const handleAddEmployee = (e: React.FormEvent) => {
        e.preventDefault();
        if (!nameAr.trim()) {
            return;
        }
        router.post(
            storeEmployee.url(),
            {
                name_ar: nameAr.trim(),
                department_id: newDeptName.trim() ? null : deptId,
                new_department_name: newDeptName.trim() || null,
                role,
                duties: duties.trim() || null,
                can_add_risk: role !== 'AUDITOR',
                can_evaluate: role !== 'RISK_OWNER' && role !== 'AUDITOR',
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setNameAr('');
                    setNewDeptName('');
                    setDuties('');
                },
            },
        );
    };

    const handleAutoAssign = () => {
        router.post(
            autoAssign.url(),
            {},
            {
                preserveScroll: true,
                onSuccess: () =>
                    onNotify(
                        isAr
                            ? 'تم توزيع المخاطر على مدراء الأقسام المعينين'
                            : 'Unassigned risks routed to department managers',
                    ),
            },
        );
    };

    const handleAddTrialEmployees = () => {
        const trialEmployees = [
            {
                name_ar: 'مسؤول المخاطر التجريبي',
                role: 'SUPER_ADMIN' as UserRoleCode,
                duties: 'Monitoring and renewing risk records',
            },
            {
                name_ar: 'مدير القسم التجريبي',
                role: 'DEPT_MANAGER' as UserRoleCode,
                duties: 'Reviewing department risks and actions',
            },
            {
                name_ar: 'موظف تجريبي',
                role: 'RISK_OWNER' as UserRoleCode,
                duties: 'Updating assigned mitigation actions',
            },
        ];

        trialEmployees.forEach((employee) => {
            router.post(
                storeEmployee.url(),
                {
                    name_ar: employee.name_ar,
                    department_id: deptId,
                    new_department_name: null,
                    role: employee.role,
                    duties: employee.duties,
                    can_add_risk: employee.role !== 'AUDITOR',
                    can_evaluate:
                        employee.role !== 'RISK_OWNER' &&
                        employee.role !== 'AUDITOR',
                },
                { preserveScroll: true },
            );
        });
        onNotify(isAr ? 'تمت إضافة موظفي الاختبار' : 'Trial employees added');
    };

    return (
        <div className="space-y-4">
            {/* Unassigned Risks Quick Assign */}
            {canAssign && (
                <div className="marsad-card p-4 sm:p-6">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="text-lg font-bold">
                                {isAr
                                    ? `مخاطر الأقسام والمخاطر غير المسندة (${unassignedRisks.length})`
                                    : `Department Risks & Unassigned (${unassignedRisks.length})`}
                            </h2>
                            <p className="mt-0.5 text-xs text-[var(--marsad-mute)]">
                                {isAr
                                    ? 'تطبيق حوكمة منع المخاطر اليتيمة (BR-RULE-04): إسناد كل خطر لموظف مسؤول.'
                                    : 'Zero-Orphan Governance (BR-RULE-04): assign an individual owner to every open risk.'}
                            </p>
                        </div>
                        {isExecutive(activeUser) && (
                            <button
                                type="button"
                                onClick={handleAutoAssign}
                                className="min-h-[40px] rounded-xl border border-[var(--marsad-brand)] px-3.5 py-2 text-xs font-semibold text-[var(--marsad-brand)] transition hover:bg-[var(--marsad-surface-tint)]"
                            >
                                {isAr
                                    ? 'وزّع المخاطر على مدراء الأقسام'
                                    : 'Auto-Assign to Dept Managers'}
                            </button>
                        )}
                    </div>

                    {unassignedRisks.length === 0 ? (
                        <p className="text-sm text-[var(--marsad-mute)]">
                            {isAr
                                ? 'جميع المخاطر مسندة حاليًا ✓'
                                : 'All open risks have assigned owners ✓'}
                        </p>
                    ) : (
                        <div className="grid gap-2">
                            {unassignedRisks.map((risk) => (
                                <div
                                    key={risk.id}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--marsad-line)] p-3"
                                >
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold">
                                            {isAr
                                                ? risk.title_ar
                                                : risk.title_en ||
                                                  risk.title_ar}
                                        </p>
                                        <p className="text-xs text-[var(--marsad-mute)]">
                                            {isAr
                                                ? risk.department_ar
                                                : risk.department_en}{' '}
                                            · {risk.responsible_role_label}
                                        </p>
                                    </div>
                                    <select
                                        defaultValue=""
                                        onChange={(e) => {
                                            if (!e.target.value) {
                                                return;
                                            }
                                            router.patch(
                                                updateRisk.url(risk.id),
                                                {
                                                    assignee_user_id: Number(
                                                        e.target.value,
                                                    ),
                                                },
                                                {
                                                    preserveScroll: true,
                                                    onSuccess: () =>
                                                        onNotify(
                                                            isAr
                                                                ? 'تم إسناد الخطر'
                                                                : 'Risk assigned',
                                                        ),
                                                },
                                            );
                                        }}
                                        className="min-h-[38px] rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-xs"
                                    >
                                        <option value="">
                                            {isAr
                                                ? 'اختر الموظف…'
                                                : 'Assign owner…'}
                                        </option>
                                        {users
                                            .filter((u) => u.role !== 'AUDITOR')
                                            .map((u) => (
                                                <option key={u.id} value={u.id}>
                                                    {isAr ? u.name_ar : u.name}
                                                </option>
                                            ))}
                                    </select>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {canAssign && (
                <div className="marsad-card p-4 sm:p-6">
                    <h2 className="text-lg font-bold">
                        {isAr ? 'مخاطر الأقسام' : 'Section risks'}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--marsad-mute)]">
                        {isAr
                            ? 'يُسند مدير القسم كل خطر إلى أحد موظفيه أو يحتفظ به ويتولى معالجته بنفسه.'
                            : 'The department manager assigns each risk to one of his employees or keeps it with him and handles it himself.'}
                    </p>
                    <div className="mt-3 divide-y divide-[var(--marsad-line)]">
                        {departments.map((department) => {
                            const sectionRisks = risks.filter(
                                (risk) =>
                                    risk.department_id === department.id &&
                                    risk.status !== 'CLOSED',
                            );
                            const unassignedCount = sectionRisks.filter(
                                (risk) => risk.assignee_user_id === null,
                            ).length;
                            const manager = isAr
                                ? department.manager_name_ar
                                : department.manager_name_en;

                            return (
                                <details
                                    key={department.id}
                                    className="group py-3"
                                >
                                    <summary className="flex cursor-pointer list-none items-center gap-2 text-sm [&::-webkit-details-marker]:hidden">
                                        <span className="min-w-0 flex-1">
                                            <strong className="text-base">
                                                {isAr
                                                    ? department.name_ar
                                                    : department.name_en}
                                            </strong>
                                            <span className="text-[var(--marsad-mute)]">
                                                {' · '}
                                                {sectionRisks.length}{' '}
                                                {isAr
                                                    ? 'خطر مفتوح'
                                                    : 'Open Risk'}
                                                {' · '}
                                                {isAr
                                                    ? 'المدير: '
                                                    : 'Manager: '}
                                                {manager ||
                                                    (isAr
                                                        ? 'لا يوجد مدير قسم'
                                                        : 'No department manager')}
                                            </span>
                                        </span>
                                        {unassignedCount > 0 && (
                                            <span className="shrink-0 rounded-full bg-[#f58220] px-3 py-1 text-xs font-semibold text-white">
                                                {unassignedCount}{' '}
                                                {isAr
                                                    ? 'بدون إسناد'
                                                    : 'without attribution'}
                                            </span>
                                        )}
                                        <span className="text-[var(--marsad-mute)] transition group-open:rotate-90">
                                            ◀
                                        </span>
                                    </summary>
                                    <div className="mt-3 overflow-x-auto">
                                        {sectionRisks.length === 0 ? (
                                            <p className="text-sm text-[var(--marsad-mute)]">
                                                {isAr
                                                    ? 'لا توجد مخاطر مفتوحة.'
                                                    : 'No open risks.'}
                                            </p>
                                        ) : (
                                            <table className="w-full min-w-[620px] border-collapse text-xs">
                                                <thead>
                                                    <tr className="border-b border-[var(--marsad-line)] text-[var(--marsad-mute)]">
                                                        <th className="px-2 py-2 text-start font-medium">
                                                            {isAr
                                                                ? 'الخطر'
                                                                : 'Risk'}
                                                        </th>
                                                        <th className="px-2 py-2 text-start font-medium">
                                                            {isAr
                                                                ? 'المسند له'
                                                                : 'Assigned to'}
                                                        </th>
                                                        <th className="px-2 py-2 text-start font-medium">
                                                            {isAr
                                                                ? 'الحالة'
                                                                : 'Status'}
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-[var(--marsad-line)]">
                                                    {sectionRisks.map(
                                                        (risk) => {
                                                            const assignee =
                                                                users.find(
                                                                    (user) =>
                                                                        user.id ===
                                                                        risk.assignee_user_id,
                                                                );
                                                            return (
                                                                <tr
                                                                    key={
                                                                        risk.id
                                                                    }
                                                                >
                                                                    <td className="px-2 py-2 font-semibold">
                                                                        {isAr
                                                                            ? risk.title_ar
                                                                            : risk.title_en ||
                                                                              risk.title_ar}
                                                                    </td>
                                                                    <td className="px-2 py-2">
                                                                        <select
                                                                            value={
                                                                                risk.assignee_user_id ??
                                                                                ''
                                                                            }
                                                                            onChange={(
                                                                                event,
                                                                            ) => {
                                                                                const value =
                                                                                    event
                                                                                        .target
                                                                                        .value;
                                                                                if (
                                                                                    !value
                                                                                )
                                                                                    return;
                                                                                router.patch(
                                                                                    updateRisk.url(
                                                                                        risk.id,
                                                                                    ),
                                                                                    {
                                                                                        assignee_user_id:
                                                                                            Number(
                                                                                                value,
                                                                                            ),
                                                                                    },
                                                                                    {
                                                                                        preserveScroll: true,
                                                                                    },
                                                                                );
                                                                            }}
                                                                            className="min-h-[34px] rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-2"
                                                                        >
                                                                            <option value="">
                                                                                {assignee
                                                                                    ? isAr
                                                                                        ? assignee.name_ar
                                                                                        : assignee.name
                                                                                    : isAr
                                                                                      ? 'بدون إسناد'
                                                                                      : 'Unassigned'}
                                                                            </option>
                                                                            {users
                                                                                .filter(
                                                                                    (
                                                                                        user,
                                                                                    ) =>
                                                                                        user.role !==
                                                                                        'AUDITOR',
                                                                                )
                                                                                .map(
                                                                                    (
                                                                                        user,
                                                                                    ) => (
                                                                                        <option
                                                                                            key={
                                                                                                user.id
                                                                                            }
                                                                                            value={
                                                                                                user.id
                                                                                            }
                                                                                        >
                                                                                            {isAr
                                                                                                ? user.name_ar
                                                                                                : user.name}
                                                                                        </option>
                                                                                    ),
                                                                                )}
                                                                        </select>
                                                                    </td>
                                                                    <td className="px-2 py-2 text-[var(--marsad-mute)]">
                                                                        {isAr
                                                                            ? risk.status_ar
                                                                            : risk.status_en}
                                                                    </td>
                                                                </tr>
                                                            );
                                                        },
                                                    )}
                                                </tbody>
                                            </table>
                                        )}
                                    </div>
                                </details>
                            );
                        })}
                    </div>
                </div>
            )}

            <div className="grid gap-4 lg:grid-cols-2">
                <div className="marsad-card p-4 sm:p-6">
                    <h3 className="text-lg font-bold">
                        {isAr ? 'الوارد للمراجعة' : 'Incoming for Review'}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--marsad-mute)]">
                        {isAr
                            ? 'التحديثات التي أرسلها الموظفون وتحتاج اعتماد المسؤول.'
                            : 'Updates submitted by staff that are waiting for owner review.'}
                    </p>
                    <div className="mt-4 flex items-end gap-3">
                        <span className="marsad-kpi-num text-3xl">
                            {pendingReviews.length}
                        </span>
                        <span className="pb-1 text-xs text-[var(--marsad-mute)]">
                            {isAr
                                ? 'طلب إقفال معلّق'
                                : 'pending closure request(s)'}
                        </span>
                    </div>
                    {pendingReviews.length > 0 && (
                        <ul className="mt-3 space-y-2 text-sm">
                            {pendingReviews.slice(0, 3).map((risk) => (
                                <li
                                    key={risk.id}
                                    className="rounded-lg bg-[var(--marsad-surface-alt)] px-3 py-2"
                                >
                                    {isAr
                                        ? risk.title_ar
                                        : risk.title_en || risk.title_ar}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="marsad-card p-4 sm:p-6">
                    <h3 className="text-lg font-bold">
                        {isAr ? 'تسلسل الاعتماد' : 'Approval Chain'}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--marsad-mute)]">
                        {isAr
                            ? 'يمر تحديث الموظف بالمستويات بالترتيب، ويتجاوز المستوى غير المعيّن تلقائيًا.'
                            : 'Staff updates move through the configured levels in order; empty levels are skipped automatically.'}
                    </p>
                    <ol className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold">
                        {(isAr
                            ? [
                                  'الموظف',
                                  'مدير القسم',
                                  'مسؤول المخاطر',
                                  'الإدارة العليا',
                              ]
                            : [
                                  'Staff member',
                                  'Department manager',
                                  'Risk officer',
                                  'Executive management',
                              ]
                        ).map((step, index, steps) => (
                            <li key={step} className="flex items-center gap-2">
                                <span className="rounded-full bg-[var(--marsad-surface-tint)] px-3 py-1.5 text-[var(--marsad-brand)]">
                                    {step}
                                </span>
                                {index < steps.length - 1 && (
                                    <span className="text-[var(--marsad-mute)]">
                                        →
                                    </span>
                                )}
                            </li>
                        ))}
                    </ol>
                </div>
            </div>

            {/* Add Employee Form */}
            {canManage && (
                <form
                    onSubmit={handleAddEmployee}
                    className="marsad-card p-4 sm:p-6"
                >
                    <h3 className="mb-3 text-lg font-bold">
                        {isAr ? 'إضافة موظف جديد' : 'Add Staff Member'}
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        <div>
                            <label
                                htmlFor="emp-name"
                                className="mb-1 block text-xs font-medium"
                            >
                                {isAr ? 'الاسم' : 'Name'}
                            </label>
                            <input
                                id="emp-name"
                                required
                                value={nameAr}
                                onChange={(e) => setNameAr(e.target.value)}
                                placeholder={
                                    isAr ? 'م. طارق الشهري' : 'Eng. Tariq'
                                }
                                className="min-h-[40px] w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                            />
                        </div>
                        <div>
                            <label
                                htmlFor="emp-dept"
                                className="mb-1 block text-xs font-medium"
                            >
                                {isAr ? 'القسم' : 'Department'}
                            </label>
                            <select
                                id="emp-dept"
                                value={deptId}
                                onChange={(e) => setDeptId(e.target.value)}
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
                                htmlFor="emp-new-dept"
                                className="mb-1 block text-xs font-medium"
                            >
                                {isAr ? 'أو قسم جديد' : 'Or New Department'}
                            </label>
                            <input
                                id="emp-new-dept"
                                value={newDeptName}
                                onChange={(e) => setNewDeptName(e.target.value)}
                                placeholder={isAr ? 'اختياري' : 'Optional'}
                                className="min-h-[40px] w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                            />
                        </div>
                        <div>
                            <label
                                htmlFor="emp-role"
                                className="mb-1 block text-xs font-medium"
                            >
                                {isAr ? 'الوظيفة / الدور' : 'Role'}
                            </label>
                            <select
                                id="emp-role"
                                value={role}
                                onChange={(e) =>
                                    setRole(e.target.value as UserRoleCode)
                                }
                                className="min-h-[40px] w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                            >
                                <option value="RISK_OWNER">
                                    {isAr ? 'موظف / مسؤول خطر' : 'Risk Owner'}
                                </option>
                                <option value="DEPT_MANAGER">
                                    {isAr ? 'مدير قسم' : 'Department Manager'}
                                </option>
                                <option value="SUPER_ADMIN">
                                    {isAr ? 'مسؤول المخاطر' : 'Risk Officer'}
                                </option>
                                <option value="GM">
                                    {isAr ? 'الإدارة العليا' : 'General Manager'}
                                </option>
                                <option value="AUDITOR">
                                    {isAr
                                        ? 'المدقق الداخلي'
                                        : 'Internal Auditor'}
                                </option>
                            </select>
                        </div>
                        <div className="flex items-end">
                            <button
                                type="submit"
                                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--marsad-brand)] px-4 py-2 text-sm font-semibold text-white dark:text-[#0d1417]"
                            >
                                <UserPlus
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                <span>{isAr ? 'إضافة' : 'Add'}</span>
                            </button>
                        </div>
                    </div>
                </form>
            )}

            {/* Team Directory Table */}
            <div className="marsad-card p-4 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-bold">
                            {isAr
                                ? 'الموظفون والصلاحيات'
                                : 'Staff and authorities'}
                        </h3>
                        <p className="mt-1 text-sm text-[var(--marsad-mute)]">
                            {isAr
                                ? 'توزيع المخاطر والصلاحيات وأعباء العمل حسب الموظف.'
                                : 'Assign risks, authorities, duties, jobs, and sections for every staff member.'}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {isExecutive(activeUser) && (
                            <button
                                type="button"
                                onClick={handleAutoAssign}
                                className="min-h-[40px] rounded-xl border border-[var(--marsad-brand)] px-3.5 py-2 text-xs font-semibold text-[var(--marsad-brand)]"
                            >
                                {isAr
                                    ? 'وزّع المخاطر على مدراء الأقسام'
                                    : 'Distribute the risks among department managers'}
                            </button>
                        )}
                        {canManage && (
                            <button
                                type="button"
                                onClick={handleAddTrialEmployees}
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--marsad-brand)] px-3.5 py-2 text-xs font-semibold text-[var(--marsad-brand)]"
                            >
                                <UserPlus
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                {isAr
                                    ? 'إضافة موظفي اختبار'
                                    : 'Add trial employees'}
                            </button>
                        )}
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="marsad-stack-table w-full border-collapse text-sm lg:min-w-[980px]">
                        <thead>
                            <tr className="border-b border-[var(--marsad-line)] text-xs text-[var(--marsad-mute)]">
                                <th className="px-2 py-2 text-start font-medium">
                                    {isAr ? 'المخاطر' : 'Risks'}
                                </th>
                                <th className="px-2 py-2 text-start font-medium">
                                    {isAr ? 'الصلاحيات' : 'Powers'}
                                </th>
                                <th className="px-2 py-2 text-start font-medium">
                                    {isAr ? 'أعباء العمل' : 'Job duties'}
                                </th>
                                <th className="px-2 py-2 text-start font-medium">
                                    {isAr ? 'الوظيفة' : 'Job'}
                                </th>
                                <th className="px-2 py-2 text-start font-medium">
                                    {isAr ? 'القسم' : 'Section'}
                                </th>
                                <th className="px-2 py-2 text-start font-medium">
                                    {isAr ? 'الموظف' : 'Employee'}
                                </th>
                                <th className="px-2 py-2 text-start font-medium">
                                    {isAr ? 'إجراء' : 'Action'}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--marsad-line)]">
                            {pagedUsers.map((u) => {
                                const assigned = risks.filter(
                                    (r) =>
                                        r.assignee_user_id === u.id &&
                                        r.status !== 'CLOSED',
                                );
                                const overdue = assigned.filter(
                                    (r) =>
                                        r.closing_date &&
                                        r.closing_date < todayIso,
                                ).length;
                                return (
                                    <tr key={u.id}>
                                        <td data-label={isAr ? 'المخاطر' : 'Risks'} className="px-2 py-2.5 text-center font-bold">
                                            {assigned.length}
                                        </td>
                                        <td data-label={isAr ? 'الصلاحيات' : 'Permissions'} className="px-2 py-2.5">
                                            <div className="space-y-1.5 text-xs">
                                                {[
                                                    [
                                                        u.can_add_risk,
                                                        isAr
                                                            ? 'إضافة المخاطر'
                                                            : 'Add risks',
                                                    ],
                                                    [
                                                        u.can_evaluate,
                                                        isAr
                                                            ? 'تقييم المخاطر'
                                                            : 'Evaluate risks',
                                                    ],
                                                    [
                                                        isLead(u),
                                                        isAr
                                                            ? 'عرض مخاطر القسم'
                                                            : 'View division risks',
                                                    ],
                                                    [
                                                        u.can_manage_employees,
                                                        isAr
                                                            ? 'إدارة الموظفين'
                                                            : 'Manage employees',
                                                    ],
                                                ].map(([enabled, label]) => (
                                                    <label
                                                        key={String(label)}
                                                        className="flex items-center gap-2 whitespace-nowrap"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={Boolean(
                                                                enabled,
                                                            )}
                                                            disabled
                                                            className="size-4 accent-[var(--marsad-brand)]"
                                                        />
                                                        <span>{label}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </td>
                                        <td data-label={isAr ? 'أعباء العمل' : 'Job duties'} className="px-2 py-2.5">
                                            <textarea
                                                readOnly
                                                rows={3}
                                                value={
                                                    u.duties ||
                                                    (isAr
                                                        ? 'مثال: المتابعة والتجديد'
                                                        : 'Example: Monitoring and renewing')
                                                }
                                                className="w-40 resize-none rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] p-2 text-xs text-[var(--marsad-mute)]"
                                            />
                                            {overdue > 0 && (
                                                <div className="mt-1 text-[10px] font-bold text-[#c82333]">
                                                    {overdue}{' '}
                                                    {isAr
                                                        ? 'متأخرة'
                                                        : 'overdue'}
                                                </div>
                                            )}
                                        </td>
                                        <td data-label={isAr ? 'الوظيفة' : 'Job'} className="px-2 py-2.5">
                                            <select
                                                disabled
                                                value={u.role}
                                                onChange={() => undefined}
                                                className="min-h-[38px] w-44 rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-2 text-xs"
                                            >
                                                <option value={u.role}>
                                                    {isAr
                                                        ? u.role_ar
                                                        : u.role_en}
                                                </option>
                                            </select>
                                        </td>
                                        <td data-label={isAr ? 'القسم' : 'Section'} className="px-2 py-2.5">
                                            <select
                                                disabled
                                                value={String(
                                                    u.department_id ?? '',
                                                )}
                                                onChange={() => undefined}
                                                className="min-h-[38px] w-44 rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-2 text-xs"
                                            >
                                                <option
                                                    value={String(
                                                        u.department_id ?? '',
                                                    )}
                                                >
                                                    {isAr
                                                        ? u.department_name_ar ||
                                                          '—'
                                                        : u.department_name_en ||
                                                          '—'}
                                                </option>
                                            </select>
                                        </td>
                                        <td data-label={isAr ? 'الموظف' : 'Employee'} className="px-2 py-2.5 font-semibold">
                                            {isAr ? u.name_ar : u.name}
                                            {u.id === activeUser.id && (
                                                <div className="text-xs text-[var(--marsad-mute)]">
                                                    ({isAr ? 'أنت' : 'you'})
                                                </div>
                                            )}
                                            <div className="text-xs font-normal text-[var(--marsad-mute)]">
                                                {u.job_title_en ||
                                                    u.job_title_ar}
                                            </div>
                                            {u.employee_code && (
                                                <button
                                                    type="button"
                                                    onClick={() => void copyEmployeeCode(u.employee_code!)}
                                                    className="mt-1 inline-flex min-h-11 items-center gap-1.5 rounded-md border border-[var(--marsad-line)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--marsad-brand)]"
                                                    aria-label={isAr ? 'نسخ رمز الدخول' : 'Copy login code'}
                                                    title={copiedCode === u.employee_code ? (isAr ? 'تم النسخ' : 'Copied') : undefined}
                                                >
                                                    {copiedCode === u.employee_code ? (
                                                        <CheckCircle2 className="size-4" aria-hidden="true" />
                                                    ) : (
                                                        <Copy className="size-3" aria-hidden="true" />
                                                    )}
                                                    {copiedCode === u.employee_code
                                                        ? (isAr ? 'تم النسخ' : 'Copied')
                                                        : u.employee_code}
                                                </button>
                                            )}
                                        </td>
                                        <td data-label={isAr ? 'إجراء' : 'Action'} className="px-2 py-2.5">
                                            <div className="flex items-center gap-2">
                                            {canEditEmployees && (
                                                <button
                                                    type="button"
                                                    onClick={() => openEmployeeEditor(u)}
                                                    className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-[var(--marsad-line)] px-2.5 py-1.5 text-xs font-semibold"
                                                >
                                                    <Pencil className="size-3.5" aria-hidden="true" />
                                                    {isAr ? 'تعديل' : 'Edit'}
                                                </button>
                                            )}
                                            {canManage &&
                                                u.id !== activeUser.id && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (
                                                                !window.confirm(
                                                                    isAr
                                                                        ? 'هل تريد إزالة هذا الموظف؟'
                                                                        : 'Remove this employee?',
                                                                )
                                                            ) {
                                                                return;
                                                            }
                                                            router.delete(
                                                                destroyEmployee.url(
                                                                    u.id,
                                                                ),
                                                                {
                                                                    preserveScroll: true,
                                                                    onSuccess:
                                                                        () =>
                                                                            onNotify(
                                                                                isAr
                                                                                    ? 'تمت إزالة الموظف'
                                                                                    : 'Employee removed',
                                                                            ),
                                                                },
                                                            );
                                                        }}
                                                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--marsad-brand)] px-2.5 py-1.5 text-xs font-semibold text-[var(--marsad-brand)]"
                                                    >
                                                        <Trash2
                                                            className="size-3.5"
                                                            aria-hidden="true"
                                                        />
                                                        {isAr
                                                            ? 'حذف'
                                                            : 'delete'}
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <MarsadPagination
                    locale={locale}
                    totalItems={users.length}
                    currentPage={safePage}
                    pageSize={pageSize}
                    onPageChange={setPage}
                    onPageSizeChange={(size) => {
                        setPageSize(size);
                        setPage(1);
                    }}
                />
            </div>

            <Sheet open={editingUser !== null} onOpenChange={(open) => !open && setEditingUser(null)}>
                <SheetContent
                    side="bottom"
                    className="bottom-0 left-0 right-0 h-[92dvh] w-full rounded-t-xl border-t px-4
                        sm:!top-1/2 sm:!bottom-auto sm:!left-1/2 sm:!right-auto
                        sm:!h-auto sm:!min-h-[480px] sm:!w-[720px] md:!w-[800px] sm:!max-w-[calc(100vw-4rem)]
                        sm:!-translate-x-1/2 sm:!-translate-y-1/2
                        sm:!rounded-2xl sm:!border sm:!shadow-2xl
                        sm:!p-8
                        scrollbar-hide"
                >
                    <SheetHeader className="px-1 sm:px-0">
                        <SheetTitle>
                            {isAr ? 'تعديل الموظف' : 'Edit employee'}
                        </SheetTitle>
                        <SheetDescription>
                            {isAr
                                ? 'حدّث بيانات الموظف والصلاحيات وتعيينه للقسم.'
                                : 'Update the employee profile, department, role, and permissions.'}
                        </SheetDescription>
                    </SheetHeader>

                    {editingUser && (
                        <form onSubmit={saveEmployee} className="flex min-h-0 flex-1 flex-col">
                            <div className="min-h-0 flex-1 overflow-y-auto px-1 pb-4 sm:px-0 sm:pb-0">
                            <div className="grid gap-6">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium" htmlFor="edit-name-ar">
                                        {isAr ? 'الاسم بالعربية' : 'Arabic name'}
                                    </label>
                                    <input id="edit-name-ar" dir="rtl" required value={editNameAr} onChange={(event) => setEditNameAr(event.target.value)} className="min-h-11 w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-right text-sm" />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium" htmlFor="edit-name-en">
                                        {isAr ? 'الاسم بالإنجليزية' : 'English name'}
                                    </label>
                                    <input id="edit-name-en" value={editNameEn} onChange={(event) => setEditNameEn(event.target.value)} className="min-h-11 w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm" />
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium" htmlFor="edit-role">
                                        {isAr ? 'الدور' : 'Role'}
                                    </label>
                                    <select id="edit-role" value={editRole} disabled={isEditingSelf} onChange={(event) => setEditRole(event.target.value as UserRoleCode)} className="min-h-11 w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm disabled:cursor-not-allowed disabled:opacity-60">
                                        <option value="RISK_OWNER">{isAr ? 'موظف / مسؤول خطر' : 'Risk Owner'}</option>
                                        <option value="DEPT_MANAGER">{isAr ? 'مدير قسم' : 'Department Manager'}</option>
                                        <option value="SUPER_ADMIN">{isAr ? 'مسؤول المخاطر' : 'Risk Officer'}</option>
                                        <option value="GM">{isAr ? 'الإدارة العليا' : 'General Manager'}</option>
                                        <option value="AUDITOR">{isAr ? 'المدقق الداخلي' : 'Internal Auditor'}</option>
                                    </select>
                                    {isEditingSelf && (
                                        <p className="mt-1 text-xs text-[var(--marsad-mute)]">
                                            {isAr ? 'لا يمكنك إزالة وصول المسؤول من حسابك.' : 'You cannot remove your own admin access'}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium" htmlFor="edit-department">
                                        {isAr ? 'القسم' : 'Department'}
                                    </label>
                                    <select id="edit-department" value={editDeptId} onChange={(event) => setEditDeptId(event.target.value)} className="min-h-11 w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm">
                                        <option value="">{isAr ? 'بدون قسم' : 'No department'}</option>
                                        {departments.map((department) => (
                                            <option key={department.id} value={department.id}>{isAr ? department.name_ar : department.name_en}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium" htmlFor="edit-job-ar">{isAr ? 'المسمى العربي' : 'Arabic job title'}</label>
                                    <input id="edit-job-ar" dir="rtl" value={editJobTitleAr} onChange={(event) => setEditJobTitleAr(event.target.value)} className="min-h-11 w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-right text-sm" />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium" htmlFor="edit-job-en">{isAr ? 'المسمى الإنجليزي' : 'English job title'}</label>
                                    <input id="edit-job-en" value={editJobTitleEn} onChange={(event) => setEditJobTitleEn(event.target.value)} className="min-h-11 w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm" />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium" htmlFor="edit-duties">{isAr ? 'أعباء العمل' : 'Job duties'}</label>
                                <textarea id="edit-duties" dir="rtl" rows={4} value={editDuties} onChange={(event) => setEditDuties(event.target.value)} className="w-full resize-y rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] p-3 text-right text-sm" />
                            </div>

                            <fieldset className="rounded-lg border border-[var(--marsad-line)] p-3 sm:p-4">
                                <legend className="px-1 text-xs font-semibold">{isAr ? 'الصلاحيات' : 'Permissions'}</legend>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={editCanAddRisk} onChange={(event) => setEditCanAddRisk(event.target.checked)} className="size-4" />{isAr ? 'إضافة المخاطر' : 'Add risks'}</label>
                                    <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={editCanEvaluate} onChange={(event) => setEditCanEvaluate(event.target.checked)} className="size-4" />{isAr ? 'تقييم المخاطر' : 'Evaluate risks'}</label>
                                    <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={['GM', 'SUPER_ADMIN', 'DEPT_MANAGER'].includes(editRole)} disabled className="size-4 disabled:opacity-60" />{isAr ? 'عرض مخاطر القسم' : 'View division risks'}</label>
                                    <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={isEditingSelf ? true : editCanManage} disabled={isEditingSelf} onChange={(event) => setEditCanManage(event.target.checked)} className="size-4 disabled:opacity-60" />{isAr ? 'إدارة الموظفين' : 'Manage employees'}</label>
                                </div>
                            </fieldset>

                            {editingUser.employee_code && (
                                <button type="button" onClick={() => void copyEmployeeCode(editingUser.employee_code!)} title={copiedCode === editingUser.employee_code ? (isAr ? 'تم النسخ' : 'Copied') : undefined} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[var(--marsad-line)] px-3 font-mono text-sm font-semibold">
                                    {copiedCode === editingUser.employee_code ? (
                                        <CheckCircle2 className="size-4" aria-hidden="true" />
                                    ) : (
                                        <Copy className="size-4" aria-hidden="true" />
                                    )}
                                    {copiedCode === editingUser.employee_code
                                        ? (isAr ? 'تم النسخ' : 'Copied')
                                        : `${isAr ? 'نسخ رمز الدخول:' : 'Copy login code:'} ${editingUser.employee_code}`}
                                </button>
                            )}
                            </div>
                            </div>

                            <SheetFooter className="sticky bottom-0 mt-0 border-t border-[var(--marsad-line)] bg-[var(--marsad-card)] px-1 py-3 sm:static sm:border-0 sm:bg-transparent sm:px-0 sm:py-0">
                                <div className="flex flex-col gap-3 sm:flex-row sm:justify-end sm:gap-4">
                                    <button type="button" onClick={() => setEditingUser(null)} className="min-h-11 rounded-lg border border-[var(--marsad-line)] px-6 text-sm font-semibold sm:w-auto">{isAr ? 'إلغاء' : 'Cancel'}</button>
                                    <button type="submit" disabled={isSavingEmployee || !editNameAr.trim()} className="min-h-11 rounded-lg bg-[var(--marsad-brand)] px-6 text-sm font-semibold text-white disabled:opacity-60 sm:w-auto">{isAr ? 'حفظ التغييرات' : 'Save changes'}</button>
                                </div>
                            </SheetFooter>
                        </form>
                    )}
                </SheetContent>
            </Sheet>
        </div>
    );
}
