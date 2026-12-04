import { router, useHttp } from '@inertiajs/react';
import { useState } from 'react';
import {
    analyze,
    store,
} from '@/actions/App/Http/Controllers/Marsad/RiskController';
import { getSeverityStyle, isLead } from '@/lib/marsad-i18n';
import type {
    DepartmentItem,
    MarsadLocale,
    RiskAnalysisResult,
    UserItem,
} from '@/types/marsad';

interface RiskAnalyzerTabProps {
    locale: MarsadLocale;
    activeUser: UserItem;
    departments: DepartmentItem[];
    users: UserItem[];
    onAddedToRegister: () => void;
    onNotify: (msg: string) => void;
}

const SAMPLE_PROMPTS = [
    'العميل ما سدد دفعة الأتعاب الثانية من ثلاث شهور، ويطلب نسلمه المخططات التنفيذية',
    'المهندس الإنشائي الوحيد عندنا ناوي يستقيل وعندنا ٤ مشاريع',
    'بلدي رفضت الرخصة مرتين بسبب ملاحظات الدفاع المدني',
];

export function RiskAnalyzerTab({
    locale,
    activeUser,
    departments,
    users,
    onAddedToRegister,
    onNotify,
}: RiskAnalyzerTabProps) {
    const isAr = locale !== 'en';
    const [description, setDescription] = useState('');
    const [result, setResult] = useState<RiskAnalysisResult | null>(null);
    const [possibility, setPossibility] = useState(3);
    const [impact, setImpact] = useState(4);
    const [assigneeId, setAssigneeId] = useState<string>('');
    const [errorMsg, setErrorMsg] = useState('');

    const { post, processing, transform } = useHttp<
        { description: string },
        { analysis: RiskAnalysisResult }
    >({
        description: '',
    });

    const runAnalysis = (textToAnalyze: string) => {
        const trimmed = textToAnalyze.trim();
        if (trimmed.length < 6) {
            setErrorMsg(
                isAr
                    ? 'اكتب وصف الخطر بجملة واضحة (6 أحرف على الأقل).'
                    : 'Please describe the risk in at least 6 characters.',
            );
            return;
        }
        setErrorMsg('');

        transform(() => ({ description: trimmed }));
        void post(analyze.url(), {
            onSuccess: (response) => {
                setResult(response.analysis);
                setPossibility(response.analysis.possibility);
                setImpact(response.analysis.impact);
            },
            onError: () => {
                setErrorMsg(
                    isAr
                        ? 'تعذر تحليل الوصف حاليًا.'
                        : 'Unable to analyze risk description.',
                );
            },
        });
    };

    const handleAddToRegister = () => {
        if (!result) {
            return;
        }

        const matchedDept =
            departments.find((d) => d.code === result.dept_code) ??
            departments[0];

        if (!matchedDept) {
            return;
        }

        router.post(
            store.url(),
            {
                department_id: matchedDept.id,
                category: result.category,
                title_ar: result.title_ar,
                title_en: result.title_en,
                cause_ar: result.cause_ar,
                indicator_text: result.indicator_text,
                consequences_text: result.consequences.join('، '),
                possibility,
                impact,
                responsible_role_label: result.recommended_role,
                assignee_user_id: assigneeId ? Number(assigneeId) : null,
                treatment_plan: result.treatments.join('، '),
                source_type: 'ANALYZER',
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    onNotify(
                        isAr
                            ? 'تمت إضافة الخطر إلى سجل المخاطر'
                            : 'Risk added to Risk Register',
                    );
                    onAddedToRegister();
                },
            },
        );
    };

    const inherentScore = possibility * impact;
    const inherentSev = getSeverityStyle(inherentScore);
    const residualScore = result
        ? result.residual_possibility * result.residual_impact
        : 0;
    const residualSev = getSeverityStyle(residualScore);

    return (
        <div className="marsad-card p-4 sm:p-6">
            <h2 className="text-2xl font-bold">
                {isAr
                    ? 'اكتب الخطر بكلامك، والبرنامج يحلل الباقي'
                    : 'Analyze the Risk'}
            </h2>
            <p className="mt-1 text-sm text-[var(--marsad-mute)]">
                {isAr
                    ? 'صف الموقف كما تقوله لزميلك؛ يحدد المحلل الفئة، الأسباب، العواقب، التقييم الكامن والمتبقي، والضوابط الهندسية المقترحة.'
                    : 'Describe an operational or contractual scenario to assess Inherent vs. Residual risk and generate Saudi engineering controls.'}
            </p>

            <div className="mt-4">
                <label
                    htmlFor="analyzer-input"
                    className="mb-1.5 block text-sm font-medium"
                >
                    {isAr
                        ? 'ما هو الخطر أو التحدي؟'
                        : 'Describe the risk scenario'}
                </label>
                <textarea
                    id="analyzer-input"
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={
                        isAr
                            ? 'مثال: العميل ما سدد دفعة الأتعاب الثانية من ثلاث شهور، ويطلب نسلمه المخططات التنفيذية'
                            : 'Example: Client delayed milestone fee payment by 90 days while requesting final drawings...'
                    }
                    className="w-full rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-card)] p-3 text-sm"
                />
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
                {SAMPLE_PROMPTS.map((sample) => (
                    <button
                        key={sample}
                        type="button"
                        onClick={() => {
                            setDescription(sample);
                            runAnalysis(sample);
                        }}
                        className="min-h-[38px] rounded-full border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3.5 py-1.5 text-start text-xs transition hover:border-[var(--marsad-brand)]"
                    >
                        {sample}
                    </button>
                ))}
            </div>

            {errorMsg && (
                <p className="mt-3 text-sm font-medium text-[#c82333]">
                    {errorMsg}
                </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    disabled={processing}
                    onClick={() => runAnalysis(description)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--marsad-brand)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50 dark:text-[#0d1417]"
                >
                    <span>
                        {processing
                            ? isAr
                                ? 'جاري التحليل…'
                                : 'Analyzing…'
                            : isAr
                              ? 'حلّل الخطر'
                              : 'Analyze Risk'}
                    </span>
                </button>

                {result && (
                    <span className="text-xs text-[var(--marsad-mute)]">
                        {result.source}
                    </span>
                )}
            </div>

            {result && (
                <div className="mt-6 rounded-2xl border border-[var(--marsad-line)] bg-[var(--marsad-surface-alt)] p-4 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h3 className="text-lg font-bold">
                                {isAr ? result.title_ar : result.title_en}
                            </h3>
                            <p className="mt-1 text-xs text-[var(--marsad-mute)]">
                                {result.reason_ar}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <span
                                style={{
                                    backgroundColor: inherentSev.bg,
                                    color: inherentSev.text,
                                }}
                                className="rounded-full px-3 py-1 text-xs font-bold"
                            >
                                {isAr ? 'الخطر الكامن:' : 'Inherent:'}{' '}
                                {isAr
                                    ? inherentSev.labelAr
                                    : inherentSev.labelEn}{' '}
                                {inherentScore} / 25
                            </span>
                            <span
                                style={{
                                    backgroundColor: residualSev.bg,
                                    color: residualSev.text,
                                }}
                                className="rounded-full px-3 py-1 text-xs font-bold"
                            >
                                {isAr ? 'المتبقي بعد الضوابط:' : 'Residual:'}{' '}
                                {isAr
                                    ? residualSev.labelAr
                                    : residualSev.labelEn}{' '}
                                {residualScore} / 25
                            </span>
                        </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2 text-sm font-medium">
                            <span>{isAr ? 'الاحتمال' : 'Possibility'}</span>
                            <select
                                value={possibility}
                                onChange={(e) =>
                                    setPossibility(Number(e.target.value))
                                }
                                className="min-h-[38px] rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-2.5"
                            >
                                {[1, 2, 3, 4, 5].map((n) => (
                                    <option key={n} value={n}>
                                        {n}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="flex items-center gap-2 text-sm font-medium">
                            <span>{isAr ? 'الأثر' : 'Impact'}</span>
                            <select
                                value={impact}
                                onChange={(e) =>
                                    setImpact(Number(e.target.value))
                                }
                                className="min-h-[38px] rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-2.5"
                            >
                                {[1, 2, 3, 4, 5].map((n) => (
                                    <option key={n} value={n}>
                                        {n}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                        <div>
                            <h4 className="text-sm font-bold">
                                {isAr ? 'الأسباب الجذرية' : 'Root Cause'}
                            </h4>
                            <p className="mt-1 text-sm">{result.cause_ar}</p>

                            <h4 className="mt-4 text-sm font-bold">
                                {isAr
                                    ? 'سلسلة العواقب المترتبة'
                                    : 'Consequence Chain'}
                            </h4>
                            <ol className="mt-1 list-inside list-decimal space-y-1 text-sm">
                                {result.consequences.map((c, idx) => (
                                    <li key={idx}>{c}</li>
                                ))}
                            </ol>
                        </div>

                        <div>
                            <h4 className="text-sm font-bold">
                                {isAr
                                    ? 'الضوابط والحلول الهندسية المقترحة'
                                    : 'Recommended Controls'}
                            </h4>
                            <ul className="mt-1 list-inside list-disc space-y-1 text-sm">
                                {result.treatments.map((t, idx) => (
                                    <li key={idx}>{t}</li>
                                ))}
                            </ul>

                            <h4 className="mt-4 text-sm font-bold">
                                {isAr
                                    ? 'المسؤول ومؤشر القياس (KRI)'
                                    : 'Owner & KRI'}
                            </h4>
                            <p className="mt-1 text-sm">
                                {result.recommended_role} ·{' '}
                                {result.indicator_text}
                            </p>
                        </div>
                    </div>

                    <div className="mt-4 rounded-xl border-s-4 border-[var(--marsad-brand)] bg-[var(--marsad-surface-tint)] p-3 text-sm">
                        <strong>
                            {isAr
                                ? 'أول إجراء (7 أيام):'
                                : 'First 7-Day Action:'}
                        </strong>{' '}
                        {result.quick_action}
                    </div>

                    {isLead(activeUser) && (
                        <div className="mt-4 max-w-sm">
                            <label
                                htmlFor="analyzer-assignee"
                                className="mb-1 block text-xs font-medium"
                            >
                                {isAr
                                    ? 'إسناد إلى موظف (اختياري)'
                                    : 'Assign Owner (optional)'}
                            </label>
                            <select
                                id="analyzer-assignee"
                                value={assigneeId}
                                onChange={(e) => setAssigneeId(e.target.value)}
                                className="min-h-[40px] w-full rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-sm"
                            >
                                <option value="">
                                    {isAr ? 'بدون إسناد الآن' : 'Unassigned'}
                                </option>
                                {users
                                    .filter((u) => u.role !== 'AUDITOR')
                                    .map((u) => (
                                        <option key={u.id} value={u.id}>
                                            {isAr ? u.name_ar : u.name} (
                                            {isAr
                                                ? u.department_name_ar
                                                : u.department_name_en}
                                            )
                                        </option>
                                    ))}
                            </select>
                        </div>
                    )}

                    <div className="mt-5 flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={handleAddToRegister}
                            className="min-h-[44px] rounded-xl bg-[var(--marsad-brand)] px-5 py-2 text-sm font-semibold text-white transition hover:opacity-90 dark:text-[#0d1417]"
                        >
                            {isAr
                                ? 'أضفه لسجل المخاطر'
                                : 'Add to Risk Register'}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setDescription('');
                                setResult(null);
                            }}
                            className="min-h-[44px] rounded-xl border border-[var(--marsad-line)] px-4 py-2 text-sm font-medium"
                        >
                            {isAr ? 'تحليل خطر آخر' : 'Analyze Another'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
