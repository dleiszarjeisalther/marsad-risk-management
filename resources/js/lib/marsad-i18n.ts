import type {
    MarsadLocale,
    MarsadTab,
    SeverityLevelCode,
    UserItem,
} from '@/types/marsad';

export const SPECIALTY_OPTIONS = [
    {
        key: 'common',
        ar: 'مخاطر عامة للمكتب',
        descAr: 'تنطبق على كل المكاتب الهندسية',
        en: 'Core Firm Risks',
        descEn: 'Applies to all engineering offices',
    },
    {
        key: 'arch',
        ar: 'تصميم معماري',
        descAr: 'مخططات وتعديلات واعتمادات',
        en: 'Architectural Design',
        descEn: 'Drawings, revisions & SBC',
    },
    {
        key: 'str',
        ar: 'تصميم إنشائي',
        descAr: 'حسابات وتربة وتنسيق',
        en: 'Structural Design',
        descEn: 'Calculations, soil & BIM',
    },
    {
        key: 'mep',
        ar: 'كهرباء وميكانيكا (MEP)',
        descAr: 'أنظمة ودفاع مدني وطاقة',
        en: 'MEP Engineering',
        descEn: 'Systems, Civil Defense & energy',
    },
    {
        key: 'sup',
        ar: 'إشراف على التنفيذ',
        descAr: 'مواقع ومقاولين ومسؤولية',
        en: 'Site Supervision',
        descEn: 'Sites, contractors & liability',
    },
    {
        key: 'lic',
        ar: 'تراخيص وخدمات بلدي',
        descAr: 'رخص بناء ومنصات حكومية',
        en: 'Baladi Licensing',
        descEn: 'Building permits & portals',
    },
    {
        key: 'pm',
        ar: 'إدارة مشاريع واستشارات',
        descAr: 'عقود وميزانيات ونزاعات',
        en: 'Project Management',
        descEn: 'Contracts, budgets & claims',
    },
] as const;

export function getSeverityStyle(score: number): {
    level: SeverityLevelCode;
    bg: string;
    text: string;
    labelAr: string;
    labelEn: string;
} {
    if (score >= 20) {
        return {
            level: 'CRITICAL',
            bg: '#c82333',
            text: '#ffffff',
            labelAr: 'حرج',
            labelEn: 'Critical',
        };
    }

    if (score >= 10) {
        return {
            level: 'HIGH',
            bg: '#c2410c',
            text: '#ffffff',
            labelAr: 'مرتفع',
            labelEn: 'High',
        };
    }

    if (score >= 6) {
        return {
            level: 'AVERAGE',
            bg: '#e2b93b',
            text: '#14232a',
            labelAr: 'متوسط',
            labelEn: 'Average',
        };
    }

    return {
        level: 'LOW',
        bg: '#1e7e52',
        text: '#ffffff',
        labelAr: 'منخفض',
        labelEn: 'Low',
    };
}

export function getAllowedTabs(user: UserItem): MarsadTab[] {
    if (user.role === 'SUPER_ADMIN' || user.role === 'GM') {
        return [
            'dash',
            'mine',
            'team',
            'ai',
            'reg',
            'close',
            'appr',
            'data',
            'prio',
            'rep',
            'audit',
            'setup',
        ];
    }

    if (user.role === 'DEPT_MANAGER') {
        return [
            'dash',
            'mine',
            'team',
            'ai',
            'reg',
            'close',
            'appr',
            'prio',
            'rep',
        ];
    }

    if (user.role === 'AUDITOR') {
        return ['audit', 'dash', 'reg', 'close', 'appr', 'team', 'rep'];
    }

    return user.can_add_risk
        ? ['dash', 'mine', 'reg', 'close', 'ai']
        : ['dash', 'mine', 'reg', 'close'];
}

export function tabLabel(tab: MarsadTab, locale: MarsadLocale): string {
    const labels: Record<MarsadTab, { ar: string; en: string }> = {
        dash: { ar: 'لوحة المخاطر', en: 'Risk Panel' },
        mine: { ar: 'مهامي', en: 'My Tasks' },
        team: { ar: 'الفريق', en: 'Team' },
        ai: { ar: 'حلّل خطر', en: 'Analyze Risk' },
        reg: { ar: 'سجل المخاطر', en: 'Risk Record' },
        close: { ar: 'متابعة الإقفال', en: 'Closure Monitoring' },
        appr: { ar: 'الموافقات', en: 'Approvals' },
        data: { ar: 'رفع البيانات', en: 'Upload Data' },
        prio: { ar: 'الأولويات', en: 'Priorities' },
        rep: { ar: 'تقرير الإدارة', en: 'Management Report' },
        audit: { ar: 'المراجعة الداخلية', en: 'Internal Audit' },
        setup: { ar: 'إعداد جديد', en: 'New Setup' },
    };

    return labels[tab][locale];
}

export function isExecutive(user: UserItem): boolean {
    return user.role === 'SUPER_ADMIN' || user.role === 'GM';
}

export function isLead(user: UserItem): boolean {
    return isExecutive(user) || user.role === 'DEPT_MANAGER';
}

export function formatNumber(n: number): string {
    return Math.round(n).toLocaleString('en-US');
}
