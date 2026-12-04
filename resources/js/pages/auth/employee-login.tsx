import { Form, Head } from '@inertiajs/react';
import { ArrowRight, CircleGauge, LoaderCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InputError from '@/components/input-error';
import { store as employeeLogin } from '@/routes/employee-login';

export default function EmployeeLogin({
    locale = 'ar',
    csrfToken = '',
}: {
    locale?: string;
    csrfToken?: string;
}) {
    const isAr = locale !== 'en';
    const effectiveCsrfToken =
        csrfToken ||
        (typeof document !== 'undefined'
            ? document
                  .querySelector('meta[name="csrf-token"]')
                  ?.getAttribute('content') || ''
            : '');
    return (
        <div
            dir={isAr ? 'rtl' : 'ltr'}
            className="min-h-screen bg-[#0b1418] text-[#f4f7f8]"
        >
            <Head
                title={
                    isAr
                        ? 'تسجيل الدخول برمز الموظف'
                        : 'Login with employee code'
                }
            />
            <header className="flex items-center justify-between bg-[#0f4652] px-6 py-5 sm:px-16">
                <span className="text-sm text-[#d8edf0]">
                    {isAr ? 'متصل ✓' : 'Online ✓'}
                </span>
                <div className="text-end">
                    <p className="text-2xl font-black tracking-tight">Marsad</p>
                    <p className="text-xs text-[#c9e4e8]">
                        {isAr
                            ? 'إدارة المخاطر للمكاتب الهندسية'
                            : 'Risk management for engineering offices'}
                    </p>
                </div>
            </header>
            <main className="mx-auto flex min-h-[calc(100vh-88px)] max-w-xl items-center justify-center px-5 py-12">
                <section className="w-full rounded-2xl border border-[#29414a] bg-[#142229] p-6 shadow-2xl sm:p-8">
                    <CircleGauge
                        className="mb-5 size-10 text-[#69c6d5]"
                        aria-hidden="true"
                    />
                    <h1 className="text-3xl font-bold">
                        {isAr
                            ? 'الدخول برمز الموظف'
                            : 'Login with employee code'}
                    </h1>
                    <p className="mt-3 text-sm leading-6 text-[#b8cdd1]">
                        {isAr
                            ? 'اكتب الرمز الممنوح لك ليظهر اسمك في التقارير وكل إجراء تنفذه.'
                            : 'Enter your code. Your name will appear on reports and actions you take.'}
                    </p>
                    <Form
                        action={employeeLogin.url()}
                        method="post"
                        transform={(data) => ({
                            ...data,
                            _token:
                                effectiveCsrfToken ||
                                document
                                    .querySelector('meta[name="csrf-token"]')
                                    ?.getAttribute('content') ||
                                '',
                        })}
                        className="mt-8 space-y-4"
                    >
                        {({ processing, errors }) => (
                            <>
                                <input
                                    type="hidden"
                                    name="_token"
                                    defaultValue={effectiveCsrfToken}
                                />
                                <Label htmlFor="employee_code">
                                    {isAr ? 'رمز الموظف' : 'Employee code'}
                                </Label>
                                <Input
                                    id="employee_code"
                                    name="employee_code"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    autoComplete="username"
                                    autoFocus
                                    required
                                    maxLength={20}
                                    placeholder={
                                        isAr ? 'مثال: 1234' : 'Example: 1234'
                                    }
                                    className="min-h-14 border-[#6fcbd9] bg-[#0d181d] text-center text-xl tracking-[0.35em] text-white placeholder:text-[#70848a] focus-visible:ring-[#e5b931]"
                                />
                                <InputError message={errors.employee_code} />
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#69c6d5] px-5 py-3 font-semibold text-[#092027] transition hover:bg-[#82d6e2] focus-visible:ring-2 focus-visible:ring-[#e5b931] focus-visible:outline-none disabled:opacity-60"
                                >
                                    {processing ? (
                                        <LoaderCircle
                                            className="size-4 animate-spin"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <ArrowRight
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    )}
                                    {isAr ? 'دخول' : 'Enter'}
                                </button>
                            </>
                        )}
                    </Form>
                    <div className="mt-8 rounded-xl border border-[#29414a] bg-[#102027] p-4 text-start text-xs leading-6 text-[#a9c0c5]">
                        <p className="font-semibold text-[#d8edf0]">
                            {isAr
                                ? 'من يمنحني رمز الموظف؟'
                                : 'Who gives me my employee code?'}
                        </p>
                        <p className="mt-1">
                            {isAr
                                ? 'ينشئ مسؤول النظام أو المدير العام حسابك من إدارة الفريق، ثم يرسل لك رمزك بشكل خاص. لا تشارك الرمز مع أي شخص آخر.'
                                : 'The system administrator or General Manager creates your account in Team Management and sends your code privately. Do not share it with anyone else.'}
                        </p>
                    </div>
                </section>
            </main>
        </div>
    );
}
