import { router, usePage } from '@inertiajs/react';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import { useState } from 'react';
import {
    downloadTemplate,
    importMethod,
    setup,
} from '@/actions/App/Http/Controllers/Marsad/WorkspaceSetupController';
import { SPECIALTY_OPTIONS } from '@/lib/marsad-i18n';
import type { MarsadLocale, OrganizationData } from '@/types/marsad';

interface DataUploadTabProps {
    locale: MarsadLocale;
    onNotify: (msg: string) => void;
}

export function DataUploadTab({ locale, onNotify }: DataUploadTabProps) {
    const isAr = locale !== 'en';
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [commitmentFile, setCommitmentFile] = useState<File | null>(null);
    const [commitmentUploading, setCommitmentUploading] = useState(false);
    const { errors } = usePage<{ errors: Record<string, string | string[]> }>()
        .props;

    const importErrors = errors.import_errors
        ? Array.isArray(errors.import_errors)
            ? errors.import_errors
            : [errors.import_errors]
        : errors.file
          ? [String(errors.file)]
          : [];
    const commitmentErrors = errors.commitment_import_errors
        ? Array.isArray(errors.commitment_import_errors)
            ? errors.commitment_import_errors
            : [errors.commitment_import_errors]
        : [];

    const handleUpload = (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) {
            return;
        }
        setUploading(true);
        router.post(
            importMethod.url(),
            { file },
            {
                forceFormData: true,
                preserveScroll: true,
                onFinish: () => setUploading(false),
                onSuccess: () => {
                    setFile(null);
                    onNotify(
                        isAr
                            ? 'تم التحقق واستيراد المخاطر بنجاح'
                            : 'Spreadsheet validated and imported atomically',
                    );
                },
            },
        );
    };

    const handleCommitmentUpload = (e: React.FormEvent) => {
        e.preventDefault();
        if (!commitmentFile) return;
        setCommitmentUploading(true);
        router.post('/marsad/imports/commitments', { file: commitmentFile }, {
            forceFormData: true, preserveScroll: true,
            onFinish: () => setCommitmentUploading(false),
            onSuccess: () => { setCommitmentFile(null); onNotify(isAr ? 'تم استيراد الصرف والالتزامات' : 'Commitments imported successfully'); },
        });
    };

    const templates = [
        {
            key: 'register',
            ar: 'قالب سجل المخاطر الكامل',
            en: 'Risk Register Template (CSV)',
        },
        { key: 'fee', ar: 'قالب دفعات الأتعاب', en: 'Fee Payments Template' },
        { key: 'pay', ar: 'قالب الصرف والالتزامات (CSV)', en: 'Disbursements & Commitments (CSV)' },
        {
            key: 'dlv',
            ar: 'قالب تسليمات المشاريع',
            en: 'Project Deliverables Template',
        },
        {
            key: 'iq',
            ar: 'قالب العضويات والإقامات',
            en: 'Memberships & Iqama Template',
        },
    ];

    return (
        <div className="marsad-card space-y-5 p-4 sm:p-6">
            <div>
                <h2 className="text-xl font-bold">
                    {isAr
                        ? 'رفع البيانات واستيراد السجل'
                        : 'Bulk Data Upload & Validation'}
                </h2>
                <p className="mt-1 text-sm text-[var(--marsad-mute)]">
                    {isAr
                        ? 'ارفع ملف CSV أو XLSX؛ يتم التحقق من صحة قيم الاحتمال والأثر (1–5) وأكواد الأقسام قبل الحفظ في قاعدة البيانات.'
                        : 'Upload .csv or .xlsx files. Rows are validated for 1–5 scoring bounds and department codes inside an atomic transaction.'}
                </p>
            </div>

            <div className="rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-surface-tint)] p-4">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-bold">
                    <FileSpreadsheet className="size-4" aria-hidden="true" />
                    <span>{isAr ? 'القوالب الجاهزة' : 'CSV Templates'}</span>
                </h3>
                <div className="flex flex-wrap gap-2">
                    {templates.map((tpl) => (
                        <a
                            key={tpl.key}
                            href={downloadTemplate.url(tpl.key)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--marsad-brand)] bg-[var(--marsad-card)] px-3 py-1.5 text-xs font-medium text-[var(--marsad-brand)] transition hover:opacity-85"
                        >
                            <Download className="size-3.5" aria-hidden="true" />
                            <span>{isAr ? tpl.ar : tpl.en}</span>
                        </a>
                    ))}
                    <a href="/marsad/templates/commitments" className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--marsad-brand)] bg-[var(--marsad-card)] px-3 py-1.5 text-xs font-medium text-[var(--marsad-brand)]">
                        <Download className="size-3.5" aria-hidden="true" />
                        <span>{isAr ? 'قالب الصرف والالتزامات (XLSX)' : 'Disbursements & Commitments (XLSX)'}</span>
                    </a>
                </div>
            </div>

            <div className="rounded-xl border border-[var(--marsad-line)] p-4">
                <h3 className="text-sm font-bold">{isAr ? 'الصرف والالتزامات' : 'Disbursements & Commitments'}</h3>
                <p className="mt-1 text-xs text-[var(--marsad-mute)]">{isAr ? 'استخدم ورقة البيانات ذات الأعمدة الخمسة. البنود المدفوعة لا تدخل في التنبيهات.' : 'Upload the five-column workbook. Paid items are excluded from alerts.'}</p>
                <form onSubmit={handleCommitmentUpload} className="mt-3 flex flex-wrap items-center gap-3">
                    <input type="file" accept=".xlsx" onChange={(e) => setCommitmentFile(e.target.files?.[0] ?? null)} className="min-h-[44px] max-w-sm rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-card)] p-2 text-sm" />
                    <button type="submit" disabled={!commitmentFile || commitmentUploading} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--marsad-brand)] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 dark:text-[#0d1417]">
                        <Upload className="size-4" aria-hidden="true" />{commitmentUploading ? (isAr ? 'جاري الاستيراد…' : 'Importing…') : (isAr ? 'استورد الالتزامات' : 'Import commitments')}
                    </button>
                </form>
                {commitmentErrors.length > 0 && <ul role="alert" className="mt-3 list-inside list-disc text-xs text-[#c82333]">{commitmentErrors.map((err, i) => <li key={i}>{err}</li>)}</ul>}
            </div>

            <form
                onSubmit={handleUpload}
                className="flex flex-wrap items-center gap-3"
            >
                <input
                    type="file"
                    accept=".csv,.xlsx,.txt"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    className="min-h-[44px] max-w-sm rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-card)] p-2 text-sm"
                />
                <button
                    type="submit"
                    disabled={!file || uploading}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--marsad-brand)] px-5 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50 dark:text-[#0d1417]"
                >
                    <Upload className="size-4" aria-hidden="true" />
                    <span>
                        {uploading
                            ? isAr
                                ? 'جاري التحقق والاستيراد…'
                                : 'Validating…'
                            : isAr
                              ? 'تحقق واستورد السجل'
                              : 'Validate & Import'}
                    </span>
                </button>
            </form>

            {importErrors.length > 0 && (
                <div
                    role="alert"
                    className="rounded-xl border-s-4 border-[#c82333] bg-[#fff1f1] p-4 text-sm text-[#14232a] dark:bg-[#2a1719] dark:text-[#fbe4e6]"
                >
                    <h4 className="font-bold">
                        {isAr
                            ? 'تم إيقاف الاستيراد بسبب أخطاء في الصفوف التالية:'
                            : 'Import halted due to row validation errors:'}
                    </h4>
                    <ul className="mt-2 list-inside list-disc space-y-1 text-xs">
                        {importErrors.map((err, idx) => (
                            <li key={idx}>{err}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

interface WorkspaceSetupTabProps {
    locale: MarsadLocale;
    organization: OrganizationData;
    onComplete: () => void;
    onNotify: (msg: string) => void;
}

export function WorkspaceSetupTab({
    locale,
    organization: _organization,
    onComplete,
    onNotify,
}: WorkspaceSetupTabProps) {
    const isAr = locale !== 'en';
    const [nameAr, setNameAr] = useState('');
    const [selectedTags, setSelectedTags] = useState<string[]>(['common']);
    const [saving, setSaving] = useState(false);
    const { errors } = usePage<{ errors: Record<string, string> }>().props;

    const toggleTag = (key: string) => {
        if (key === 'common') {
            return;
        }
        setSelectedTags((prev) =>
            prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
        );
    };

    const handleSetup = (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        router.post(
            setup.url(),
            {
                name_ar: nameAr.trim(),
                name_en: nameAr.trim(),
                specialty_tags: selectedTags,
            },
            {
                onFinish: () => setSaving(false),
                onSuccess: () => {
                    onNotify(
                        isAr
                            ? 'تم إنشاء مساحة العمل وسجل المخاطر بنجاح'
                            : 'Workspace initialized successfully',
                    );
                    onComplete();
                },
            },
        );
    };

    return (
        <form
            onSubmit={handleSetup}
            className="marsad-card space-y-5 p-4 sm:p-6"
        >
            <div>
                <h2 className="text-[32px] font-bold">
                    {isAr
                        ? 'ابدأ بدقيقة وحدة'
                        : 'Get started in one minute'}
                </h2>
                <p className="mt-1 text-sm text-[var(--marsad-mute)]">
                    {isAr
                        ? 'اكتب اسم المكتب واختر الخدمات اللي تقدمها، والبرنامج يبني لك سجل المخاطر كامل مع التقييم وخطط المعالجة.'
                        : 'Enter your office name and choose the services you provide. Marsad builds your risk register with assessments and treatment plans.'}
                </p>
            </div>

            <div className="max-w-[460px]">
                <div>
                    <label
                        htmlFor="org-name-ar"
                        className="mb-1.5 block text-sm font-medium"
                    >
                        {isAr
                            ? 'اسم المكتب الهندسي'
                            : 'Engineering office name'}
                    </label>
                    <input
                        id="org-name-ar"
                        required
                        maxLength={255}
                        placeholder={isAr ? 'مثال: مكتب الإتقان للاستشارات الهندسية' : 'Example: Al Itqan Engineering Consultancy'}
                        value={nameAr}
                        onChange={(e) => setNameAr(e.target.value)}
                        className="min-h-[44px] w-full rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                    />
                </div>
            </div>

            <div>
                <p className="mb-2 text-sm font-medium">
                    {isAr
                        ? 'الخدمات اللي يقدمها المكتب (تقدر تختار أكثر من خدمة)'
                        : 'Services your office provides (you can select more than one)'}
                </p>
                <div className="flex flex-wrap gap-2.5">
                    {SPECIALTY_OPTIONS.map((opt) => {
                        const active = selectedTags.includes(opt.key);
                        return (
                            <button
                                key={opt.key}
                                type="button"
                                onClick={() => toggleTag(opt.key)}
                                aria-pressed={active}
                                className={`min-h-[74px] w-full rounded-xl border p-3.5 text-start transition sm:w-auto ${
                                    active
                                        ? 'border-[var(--marsad-brand)] bg-[var(--marsad-surface-tint)]'
                                        : 'border-[var(--marsad-line)] bg-[var(--marsad-card)]'
                                }`}
                            >
                                <div className="text-sm font-semibold">
                                    {isAr ? opt.ar : opt.en}
                                </div>
                                <div className="mt-0.5 text-xs text-[var(--marsad-mute)]">
                                    {isAr ? opt.descAr : opt.descEn}
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {Object.keys(errors).length > 0 && (
                <div role="alert" className="text-sm text-red-600 dark:text-red-400">
                    {Object.values(errors).map((error) => <p key={error}>{error}</p>)}
                </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
                <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[44px] rounded-xl bg-[var(--marsad-brand)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50 dark:text-[#0d1417]"
                >
                    {saving
                        ? isAr
                            ? 'جاري الإنشاء…'
                            : 'Initializing…'
                        : isAr
                          ? 'ابنِ سجل المخاطر'
                          : 'Build the risk register'}
                </button>

            </div>
        </form>
    );
}
