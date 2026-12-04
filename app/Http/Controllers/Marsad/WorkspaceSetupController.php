<?php

namespace App\Http\Controllers\Marsad;

use App\Enums\RiskCategory;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Marsad\SetupWorkspaceRequest;
use App\Models\AuthorityMatrixRule;
use App\Models\Department;
use App\Models\Organization;
use App\Models\User;
use App\Services\BulkImportService;
use App\Services\MarsadContextService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Symfony\Component\HttpFoundation\StreamedResponse;

class WorkspaceSetupController extends Controller
{
    public function __construct(
        private readonly MarsadContextService $context,
        private readonly BulkImportService $importer,
    ) {}

    public function setup(SetupWorkspaceRequest $request): RedirectResponse
    {
        $currentOrg = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $currentOrg);

        if (! $actor->role->isExecutive()) {
            abort(403, 'Only executives can initialize a new workspace.');
        }

        $validated = $request->validated();

        $newOrg = DB::transaction(function () use ($validated): Organization {
            $org = Organization::create([
                'name_ar' => $validated['name_ar'],
                'name_en' => $validated['name_en'] ?: $validated['name_ar'],
                'specialty_tags' => $validated['specialty_tags'],
                'default_locale' => 'ar-SA',
                'available_cash' => 0,
                'monthly_payroll' => 0,
                'is_demo' => false,
            ]);

            $depts = [
                ['code' => 'ADMIN', 'name_ar' => 'الإدارة', 'name_en' => 'Management'],
                ['code' => 'FIN', 'name_ar' => 'المالية', 'name_en' => 'Finance'],
                ['code' => 'HR', 'name_ar' => 'الموارد البشرية', 'name_en' => 'Human Resources'],
                ['code' => 'PROJ', 'name_ar' => 'المشاريع', 'name_en' => 'Projects'],
                ['code' => 'IT', 'name_ar' => 'تقنية المعلومات', 'name_en' => 'IT'],
                ['code' => 'DESIGN', 'name_ar' => 'التصميم', 'name_en' => 'Design'],
                ['code' => 'SAFETY', 'name_ar' => 'السلامة', 'name_en' => 'Safety'],
            ];

            $deptMap = [];
            foreach ($depts as $d) {
                $deptMap[$d['code']] = Department::create([
                    'org_id' => $org->id,
                    'code' => $d['code'],
                    'name_ar' => $d['name_ar'],
                    'name_en' => $d['name_en'],
                ]);
            }

            $nextEmployeeCode = (string) max(1100, ((int) User::max('employee_code')) + 1);
            while (User::where('employee_code', $nextEmployeeCode)->exists()) {
                $nextEmployeeCode = (string) ((int) $nextEmployeeCode + 1);
            }

            $gm = User::create([
                'org_id' => $org->id,
                'department_id' => $deptMap['ADMIN']->id,
                'employee_code' => $nextEmployeeCode,
                'name' => 'General Manager',
                'name_ar' => 'المدير العام',
                'email' => 'gm.'.substr($org->id, 0, 8).'@marsad.test',
                'email_verified_at' => now(),
                'password' => Hash::make('password'),
                'role' => UserRole::Gm,
                'job_title_ar' => 'الإدارة العليا',
                'job_title_en' => 'General Manager',
                'can_add_risk' => true,
                'can_evaluate' => true,
                'can_manage_employees' => true,
            ]);

            foreach ($this->defaultMatrixRules() as [$key, $ar, $en, $levels]) {
                AuthorityMatrixRule::create([
                    'org_id' => $org->id,
                    'procedure_key' => $key,
                    'label_ar' => $ar,
                    'label_en' => $en,
                    'approval_levels' => $levels,
                ]);
            }

            return $org;
        });

        $gmId = User::where('org_id', $newOrg->id)->value('id');
        $request->session()->put(MarsadContextService::SESSION_ORG_KEY, $newOrg->id);
        $request->session()->put(MarsadContextService::SESSION_USER_KEY, $gmId);

        return redirect()->route('home');
    }

    public function updateCash(Request $request): RedirectResponse
    {
        $org = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $org);

        if (! $actor->role->isLead()) {
            abort(403);
        }

        $validated = $request->validate([
            'available_cash' => ['required', 'numeric', 'min:0'],
            'monthly_payroll' => ['nullable', 'numeric', 'min:0'],
        ]);

        $org->update([
            'available_cash' => $validated['available_cash'],
            'monthly_payroll' => $validated['monthly_payroll'] ?? $org->monthly_payroll,
        ]);

        return back();
    }

    public function import(Request $request): RedirectResponse
    {
        $org = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $org);

        if (! $actor->role->isExecutive()) {
            abort(403, 'Only executives can bulk import risks.');
        }

        $request->validate([
            'file' => ['required', 'file', 'mimes:csv,txt,xlsx', 'max:5120'],
        ]);

        $result = $this->importer->importFile($org, $actor, $request->file('file'));

        if ($result['errors'] !== []) {
            return back()->withErrors([
                'import_errors' => collect($result['errors'])->pluck('message')->all(),
            ]);
        }

        return back()->with('import_success', $result['imported']);
    }

    public function downloadTemplate(string $type): StreamedResponse
    {
        $headers = match ($type) {
            'fee' => ['العميل', 'المبلغ', 'تاريخ الاستحقاق', 'الحالة'],
            'dlv' => ['المشروع', 'المرحلة', 'تاريخ التسليم', 'الحالة'],
            'pay' => ['البند', 'النوع', 'المبلغ (ريال)', 'تاريخ الاستحقاق', 'الحالة'],
            'iq' => ['الاسم', 'تاريخ الانتهاء', 'النوع'],
            default => ['title_ar', 'title_en', 'department_code', 'category', 'possibility', 'impact', 'responsible_role', 'indicator', 'consequences', 'treatment_plan', 'closing_date'],
        };

        return response()->streamDownload(function () use ($headers): void {
            $out = fopen('php://output', 'wb');
            if ($out === false) {
                return;
            }
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, $headers, ',', '"', '', "\r\n");
            fclose($out);
        }, "marsad-{$type}-template.csv", ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * @return array<int, array{0: string, 1: string, 2: string, 3: int}>
     */
    private function defaultMatrixRules(): array
    {
        return [
            ['CLOSE_HIGH', 'إقفال خطر حرج أو مرتفع', 'Close Critical or High Risk', 2],
            ['CLOSE_LOW', 'إقفال خطر متوسط أو منخفض', 'Close Average or Low Risk', 1],
            ['DELETE_RISK', 'حذف خطر', 'Delete Risk', 2],
            ['LOWER_SCORE', 'تخفيض تقييم خطر', 'Reduce Risk Score', 1],
            ['EXTEND_FIRST', 'تمديد موعد الإقفال (أول مرة)', 'Extend Closing Date (First Time)', 1],
            ['EXTEND_MULTI', 'تمديد موعد الإقفال (ثاني مرة فأكثر)', 'Extend Closing Date (Repeated)', 2],
        ];
    }

    /**
     * @return array<string, array<int, array<string, mixed>>>
     */
    private function sectorTemplates(): array
    {
        return [
            'common' => [
                ['dept' => 'FIN', 'cat' => RiskCategory::Financial, 't_ar' => 'تأخر العملاء في سداد دفعات الأتعاب', 't_en' => 'Customer delays in fee payments', 'p' => 4, 'i' => 5, 'role' => 'المدير المالي', 'k' => 'دفعات متأخرة > 60 يوم', 'cons' => 'تأثر السيولة التشغيلية', 'tr' => 'ربط الدفعات بمراحل العقد وعدم تسليم المرحلة التالية قبل السداد'],
                ['dept' => 'HR', 'cat' => RiskCategory::Compliance, 't_ar' => 'انتهاء عضوية المهندسين في الهيئة السعودية للمهندسين', 't_en' => 'SCE membership expiration', 'p' => 3, 'i' => 5, 'role' => 'الموارد البشرية', 'k' => 'عضويات تنتهي خلال 60 يوم', 'cons' => 'تعليق التوقيع الهندسي', 'tr' => 'تنبيه مبكر قبل 60 يوم من الانتهاء'],
            ],
            'arch' => [
                ['dept' => 'DESIGN', 'cat' => RiskCategory::Compliance, 't_ar' => 'عدم مطابقة كود البناء السعودي في المخططات المعمارية', 't_en' => 'Saudi Building Code architectural mismatch', 'p' => 2, 'i' => 5, 'role' => 'مدير التصميم', 'k' => 'ملاحظات الكود السعودي', 'cons' => 'رفض الرخصة وإعادة التصميم', 'tr' => 'قائمة تحقق إلزامية لكود البناء السعودي'],
            ],
            'str' => [
                ['dept' => 'DESIGN', 'cat' => RiskCategory::Technical, 't_ar' => 'نقص أو عدم دقة تقارير فحص التربة', 't_en' => 'Incomplete geotechnical soil reports', 'p' => 3, 'i' => 5, 'role' => 'المهندس الإنشائي', 'k' => 'مشاريع بدون تقرير تربة معتمد', 'cons' => 'أخطاء تأسيس إنشائي', 'tr' => 'اشتراط تقرير تربة معتمد قبل التصميم'],
            ],
            'mep' => [
                ['dept' => 'SAFETY', 'cat' => RiskCategory::Compliance, 't_ar' => 'عدم مطابقة اشتراطات الدفاع المدني', 't_en' => 'Civil Defense MEP compliance gaps', 'p' => 3, 'i' => 5, 'role' => 'مهندس السلامة', 'k' => 'ملاحظات الدفاع المدني', 'cons' => 'إيقاف الترخيص والتسليم', 'tr' => 'مراجعة اشتراطات الدفاع المدني لكل مشروع قبل الرفع'],
            ],
            'sup' => [
                ['dept' => 'PROJ', 'cat' => RiskCategory::Professional, 't_ar' => 'مسؤولية الإشراف عن تنفيذ أعمال مخالفة بالموقع', 't_en' => 'Supervision liability for non-conforming site works', 'p' => 3, 'i' => 5, 'role' => 'مهندس الإشراف', 'k' => 'زيارات إشراف غير موثقة', 'cons' => 'مساءلة مهنية وغرامات', 'tr' => 'توثيق الزيارات الميدانية بالصور وإيقاف المخالفة كتابيًا'],
            ],
            'lic' => [
                ['dept' => 'PROJ', 'cat' => RiskCategory::Operational, 't_ar' => 'رفض أو تأخر رخص البناء في منصة بلدي', 't_en' => 'Baladi building permit rejection or delay', 'p' => 4, 'i' => 4, 'role' => 'مسؤول التراخيص', 'k' => 'طلبات معلقة في بلدي', 'cons' => 'تأخير إطلاق المشروع', 'tr' => 'التحقق المسبق من كافة متطلبات الأمانة قبل الرفع'],
            ],
            'pm' => [
                ['dept' => 'PROJ', 'cat' => RiskCategory::Contractual, 't_ar' => 'توسع نطاق العمل بدون أمر تغيير موقّع', 't_en' => 'Unbilled scope creep without Change Order', 'p' => 4, 'i' => 4, 'role' => 'مدير المشاريع', 'k' => 'ساعات خارج النطاق', 'cons' => 'تآكل ربحية العقد', 'tr' => 'أمر تغيير موقّع قبل تنفيذ أي أعمال إضافية'],
            ],
        ];
    }
}
