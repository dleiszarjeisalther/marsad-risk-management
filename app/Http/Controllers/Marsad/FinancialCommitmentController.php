<?php

namespace App\Http\Controllers\Marsad;

use App\Http\Controllers\Controller;
use App\Services\FinancialCommitmentImportService;
use App\Services\MarsadContextService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use ZipArchive;

class FinancialCommitmentController extends Controller
{
    public function __construct(private readonly MarsadContextService $context, private readonly FinancialCommitmentImportService $importer) {}

    public function import(Request $request): RedirectResponse
    {
        $org = $this->context->resolveOrganization($request);
        $actor = $this->context->resolveActor($request, $org);
        abort_unless($actor->role->isExecutive(), 403);
        $request->validate(['file' => ['required', 'file', 'mimes:xlsx', 'max:5120']]);
        $result = $this->importer->replace($org, $actor, $request->file('file'));
        if ($result['errors'] !== []) return back()->withErrors(['commitment_import_errors' => array_column($result['errors'], 'message')]);
        return back()->with('commitment_import_success', $result['imported']);
    }

    public function template(): \Symfony\Component\HttpFoundation\Response
    {
        $tmp = tempnam(sys_get_temp_dir(), 'marsad-template-');
        $zip = new ZipArchive; $zip->open($tmp, ZipArchive::CREATE | ZipArchive::OVERWRITE);
        $zip->addFromString('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
        $zip->addFromString('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
        $zip->addFromString('xl/workbook.xml', '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="البيانات" sheetId="1" r:id="rId1"/><sheet name="طريقة التعبئة" sheetId="2" r:id="rId2"/></sheets></workbook>');
        $zip->addFromString('xl/_rels/workbook.xml.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/></Relationships>');
        $headers = ['البند','النوع','المبلغ (ريال)','تاريخ الاستحقاق','الحالة']; $cells = '';
        foreach ($headers as $i => $header) { $col = chr(65 + $i); $cells .= "<c r=\"{$col}1\" t=\"inlineStr\"><is><t>{$header}</t></is></c>"; }
        $zip->addFromString('xl/worksheets/sheet1.xml', '<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1">'.$cells.'</row></sheetData></worksheet>');
        $instructions = ['قالب الصرف والالتزامات', 'عبّ ورقة «البيانات» فقط ولا تغيّر أسماء الأعمدة.', 'التاريخ ميلادي بصيغة YYYY-MM-DD أو هجري كنص YYYY/MM/DD.', 'البنود المدفوعة لا تدخل في التنبيهات.', 'بعد التعبئة افتح مرصاد ← رفع البيانات ← اختر الملف.']; $rows = '';
        foreach ($instructions as $i => $line) { $n = $i + 1; $rows .= '<row r="'.$n.'"><c r="A'.$n.'" t="inlineStr"><is><t>'.$line.'</t></is></c></row>'; }
        $zip->addFromString('xl/worksheets/sheet2.xml', '<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'.$rows.'</sheetData></worksheet>'); $zip->close();
        return response()->download($tmp, 'marsad-قالب-الصرف-والالتزامات.xlsx')->deleteFileAfterSend(true);
    }
}
