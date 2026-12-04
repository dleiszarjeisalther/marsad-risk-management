<?php

namespace App\Services;

use App\Enums\RiskCategory;

class RiskAnalyzerService
{
    /**
     * Analyze a natural-language risk scenario using Saudi engineering consultancy heuristics.
     *
     * @return array<string, mixed>
     */
    public function analyze(string $text): array
    {
        $patterns = [
            [
                'keywords' => ['أتعاب', 'سداد', 'دفعة', 'فواتير', 'تحصيل', 'عميل', 'fee', 'payment', 'invoice', 'arrears'],
                'title_ar' => 'تأخر العملاء في سداد دفعات الأتعاب المستحقة',
                'title_en' => 'Client fee payment arrears and collection delay',
                'category' => RiskCategory::Financial->value,
                'dept_code' => 'FIN',
                'possibility' => 4,
                'impact' => 5,
                'residual_possibility' => 2,
                'residual_impact' => 3,
                'cause_ar' => 'تقديم المخرجات الهندسية قبل تحصيل الدفعة المرحلية وغياب شرط الإيقاف التعاقدي.',
                'reason_ar' => 'تأثير مباشر على السيولة وتغطية الرواتب مع احتمالية تكراره في المشاريع الجارية.',
                'consequences' => [
                    'تراجع التدفق النقدي التشغيلي وصعوبة تغطية رواتب المهندسين',
                    'تراكم المديونية المستحقة وارتفاع تكاليف التمويل قصير الأجل',
                    'توقف العمل على المراحل اللاحقة وحدوث نزاع تعاقدي مع العميل',
                    'تأثر التزامات المكتب تجاه هيئة الزكاة والتأمينات الاجتماعية',
                ],
                'treatments' => [
                    'ربط تسليم كل مرحلة هندسية بسداد الدفعة المقابلة تعاقديًا',
                    'إيقاف رفع المخرجات أو الرخص على منصة بلدي عند تجاوز فترة السماح',
                    'تفعيل متابعة أسبوعية للذمم المدينة وتنبيه الإدارة العليا عند 30 يومًا',
                ],
                'role' => 'المدير المالي',
                'indicator' => 'نسبة الدفعات المتأخرة > 30 يومًا من إجمالي العقود',
                'quick' => 'إصدار إشعار استحقاق رسمي للعميل وتعليق تسليم المخططات التنفيذية لحين السداد.',
            ],
            [
                'keywords' => ['إنشائي', 'استقيل', 'استقالة', 'مهندس', 'تسرب', 'دوران', 'توظيف', 'turnover', 'resign', 'engineer'],
                'title_ar' => 'تسرب أو استقالة المهندسين الرئيسيين في المشاريع النشطة',
                'title_en' => 'Key engineering staff turnover impacting active deliverables',
                'category' => RiskCategory::Hr->value,
                'dept_code' => 'HR',
                'possibility' => 4,
                'impact' => 4,
                'residual_possibility' => 2,
                'residual_impact' => 3,
                'cause_ar' => 'الاعتماد على مهندس واحد في تخصص حرج دون توثيق معرفي أو خطة إحلال.',
                'reason_ar' => 'يؤدي غياب البديل الفوري إلى توقف الاعتمادات وتأخير تسليمات العقود.',
                'consequences' => [
                    'تعطل مراجعة وتوقيع المخططات للمشاريع الأربعة الجارية',
                    'تأخر تسليم المراحل التعاقدية وتعرض المكتب لغرامات التأخير',
                    'ارتفاع ضغط العمل على بقية المهندسين وتدني جودة التدقيق الفني',
                    'اضطرار المكتب لاستقطاب استشاري خارجي بتكلفة طارئة مرتفعة',
                ],
                'treatments' => [
                    'تفعيل خطة نقل المعرفة وتوثيق الحسابات والملفات الهندسية مركزيًا',
                    'توزيع مهام المشاريع على مهندسين مزدوجين (Primary + Backup)',
                    'مراجعة حزمة الحوافز وبرامج الاستبقاء للكفاءات الهندسية الحرجة',
                ],
                'role' => 'الإدارة والموارد البشرية',
                'indicator' => 'عدد المشاريع المعتمدة على مهندس وحيد بدون بديل',
                'quick' => 'عقد اجتماع عاجل لتوثيق تسليم الملفات وتعيين مهندس مساند خلال 7 أيام.',
            ],
            [
                'keywords' => ['بلدي', 'دفاع مدني', 'رخصة', 'اشتراطات', 'حريق', 'كود', 'baladi', 'civil defense', 'permit', 'compliance'],
                'title_ar' => 'رفض التراخيص بسبب عدم مطابقة اشتراطات الدفاع المدني وكود البناء',
                'title_en' => 'Baladi permit rejection due to Civil Defense & SBC compliance gaps',
                'category' => RiskCategory::Compliance->value,
                'dept_code' => 'SAFETY',
                'possibility' => 4,
                'impact' => 5,
                'residual_possibility' => 2,
                'residual_impact' => 3,
                'cause_ar' => 'رفع المخططات إلى منصة بلدي دون استيفاء قائمة التحقق المشتركة للدفاع المدني وSBC.',
                'reason_ar' => 'تكرار الرفض مرتين يهدد بوقف المشروع ويستنزف ساعات إعادة التصميم.',
                'consequences' => [
                    'تعليق رخصة البناء في منصة بلدي وتأخير جدول المقاول',
                    'إعادة تصميم أنظمة الإنذار والإطفاء ومخارج الطوارئ',
                    'غرامات تعاقدية أو مطالبات تعويض من المالك',
                    'انخفاض تصنيف أداء المكتب في المنصات البلدية',
                ],
                'treatments' => [
                    'فرض قائمة تحقق إلزامية لاشتراطات الدفاع المدني وكود البناء السعودي قبل أي رفع',
                    'مراجعة ثنائية بين مهندس MEP ومهندس السلامة قبل التقديم على منصة بلدي',
                    'تحديث قوالب المخططات وفق آخر تعاميم الدفاع المدني والأمانة',
                ],
                'role' => 'مهندس السلامة',
                'indicator' => 'نسبة الطلبات المرفوضة من الدفاع المدني أو منصة بلدي',
                'quick' => 'مراجعة ملاحظات الرفض السابقة عبر قائمة تحقق الدفاع المدني وإعادة الرفع بعد توقيع مهندس السلامة.',
            ],
            [
                'keywords' => ['نطاق', 'تعديل', 'إضافي', 'عقد', 'تغيير', 'scope', 'change order', 'contract'],
                'title_ar' => 'توسع نطاق العمل الهندسي بدون أمر تغيير موقّع',
                'title_en' => 'Unbilled engineering scope creep without signed Change Order',
                'category' => RiskCategory::Contractual->value,
                'dept_code' => 'PROJ',
                'possibility' => 4,
                'impact' => 4,
                'residual_possibility' => 2,
                'residual_impact' => 2,
                'cause_ar' => 'الاستجابة لطلبات التعديل الشفهية من العميل دون توثيق الأثر المالي والزمني.',
                'reason_ar' => 'يستنزف ساعات الفريق الهندسي ويقلص ربحية المشروع دون تعويض.',
                'consequences' => [
                    'استهلاك ساعات التصميم في أعمال غير مفوترة',
                    'تأخر جدول المشاريع الأخرى بسبب تحويل المهندسين',
                    'نشوء نزاع تعاقدي عند مطالبة العميل بأتعاب إضافية لاحقًا',
                ],
                'treatments' => [
                    'منع بدء أي تعديل خارج النطاق قبل اعتماد أمر تغيير موقّع (Change Order)',
                    'توثيق محاضر الاجتماعات وتأكيد نطاق كل مرحلة كتابيًا',
                    'تحديث أداة تتبع ساعات العمل وربطها بميزانية العقد',
                ],
                'role' => 'مدير المشاريع',
                'indicator' => 'ساعات العمل خارج النطاق المعتمد أسبوعيًا',
                'quick' => 'إصدار طلب أمر تغيير (Change Order) بالمقترح المالي والزمني قبل تنفيذ أي تعديل.',
            ],
            [
                'keywords' => ['مخطط', 'نسخ', 'اختراق', 'سيرفر', 'بيانات', 'برنامج', 'رخصة برنامج', 'backup', 'cyber', 'cad', 'bim'],
                'title_ar' => 'فقدان المخططات الهندسية أو تعطل الأنظمة والتراخيص',
                'title_en' => 'Loss of engineering drawings or CAD/BIM system disruption',
                'category' => RiskCategory::Technical->value,
                'dept_code' => 'IT',
                'possibility' => 3,
                'impact' => 5,
                'residual_possibility' => 1,
                'residual_impact' => 3,
                'cause_ar' => 'غياب النسخ الاحتياطي السحابي المعزول وضعف حوكمة الصلاحيات والتراخيص.',
                'reason_ar' => 'فقدان ملفات التصميم يعني إعادة أشهر من العمل الهندسي.',
                'consequences' => [
                    'توقف فرق التصميم عن العمل وفقدان النسخ المعتمدة',
                    'غرامات قانونية في حال استخدام برمجيات هندسية غير مرخصة',
                    'تأخر تسليم المشاريع وفقدان ثقة العملاء',
                ],
                'treatments' => [
                    'تفعيل نسخ احتياطي يومي سحابي مشفر ومعزول عن الشبكة المحلية',
                    'تطبيق صلاحيات وصول حسب المشروع وأرشفة كل إصدار معتمد',
                    'تدقيق ربع سنوي لتراخيص البرامج الهندسية (AutoCAD / Revit)',
                ],
                'role' => 'تقنية المعلومات',
                'indicator' => 'عدد الأيام منذ آخر اختبار استعادة للنسخ الاحتياطي',
                'quick' => 'التحقق الفوري من اكتمال النسخة الاحتياطية اليومية وتجربة استعادتها.',
            ],
        ];

        $normalized = mb_strtolower($text);

        foreach ($patterns as $pattern) {
            foreach ($pattern['keywords'] as $keyword) {
                if (str_contains($normalized, mb_strtolower($keyword))) {
                    return [
                        'title_ar' => $pattern['title_ar'],
                        'title_en' => $pattern['title_en'],
                        'category' => $pattern['category'],
                        'dept_code' => $pattern['dept_code'],
                        'possibility' => $pattern['possibility'],
                        'impact' => $pattern['impact'],
                        'residual_possibility' => $pattern['residual_possibility'],
                        'residual_impact' => $pattern['residual_impact'],
                        'cause_ar' => $pattern['cause_ar'],
                        'reason_ar' => $pattern['reason_ar'],
                        'consequences' => $pattern['consequences'],
                        'treatments' => $pattern['treatments'],
                        'recommended_role' => $pattern['role'],
                        'indicator_text' => $pattern['indicator'],
                        'quick_action' => $pattern['quick'],
                        'source' => 'مكتبة مرصاد للاستشارات الهندسية',
                    ];
                }
            }
        }

        // Fallback structured assessment for custom engineering risk descriptions
        $shortTitle = mb_substr(trim($text), 0, 80);

        return [
            'title_ar' => $shortTitle,
            'title_en' => 'Custom Engineering Risk Assessment',
            'category' => RiskCategory::Operational->value,
            'dept_code' => 'ADMIN',
            'possibility' => 3,
            'impact' => 4,
            'residual_possibility' => 2,
            'residual_impact' => 2,
            'cause_ar' => 'قصور في ضوابط المراجعة المسبقة أو المتابعة الدورية للنشاط التشغيلي.',
            'reason_ar' => 'تقييم مبدئي يستوجب التحقق الميداني وتحديد مالك الخطر.',
            'consequences' => [
                'تأخر إنجاز المرحلة الحالية للمشروع',
                'احتمالية ارتفاع التكاليف التشغيلية أو إعادة العمل',
                'تأثر مؤشرات الالتزام وجودة المخرجات الهندسية',
            ],
            'treatments' => [
                'تعيين مالك مسؤول للخطر وتحديد موعد إقفال واضح',
                'تطبيق قائمة تحقق ثنائية للمراجعة قبل الاعتماد',
                'مراجعة أسبوعية للتقدم ورفع تقرير للإدارة',
            ],
            'recommended_role' => 'مدير القسم',
            'indicator_text' => 'عدد الملاحظات المفتوحة المرتبطة بالخطر شهريًا',
            'quick_action' => 'إسناد الخطر لمدير القسم المختص وتوثيق خطة المعالجة خلال 7 أيام.',
            'source' => 'التحليل الإرشادي للبرنامج',
        ];
    }
}
