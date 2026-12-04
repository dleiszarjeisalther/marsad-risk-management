import { router } from '@inertiajs/react';
import {
    Bell,
    CheckSquare,
    ClipboardCheck,
    Copy,
    Eye,
    EyeOff,
    FileSpreadsheet,
    FileText,
    Globe,
    LayoutDashboard,
    ListChecks,
    LogOut,
    Menu,
    Moon,
    Settings,
    ShieldAlert,
    ShieldCheck,
    Sun,
    TrendingUp,
    Users,
    UserCircle,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
    readAllNotifications,
    readNotification,
    switchLocale,
} from '@/actions/App/Http/Controllers/Marsad/MarsadWorkspaceController';
import { useAppearance } from '@/hooks/use-appearance';
import { getAllowedTabs, SPECIALTY_OPTIONS, tabLabel } from '@/lib/marsad-i18n';
import { logout } from '@/routes';
import type {
    MarsadLocale,
    MarsadTab,
    NotificationItem,
    OrganizationData,
    UserItem,
} from '@/types/marsad';

interface MarsadHeaderProps {
    locale: MarsadLocale;
    organization: OrganizationData;
    activeUser: UserItem;
    activeTab: MarsadTab;
    onSelectTab: (tab: MarsadTab) => void;
    notifications: NotificationItem[];
    pendingApprovalsCount: number;
    overdueRisksCount: number;
    onNotify?: (message: string) => void;
}

const TAB_ICONS: Record<
    MarsadTab,
    React.ComponentType<{ className?: string }> | null
> = {
    dash: LayoutDashboard,
    mine: CheckSquare,
    team: Users,
    ai: null,
    reg: ShieldAlert,
    close: ClipboardCheck,
    appr: ShieldCheck,
    data: FileSpreadsheet,
    prio: TrendingUp,
    rep: FileText,
    audit: ListChecks,
    setup: Settings,
};

export function MarsadHeader({
    locale,
    organization,
    activeUser,
    activeTab,
    onSelectTab,
    notifications,
    pendingApprovalsCount,
    overdueRisksCount,
    onNotify,
}: MarsadHeaderProps) {
    const [bellOpen, setBellOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [accountOpen, setAccountOpen] = useState(false);
    const [employeeCodeVisible, setEmployeeCodeVisible] = useState(false);
    const [logoutProcessing, setLogoutProcessing] = useState(false);
    const alertButtonRef = useRef<HTMLButtonElement>(null);
    const alertPanelRef = useRef<HTMLDivElement>(null);
    const accountButtonRef = useRef<HTMLButtonElement>(null);
    const accountPanelRef = useRef<HTMLDivElement>(null);
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const isAr = locale !== 'en';
    const allowedTabs = getAllowedTabs(activeUser);
    const unreadCount = notifications.filter((n) => !n.is_read).length;

    useEffect(() => {
        if (!mobileMenuOpen && !bellOpen && !accountOpen) {
            return;
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setMobileMenuOpen(false);
                if (bellOpen) {
                    setBellOpen(false);
                    requestAnimationFrame(() =>
                        alertButtonRef.current?.focus(),
                    );
                }
                if (accountOpen) {
                    setAccountOpen(false);
                    setEmployeeCodeVisible(false);
                    requestAnimationFrame(() =>
                        accountButtonRef.current?.focus(),
                    );
                }
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [mobileMenuOpen, bellOpen, accountOpen]);

    useEffect(() => {
        if (!bellOpen) {
            return;
        }

        const onPointerDown = (event: PointerEvent) => {
            const target = event.target as Node;
            if (
                !alertPanelRef.current?.contains(target) &&
                !alertButtonRef.current?.contains(target)
            ) {
                setBellOpen(false);
                requestAnimationFrame(() => alertButtonRef.current?.focus());
            }
        };

        document.addEventListener('pointerdown', onPointerDown);

        return () => document.removeEventListener('pointerdown', onPointerDown);
    }, [bellOpen]);

    useEffect(() => {
        if (!accountOpen) {
            return;
        }

        const onPointerDown = (event: PointerEvent) => {
            const target = event.target as Node;
            if (
                !accountPanelRef.current?.contains(target) &&
                !accountButtonRef.current?.contains(target)
            ) {
                setAccountOpen(false);
                setEmployeeCodeVisible(false);
                requestAnimationFrame(() => accountButtonRef.current?.focus());
            }
        };

        document.addEventListener('pointerdown', onPointerDown);

        return () => document.removeEventListener('pointerdown', onPointerDown);
    }, [accountOpen]);

    const specialtyLabel = (organization.specialty_tags || [])
        .filter((k) => k !== 'common')
        .map((k) => {
            const match = SPECIALTY_OPTIONS.find((s) => s.key === k);
            return match ? (isAr ? match.ar : match.en) : k;
        })
        .join(isAr ? '، ' : ', ');

    const handleLocaleToggle = () => {
        const nextLocale: MarsadLocale = isAr ? 'en' : 'ar';
        document.documentElement.dir = nextLocale === 'en' ? 'ltr' : 'rtl';
        document.documentElement.lang = nextLocale;
        setMobileMenuOpen(false);
        setBellOpen(false);
        setAccountOpen(false);
        setEmployeeCodeVisible(false);

        router.post(
            switchLocale.url(),
            { locale: nextLocale },
            { preserveScroll: true },
        );
    };

    const handleThemeToggle = () => {
        updateAppearance(resolvedAppearance === 'dark' ? 'light' : 'dark');
    };

    const handleMarkAllRead = () => {
        router.post(
            readAllNotifications.url(),
            {},
            { preserveScroll: true, preserveState: true },
        );
    };

    const handleNotificationClick = (item: NotificationItem) => {
        if (!item.is_read) {
            router.post(
                readNotification.url(item.id),
                {},
                { preserveScroll: true, preserveState: true },
            );
        }
        if (item.target_tab && allowedTabs.includes(item.target_tab)) {
            onSelectTab(item.target_tab);
        }
        setBellOpen(false);
    };

    const closeAlerts = () => {
        setBellOpen(false);
        requestAnimationFrame(() => alertButtonRef.current?.focus());
    };

    const handleCopyEmployeeCode = async () => {
        if (!activeUser.employee_code) {
            return;
        }

        let copied = false;

        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(activeUser.employee_code);
                copied = true;
            }
        } catch {
            copied = false;
        }

        if (!copied) {
            const textarea = document.createElement('textarea');
            textarea.value = activeUser.employee_code;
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

        onNotify?.(
            copied
                ? (isAr ? 'تم نسخ رمز الموظف' : 'Employee code copied')
                : (isAr ? 'تعذر نسخ رمز الموظف' : 'Unable to copy the employee code'),
        );
    };

    const handleLogout = () => {
        setAccountOpen(false);
        setEmployeeCodeVisible(false);
        setLogoutProcessing(true);
        router.post(
            logout.url(),
            {},
            {
                onFinish: () => setLogoutProcessing(false),
            },
        );
    };

    const handleMobileTabSelect = (tab: MarsadTab) => {
        onSelectTab(tab);
        setMobileMenuOpen(false);
    };

    const toggleAccount = () => {
        setAccountOpen((prev) => {
            const next = !prev;
            if (next) {
                setBellOpen(false);
            } else {
                setEmployeeCodeVisible(false);
            }

            return next;
        });
    };

    const toggleAlerts = () => {
        setBellOpen((prev) => {
            const next = !prev;
            if (next) {
                setAccountOpen(false);
                setEmployeeCodeVisible(false);
            }

            return next;
        });
    };

    const mobilePrimaryTabs: MarsadTab[] = (
        ['dash', 'mine', 'reg', 'appr'] as MarsadTab[]
    ).filter((t) => allowedTabs.includes(t));

    return (
        <>
            <header className="marsad-no-print relative bg-[#0f3d4a] px-4 pt-3 pb-3 text-white sm:px-8 md:pb-0">
                <div className="mx-auto max-w-[1240px]">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                        {/* Mobile Menu Button + Brand Identity */}
                        <div className="flex items-center gap-2.5">
                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen(true)}
                                aria-label={
                                    isAr
                                        ? 'فتح القائمة'
                                        : 'Open navigation menu'
                                }
                                aria-expanded={mobileMenuOpen}
                                className="inline-flex size-11 items-center justify-center rounded-xl border border-white/25 bg-white/10 text-white transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2b93b] md:hidden"
                            >
                                <Menu className="size-5" aria-hidden="true" />
                            </button>

                            <svg
                                width="36"
                                height="36"
                                viewBox="0 0 40 40"
                                aria-hidden="true"
                                className="shrink-0"
                            >
                                <circle
                                    cx="20"
                                    cy="20"
                                    r="18"
                                    fill="none"
                                    stroke="#5fb3c4"
                                    strokeWidth="2"
                                />
                                <circle
                                    cx="20"
                                    cy="20"
                                    r="11"
                                    fill="none"
                                    stroke="#5fb3c4"
                                    strokeWidth="2"
                                    opacity="0.6"
                                />
                                <path
                                    d="M20 20 L33 9"
                                    stroke="#ffffff"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                />
                                <circle
                                    cx="29"
                                    cy="25"
                                    r="3.5"
                                    fill="#e5484d"
                                />
                            </svg>
                            <div>
                                <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                                    {isAr ? 'مرصاد' : 'Marsad'}
                                </h1>
                                <p className="text-[11px] text-[#cfe3e8] sm:text-xs">
                                    {isAr
                                        ? 'إدارة المخاطر للمكاتب الهندسية'
                                        : 'Engineering Consultancy Risk Radar'}
                                </p>
                            </div>
                        </div>

                        {/* Organization, Sync, Active User & Controls */}
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                            <span className="hidden text-[#dbecef] lg:inline">
                                {isAr
                                    ? organization.name_ar
                                    : organization.name_en}
                                {specialtyLabel ? ` · ${specialtyLabel}` : ''}
                            </span>

                            <span className="hidden items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-[#d7f5e8] sm:inline-flex">
                                {isAr ? 'متصل ✓' : 'Connected ✓'}
                            </span>

                            <div className="hidden items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-1 sm:flex">
                                <span className="text-xs sm:text-sm">
                                    <strong className="font-semibold text-white">
                                        {isAr
                                            ? activeUser.name_ar
                                            : activeUser.name}
                                    </strong>
                                    <span className="hidden text-[#cfe3e8] md:inline">
                                        {' '}
                                        ·{' '}
                                        {isAr
                                            ? activeUser.role_ar
                                            : activeUser.role_en}
                                        {activeUser.department_name_ar
                                            ? ` · ${isAr ? activeUser.department_name_ar : activeUser.department_name_en}`
                                            : ''}
                                    </span>
                                </span>
                            </div>

                            {/* Employee Account */}
                            <div className="relative">
                                <button
                                    ref={accountButtonRef}
                                    type="button"
                                    onClick={toggleAccount}
                                    aria-label={
                                        isAr
                                            ? 'حساب الموظف'
                                            : 'Employee account'
                                    }
                                    aria-expanded={accountOpen}
                                    aria-haspopup="dialog"
                                    className="hidden min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/25 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2b93b] sm:inline-flex sm:px-3"
                                >
                                    <UserCircle
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    <span className="hidden sm:inline">
                                        {isAr ? 'حسابي' : 'Account'}
                                    </span>
                                </button>

                                {accountOpen && (
                                    <div
                                        ref={accountPanelRef}
                                        role="dialog"
                                        aria-label={
                                            isAr
                                                ? 'حساب الموظف'
                                                : 'Employee account'
                                        }
                                        className="marsad-card fixed inset-x-3 top-14 z-[60] max-h-[calc(100svh-4rem)] overflow-y-auto rounded-2xl p-4 text-[var(--marsad-ink)] shadow-xl sm:absolute sm:inset-x-auto sm:end-0 sm:top-12 sm:w-[min(22rem,calc(100vw-1.5rem))]"
                                    >
                                        <div className="flex items-start justify-between gap-3 border-b border-[var(--marsad-line)] pb-3">
                                            <div className="min-w-0">
                                                <p className="truncate text-base font-bold">
                                                    {isAr
                                                        ? activeUser.name_ar
                                                        : activeUser.name}
                                                </p>
                                                <p className="mt-0.5 text-xs text-[var(--marsad-mute)]">
                                                    {isAr
                                                        ? activeUser.role_ar
                                                        : activeUser.role_en}
                                                </p>
                                            </div>
                                            <UserCircle
                                                className="size-6 shrink-0 text-[var(--marsad-brand)]"
                                                aria-hidden="true"
                                            />
                                        </div>

                                        <dl className="space-y-2 py-3 text-sm">
                                            <div className="flex items-start justify-between gap-3">
                                                <dt className="text-[var(--marsad-mute)]">
                                                    {isAr
                                                        ? 'القسم'
                                                        : 'Department'}
                                                </dt>
                                                <dd className="max-w-[65%] text-end font-medium">
                                                    {activeUser.department_name_ar
                                                        ? isAr
                                                            ? activeUser.department_name_ar
                                                            : activeUser.department_name_en
                                                        : isAr
                                                          ? 'غير محدد'
                                                          : 'Not specified'}
                                                </dd>
                                            </div>
                                            <div className="flex items-start justify-between gap-3">
                                                <dt className="text-[var(--marsad-mute)]">
                                                    {isAr
                                                        ? 'المنظمة'
                                                        : 'Organization'}
                                                </dt>
                                                <dd className="max-w-[65%] text-end font-medium">
                                                    {isAr
                                                        ? organization.name_ar
                                                        : organization.name_en}
                                                </dd>
                                            </div>
                                            <div className="flex items-center justify-between gap-3">
                                                <dt className="text-[var(--marsad-mute)]">
                                                    {isAr
                                                        ? 'رمز الموظف'
                                                        : 'Employee code'}
                                                </dt>
                                                <dd
                                                    dir="ltr"
                                                    className="flex items-center gap-1.5 font-mono text-sm font-semibold [unicode-bidi:isolate]"
                                                >
                                                    <span>
                                                        {employeeCodeVisible
                                                            ? (activeUser.employee_code ??
                                                              '—')
                                                            : '••••'}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setEmployeeCodeVisible(
                                                                (prev) => !prev,
                                                            )
                                                        }
                                                        aria-label={
                                                            employeeCodeVisible
                                                                ? isAr
                                                                    ? 'إخفاء رمز الموظف'
                                                                    : 'Hide employee code'
                                                                : isAr
                                                                  ? 'إظهار رمز الموظف'
                                                                  : 'Reveal employee code'
                                                        }
                                                        className="inline-flex size-11 items-center justify-center rounded-lg text-[var(--marsad-brand)] hover:bg-[var(--marsad-surface-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--marsad-brand)]"
                                                    >
                                                        {employeeCodeVisible ? (
                                                            <EyeOff
                                                                className="size-4"
                                                                aria-hidden="true"
                                                            />
                                                        ) : (
                                                            <Eye
                                                                className="size-4"
                                                                aria-hidden="true"
                                                            />
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={
                                                            handleCopyEmployeeCode
                                                        }
                                                        disabled={
                                                            !activeUser.employee_code
                                                        }
                                                        aria-label={
                                                            isAr
                                                                ? 'نسخ رمز الموظف'
                                                                : 'Copy employee code'
                                                        }
                                                        className="inline-flex size-11 items-center justify-center rounded-lg text-[var(--marsad-brand)] hover:bg-[var(--marsad-surface-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--marsad-brand)] disabled:cursor-not-allowed disabled:opacity-40"
                                                    >
                                                        <Copy
                                                            className="size-4"
                                                            aria-hidden="true"
                                                        />
                                                    </button>
                                                </dd>
                                            </div>
                                        </dl>

                                        <button
                                            type="button"
                                            onClick={handleLogout}
                                            disabled={logoutProcessing}
                                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#c82333]/35 px-3 py-2 text-sm font-semibold text-[#c82333] transition hover:bg-[#c82333]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c82333] disabled:cursor-wait disabled:opacity-60"
                                        >
                                            {logoutProcessing ? (
                                                <span
                                                    className="size-4 animate-pulse rounded-full border-2 border-[#c82333]/40 border-t-[#c82333]"
                                                    aria-hidden="true"
                                                />
                                            ) : (
                                                <LogOut
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                            )}
                                            {logoutProcessing
                                                ? isAr
                                                    ? 'جارٍ تسجيل الخروج…'
                                                    : 'Signing out…'
                                                : isAr
                                                  ? 'تسجيل الخروج'
                                                  : 'Log out'}
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Notifications Bell */}
                            <div className="relative">
                                <button
                                    ref={alertButtonRef}
                                    type="button"
                                    onClick={toggleAlerts}
                                    aria-label={
                                        isAr ? 'التنبيهات' : 'Notifications'
                                    }
                                    aria-expanded={bellOpen}
                                    className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#5fb3c4] px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2b93b] sm:px-3"
                                >
                                    <Bell
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    <span className="hidden sm:inline">
                                        {isAr ? 'التنبيهات' : 'Alerts'}
                                    </span>
                                    {unreadCount > 0 && (
                                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#c82333] px-1 text-[11px] font-bold text-white">
                                            {unreadCount}
                                        </span>
                                    )}
                                </button>

                                {bellOpen && (
                                    <div
                                        ref={alertPanelRef}
                                        role="dialog"
                                        aria-labelledby="marsad-alerts-title"
                                        aria-label={
                                            isAr ? 'التنبيهات' : 'Notifications'
                                        }
                                        className="marsad-card fixed inset-x-0 top-12 z-[60] max-h-[calc(100svh-3rem)] overflow-y-auto rounded-none p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-[var(--marsad-ink)] shadow-xl sm:absolute sm:inset-x-auto sm:end-0 sm:top-12 sm:z-40 sm:max-h-[70vh] sm:w-[min(400px,90vw)] sm:rounded-2xl"
                                    >
                                        <div className="mb-3 flex items-center justify-between border-b border-[var(--marsad-line)] pb-2">
                                            <h3
                                                id="marsad-alerts-title"
                                                className="text-sm font-bold sm:text-base"
                                            >
                                                {isAr
                                                    ? 'التنبيهات والامتثال'
                                                    : 'Alerts & Compliance'}
                                            </h3>
                                            <div className="flex shrink-0 items-center gap-1.5">
                                                {unreadCount > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={
                                                            handleMarkAllRead
                                                        }
                                                        className="min-h-11 rounded-lg px-1.5 text-[11px] font-medium text-[var(--marsad-brand)] hover:bg-[var(--marsad-surface-tint)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--marsad-brand)] sm:text-xs"
                                                    >
                                                        {isAr
                                                            ? 'تحديد الكل كمقروء'
                                                            : 'Mark all read'}
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={closeAlerts}
                                                    aria-label={
                                                        isAr
                                                            ? 'إغلاق التنبيهات'
                                                            : 'Close alerts'
                                                    }
                                                    className="inline-flex size-11 items-center justify-center rounded-lg text-[var(--marsad-mute)] hover:bg-[var(--marsad-surface-tint)] hover:text-[var(--marsad-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--marsad-brand)]"
                                                >
                                                    <X
                                                        className="size-4"
                                                        aria-hidden="true"
                                                    />
                                                </button>
                                            </div>
                                        </div>

                                        {notifications.length === 0 ? (
                                            <p className="py-4 text-center text-sm text-[var(--marsad-mute)]">
                                                {isAr
                                                    ? 'لا توجد تنبيهات حاليًا'
                                                    : 'No notifications yet'}
                                            </p>
                                        ) : (
                                            <ul className="divide-y divide-[var(--marsad-line)]">
                                                {notifications.map((item) => (
                                                    <li key={item.id}>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleNotificationClick(
                                                                    item,
                                                                )
                                                            }
                                                            className="w-full py-2.5 text-start transition hover:opacity-80"
                                                        >
                                                            <p
                                                                className={`text-sm ${item.is_read ? 'text-[var(--marsad-mute)]' : 'font-semibold text-[var(--marsad-ink)]'}`}
                                                            >
                                                                {isAr
                                                                    ? item.message_ar
                                                                    : item.message_en}
                                                            </p>
                                                            {!item.is_read && (
                                                                <span className="mt-1 inline-block text-[11px] font-semibold text-[#c82333]">
                                                                    {isAr
                                                                        ? 'جديد'
                                                                        : 'Unread'}
                                                                </span>
                                                            )}
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Locale Toggle */}
                            <button
                                type="button"
                                onClick={handleLocaleToggle}
                                aria-label={
                                    isAr
                                        ? 'Switch to English'
                                        : 'التبديل للعربية'
                                }
                                className="hidden min-h-[44px] items-center gap-1 rounded-xl border border-white/25 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2b93b] md:inline-flex"
                            >
                                <Globe
                                    className="size-3.5"
                                    aria-hidden="true"
                                />
                                <span>{isAr ? 'EN' : 'عربي'}</span>
                            </button>

                            {/* Theme Toggle */}
                            <button
                                type="button"
                                onClick={handleThemeToggle}
                                aria-label={
                                    isAr ? 'تبديل المظهر' : 'Toggle appearance'
                                }
                                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/25 p-1.5 text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2b93b]"
                            >
                                {resolvedAppearance === 'dark' ? (
                                    <Sun
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Moon
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Desktop Horizontal Tab Bar */}
                    <nav
                        aria-label={isAr ? 'وحدات النظام' : 'Platform modules'}
                        className="mt-4 hidden grid-cols-4 gap-1 md:grid lg:grid-cols-6 2xl:grid-cols-12"
                    >
                        {allowedTabs.map((tab) => {
                            const Icon = TAB_ICONS[tab];
                            const isActive = activeTab === tab;
                            const badgeCount =
                                tab === 'appr'
                                    ? pendingApprovalsCount
                                    : tab === 'close'
                                      ? overdueRisksCount
                                      : 0;

                            return (
                                <button
                                    key={tab}
                                    type="button"
                                    onClick={() => onSelectTab(tab)}
                                    aria-current={isActive ? 'page' : undefined}
                                    className={`inline-flex min-h-[48px] min-w-0 items-center justify-center gap-2 rounded-t-[10px] px-2 py-2.5 text-center text-sm leading-tight font-medium transition focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#e2b93b] ${
                                        isActive
                                            ? 'bg-[var(--marsad-bg)] font-semibold text-[var(--marsad-ink)]'
                                            : 'text-[#cfe3e8] hover:bg-white/10 hover:text-white'
                                    }`}
                                >
                                    {Icon && (
                                        <Icon
                                            className="size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                    )}
                                    <span>{tabLabel(tab, locale)}</span>
                                    {badgeCount > 0 && (
                                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#c82333] px-1.5 text-[11px] font-bold text-white">
                                            {badgeCount}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </nav>
                </div>
            </header>

            {/* Mobile Floating Bottom Tab Bar (Apple HIG Tab Bars + Liquid Glass layer) */}
            <nav
                aria-label={isAr ? 'التنقل السريع' : 'Quick navigation'}
                className="marsad-no-print fixed inset-x-0 bottom-0 z-30 border-t border-[var(--marsad-line)] bg-[var(--marsad-card)]/90 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
            >
                <div className="mx-auto flex max-w-md items-center justify-around gap-1">
                    {mobilePrimaryTabs.map((tab) => {
                        const Icon = TAB_ICONS[tab];
                        const isActive = activeTab === tab;
                        const badgeCount =
                            tab === 'appr' ? pendingApprovalsCount : 0;

                        return (
                            <button
                                key={`mob-${tab}`}
                                type="button"
                                onClick={() => handleMobileTabSelect(tab)}
                                aria-current={isActive ? 'page' : undefined}
                                className={`relative flex min-h-[46px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 py-1 text-[11px] font-medium transition ${
                                    isActive
                                        ? 'bg-[var(--marsad-surface-tint)] font-bold text-[var(--marsad-brand)]'
                                        : 'text-[var(--marsad-mute)]'
                                }`}
                            >
                                {Icon && (
                                    <Icon
                                        className="size-4.5"
                                        aria-hidden="true"
                                    />
                                )}
                                <span className="max-w-full truncate">
                                    {tabLabel(tab, locale)}
                                </span>
                                {badgeCount > 0 && (
                                    <span className="absolute end-2 top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#c82333] px-1 text-[10px] font-bold text-white">
                                        {badgeCount}
                                    </span>
                                )}
                            </button>
                        );
                    })}

                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen(true)}
                        aria-label={isAr ? 'كل الأقسام' : 'All Modules'}
                        className="flex min-h-[46px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 py-1 text-[11px] font-medium text-[var(--marsad-mute)] transition hover:bg-[var(--marsad-surface-tint)]"
                    >
                        <Menu className="size-4.5" aria-hidden="true" />
                        <span>{isAr ? 'القائمة' : 'Menu'}</span>
                    </button>
                </div>
            </nav>

            {/* Mobile Full Navigation Drawer / Sheet */}
            {mobileMenuOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={isAr ? 'قائمة التنقل' : 'Navigation menu'}
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setMobileMenuOpen(false);
                        }
                    }}
                    className="marsad-no-print fixed inset-0 z-50 flex items-end bg-black/55 backdrop-blur-[2px] md:hidden"
                >
                    <div className="marsad-card max-h-[85vh] w-full overflow-y-auto rounded-t-2xl rounded-b-none p-5 shadow-2xl">
                        <div
                            aria-hidden="true"
                            className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--marsad-line)]"
                        />

                        <div className="mb-4 flex items-center justify-between border-b border-[var(--marsad-line)] pb-3">
                            <div>
                                <h2 className="text-base font-bold">
                                    {isAr
                                        ? organization.name_ar
                                        : organization.name_en}
                                </h2>
                                <p className="text-xs text-[var(--marsad-mute)]">
                                    {isAr
                                        ? `${activeUser.name_ar} · ${activeUser.role_ar}`
                                        : `${activeUser.name} · ${activeUser.role_en}`}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen(false)}
                                aria-label={
                                    isAr ? 'إغلاق القائمة' : 'Close menu'
                                }
                                className="inline-flex size-11 items-center justify-center rounded-xl hover:bg-[var(--marsad-surface-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--marsad-brand)]"
                            >
                                <X className="size-5" aria-hidden="true" />
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                setMobileMenuOpen(false);
                                setBellOpen(false);
                                setAccountOpen(true);
                            }}
                            className="mb-2 flex min-h-12 w-full items-center justify-between rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3.5 py-3 text-start text-sm font-semibold text-[var(--marsad-ink)] transition hover:bg-[var(--marsad-surface-tint)]"
                        >
                            <span className="flex items-center gap-2.5">
                                <UserCircle
                                    className="size-5 text-[var(--marsad-brand)]"
                                    aria-hidden="true"
                                />
                                {isAr ? 'الحساب' : 'Account'}
                            </span>
                            <span className="text-xs text-[var(--marsad-mute)]">
                                {isAr ? 'عرض التفاصيل والخروج' : 'Details and sign out'}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={handleLocaleToggle}
                            aria-label={
                                isAr
                                    ? 'التبديل إلى الإنجليزية'
                                    : 'Switch to Arabic'
                            }
                            className="mb-3 inline-flex min-h-11 w-full items-center justify-between rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3.5 py-2.5 text-sm font-semibold text-[var(--marsad-ink)] transition hover:bg-[var(--marsad-surface-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--marsad-brand)]"
                        >
                            <span className="flex items-center gap-2.5">
                                <Globe
                                    className="size-4 text-[var(--marsad-brand)]"
                                    aria-hidden="true"
                                />
                                {isAr ? 'اللغة' : 'Language'}
                            </span>
                            <span dir="ltr" className="text-xs text-[var(--marsad-mute)]">
                                {isAr ? 'English' : 'العربية'}
                            </span>
                        </button>

                        <div className="grid grid-cols-2 gap-2">
                            {allowedTabs.map((tab) => {
                                const Icon = TAB_ICONS[tab];
                                const isActive = activeTab === tab;
                                const badgeCount =
                                    tab === 'appr'
                                        ? pendingApprovalsCount
                                        : tab === 'close'
                                          ? overdueRisksCount
                                          : 0;

                                return (
                                    <button
                                        key={`drawer-${tab}`}
                                        type="button"
                                        onClick={() =>
                                            handleMobileTabSelect(tab)
                                        }
                                        aria-current={
                                            isActive ? 'page' : undefined
                                        }
                                        className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-start text-sm font-medium transition ${
                                            isActive
                                                ? 'border-[var(--marsad-brand)] bg-[var(--marsad-surface-tint)] font-bold text-[var(--marsad-brand)]'
                                                : 'border-[var(--marsad-line)] bg-[var(--marsad-card)] text-[var(--marsad-ink)]'
                                        }`}
                                    >
                                        <span className="flex items-center gap-2 truncate">
                                            {Icon && (
                                                <Icon
                                                    className="size-4 shrink-0"
                                                    aria-hidden="true"
                                                />
                                            )}
                                            <span className="truncate">
                                                {tabLabel(tab, locale)}
                                            </span>
                                        </span>
                                        {badgeCount > 0 && (
                                            <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#c82333] px-1 text-[11px] font-bold text-white">
                                                {badgeCount}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
