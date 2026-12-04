<?php

namespace App\Services;

use App\Models\FinancialCommitment;
use App\Models\Organization;
use App\Models\RiskAuditLog;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use ZipArchive;

class FinancialCommitmentImportService
{
    private const HEADERS = ['البند', 'النوع', 'المبلغ (ريال)', 'تاريخ الاستحقاق', 'الحالة'];
    private const CATEGORIES = ['رواتب', 'تأمينات اجتماعية', 'حكومي', 'بنك', 'إيجار', 'مورد', 'أخرى'];
    private const STATUSES = ['غير مدفوع', 'مدفوع جزئي', 'مدفوع'];

    /** @return array{imported:int, errors:array<int, array{row:int,message:string}>} */
    public function replace(Organization $org, User $actor, UploadedFile $file): array
    {
        $rows = $this->parse($file->getRealPath());
        if ($rows === []) {
            return ['imported' => 0, 'errors' => [['row' => 1, 'message' => 'الملف فارغ أو لا يحتوي على ورقة البيانات.']]];
        }
        if (count($rows) > 500) {
            return ['imported' => 0, 'errors' => [['row' => 501, 'message' => 'الملف يتجاوز الحد الأقصى وهو 500 صف.']]];
        }
        $errors = [];
        $prepared = [];
        foreach ($rows as $index => $row) {
            $rowNumber = $index + 2;
            [$item, $category, $amount, $date, $status] = array_map(static fn ($v): string => trim((string) $v), $row);
            $rowErrors = [];
            if ($item === '') $rowErrors[] = "Row {$rowNumber}: البند مطلوب.";
            if (! in_array($category, self::CATEGORIES, true)) $rowErrors[] = "Row {$rowNumber}: النوع غير صالح.";
            if (! is_numeric($amount) || (float) $amount <= 0) $rowErrors[] = "Row {$rowNumber}: المبلغ يجب أن يكون أكبر من صفر.";
            if (! in_array($status, self::STATUSES, true)) $rowErrors[] = "Row {$rowNumber}: الحالة غير صالحة.";
            try { $parsedDate = $this->parseDate($date); } catch (\Throwable) { $parsedDate = null; }
            if ($parsedDate === null) $rowErrors[] = "Row {$rowNumber}: التاريخ غير صالح.";
            foreach ($rowErrors as $message) $errors[] = ['row' => $rowNumber, 'message' => $message];
            if ($rowErrors !== []) continue;
            $prepared[] = compact('item', 'category', 'amount', 'status') + ['due_date' => $parsedDate];
        }
        if ($errors !== []) return ['imported' => 0, 'errors' => $errors];

        DB::transaction(function () use ($org, $actor, $prepared): void {
            $oldTotal = (float) FinancialCommitment::where('org_id', $org->id)->where('status', '!=', 'مدفوع')->sum('amount');
            FinancialCommitment::where('org_id', $org->id)->delete();
            foreach ($prepared as $row) FinancialCommitment::create($row + ['org_id' => $org->id, 'imported_by' => $actor->id]);
            $newTotal = (float) collect($prepared)->where('status', '!=', 'مدفوع')->sum('amount');
            RiskAuditLog::create([
                'org_id' => $org->id, 'actor_user_id' => $actor->id, 'action_type' => 'COMMITMENTS_IMPORT',
                'description' => 'استبدال سجل الصرف والالتزامات',
                'old_values' => ['rows' => count($prepared), 'outstanding_total' => $oldTotal],
                'new_values' => ['rows' => count($prepared), 'outstanding_total' => $newTotal],
            ]);
        });
        return ['imported' => count($prepared), 'errors' => []];
    }

    /** @return array<int, array<int, string>> */
    private function parse(string $path): array
    {
        $zip = new ZipArchive;
        if ($zip->open($path) !== true) return [];
        $shared = [];
        $sharedXml = $zip->getFromName('xl/sharedStrings.xml');
        if ($sharedXml !== false) {
            $xml = simplexml_load_string($sharedXml);
            foreach ($xml?->si ?? [] as $si) $shared[] = (string) ($si->t ?? implode('', array_map(fn ($r) => (string) $r->t, iterator_to_array($si->r ?? []))));
        }
        $sheetXml = $zip->getFromName('xl/worksheets/sheet1.xml'); $zip->close();
        if ($sheetXml === false) return [];
        $xml = simplexml_load_string($sheetXml); $matrix = [];
        foreach ($xml?->sheetData->row ?? [] as $row) {
            $cells = [];
            foreach ($row->c as $cell) {
                $ref = (string) $cell['r']; preg_match('/([A-Z]+)/', $ref, $m); $col = 0;
                foreach (str_split($m[1] ?? 'A') as $ch) $col = $col * 26 + ord($ch) - 64;
                $col--; $value = (string) ($cell->v ?? '');
                if ((string) $cell['t'] === 's') $value = $shared[(int) $value] ?? '';
                $cells[$col] = trim($value);
            }
            if ($cells !== []) { ksort($cells); $matrix[] = array_map(static fn ($i) => $cells[$i] ?? '', range(0, 4)); }
        }
        if (($matrix[0] ?? []) !== self::HEADERS) return [];
        return array_values(array_filter(array_slice($matrix, 1), static fn ($row) => count(array_filter($row, fn ($v) => $v !== '')) > 0));
    }

    private function parseDate(string $value): ?string
    {
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) return CarbonImmutable::createFromFormat('!Y-m-d', $value)?->toDateString();
        if (! preg_match('/^(\d{4})\/(\d{2})\/(\d{2})$/', $value, $m)) return null;
        $calendar = \IntlCalendar::createInstance('Asia/Riyadh@calendar=islamic-umalqura');
        $calendar->set($m[1], ((int) $m[2]) - 1, $m[3]);
        return CarbonImmutable::create($calendar->get(\IntlCalendar::FIELD_YEAR), $calendar->get(\IntlCalendar::FIELD_MONTH) + 1, $calendar->get(\IntlCalendar::FIELD_DAY_OF_MONTH))->toDateString();
    }
}
