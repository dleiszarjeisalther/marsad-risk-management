<?php

namespace App\Services;

use App\Enums\RiskCategory;
use App\Enums\RiskStatus;
use App\Models\Department;
use App\Models\Organization;
use App\Models\Risk;
use App\Models\RiskAuditLog;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use ZipArchive;

class BulkImportService
{
    /**
     * Validate and import risk register rows atomically.
     *
     * @return array{imported: int, errors: array<int, array{row: int, message: string}>}
     */
    public function importFile(Organization $org, User $actor, UploadedFile $file): array
    {
        $extension = strtolower($file->getClientOriginalExtension());
        $rows = $extension === 'xlsx'
            ? $this->parseXlsx($file->getRealPath())
            : $this->parseCsv($file->getRealPath());

        return $this->importRows($org, $actor, $rows);
    }

    /**
     * @param  array<int, array<string, mixed>>  $rows
     * @return array{imported: int, errors: array<int, array{row: int, message: string}>}
     */
    public function importRows(Organization $org, User $actor, array $rows): array
    {
        if ($rows === []) {
            return [
                'imported' => 0,
                'errors' => [['row' => 1, 'message' => 'الملف فارغ أو لا يحتوي على صفوف صالحة / File contains no data rows.']],
            ];
        }

        $departments = Department::query()
            ->where('org_id', $org->id)
            ->get();

        $errors = [];
        $prepared = [];

        foreach ($rows as $index => $row) {
            $rowNum = $index + 2; // 1-indexed + header row

            $title = trim((string) ($row['title_ar'] ?? $row['title'] ?? $row['الخطر'] ?? $row['عنوان الخطر'] ?? ''));
            $deptRaw = trim((string) ($row['department_code'] ?? $row['department'] ?? $row['القسم'] ?? ''));
            $catRaw = trim((string) ($row['category'] ?? $row['الفئة'] ?? $row['التصنيف'] ?? 'other'));
            $possibilityRaw = $row['possibility'] ?? $row['likelihood'] ?? $row['الاحتمال'] ?? null;
            $impactRaw = $row['impact'] ?? $row['الأثر'] ?? null;

            if ($title === '') {
                $errors[] = ['row' => $rowNum, 'message' => "Row {$rowNum}: Title is required."];
            }

            $department = $departments->first(function (Department $d) use ($deptRaw): bool {
                return strcasecmp($d->code, $deptRaw) === 0
                    || $d->name_ar === $deptRaw
                    || strcasecmp($d->name_en, $deptRaw) === 0;
            });

            if ($department === null) {
                $errors[] = ['row' => $rowNum, 'message' => "Row {$rowNum}: Unrecognized department_code \"{$deptRaw}\"."];
            }

            $possibility = is_numeric($possibilityRaw) ? (int) $possibilityRaw : 0;
            if ($possibility < 1 || $possibility > 5) {
                $errors[] = ['row' => $rowNum, 'message' => "Row {$rowNum}: possibility must be between 1 and 5 (got {$possibilityRaw})."];
            }

            $impact = is_numeric($impactRaw) ? (int) $impactRaw : 0;
            if ($impact < 1 || $impact > 5) {
                $errors[] = ['row' => $rowNum, 'message' => "Row {$rowNum}: impact must be between 1 and 5 (got {$impactRaw})."];
            }

            if ($department !== null && $title !== '' && $possibility >= 1 && $possibility <= 5 && $impact >= 1 && $impact <= 5) {
                $prepared[] = [
                    'department_id' => $department->id,
                    'category' => RiskCategory::fromArabicOrSlug($catRaw),
                    'title_ar' => $title,
                    'title_en' => trim((string) ($row['title_en'] ?? '')) ?: null,
                    'indicator_text' => trim((string) ($row['indicator'] ?? $row['indicator_text'] ?? $row['المؤشر'] ?? '—')),
                    'consequences_text' => trim((string) ($row['consequences'] ?? $row['consequences_text'] ?? $row['العواقب'] ?? '—')),
                    'possibility' => $possibility,
                    'impact' => $impact,
                    'responsible_role_label' => trim((string) ($row['responsible_role'] ?? $row['المسؤول'] ?? $department->name_ar)),
                    'treatment_plan' => trim((string) ($row['treatment_plan'] ?? $row['خطة المعالجة'] ?? 'متابعة ومراجعة دورية')),
                    'closing_date' => trim((string) ($row['closing_date'] ?? $row['تاريخ الإغلاق'] ?? '')) ?: null,
                ];
            }
        }

        if ($errors !== []) {
            return [
                'imported' => 0,
                'errors' => $errors,
            ];
        }

        DB::transaction(function () use ($org, $actor, $prepared): void {
            foreach ($prepared as $item) {
                $risk = Risk::create([
                    'org_id' => $org->id,
                    'department_id' => $item['department_id'],
                    'category' => $item['category'],
                    'title_ar' => $item['title_ar'],
                    'title_en' => $item['title_en'],
                    'indicator_text' => $item['indicator_text'],
                    'consequences_text' => $item['consequences_text'],
                    'possibility' => $item['possibility'],
                    'impact' => $item['impact'],
                    'responsible_role_label' => $item['responsible_role_label'],
                    'status' => RiskStatus::Open,
                    'treatment_plan' => $item['treatment_plan'],
                    'closing_date' => $item['closing_date'],
                    'source_type' => 'IMPORT',
                    'created_by' => $actor->id,
                ]);

                RiskAuditLog::create([
                    'org_id' => $org->id,
                    'risk_id' => $risk->id,
                    'actor_user_id' => $actor->id,
                    'action_type' => 'BULK_IMPORT',
                    'description' => "استيراد خطر من ملف: {$risk->title_ar}",
                    'new_values' => ['risk_score' => $risk->risk_score],
                    'created_at' => now(),
                ]);
            }
        });

        return [
            'imported' => count($prepared),
            'errors' => [],
        ];
    }

    /**
     * @return array<int, array<string, string>>
     */
    public function parseCsv(string $path): array
    {
        $handle = fopen($path, 'rb');
        if ($handle === false) {
            return [];
        }

        $headers = null;
        $rows = [];

        while (($data = fgetcsv($handle)) !== false) {
            if ($headers === null) {
                $headers = array_map(
                    fn (?string $h): string => ltrim(trim((string) $h), "\xEF\xBB\xBF"),
                    $data,
                );

                continue;
            }

            if (count(array_filter($data, fn (?string $v): bool => trim((string) $v) !== '')) === 0) {
                continue;
            }

            $assoc = [];
            foreach ($headers as $idx => $key) {
                $assoc[$key] = trim((string) ($data[$idx] ?? ''));
            }
            $rows[] = $assoc;
        }

        fclose($handle);

        return $rows;
    }

    /**
     * Parse minimal XLSX worksheet without requiring external spreadsheet libraries.
     *
     * @return array<int, array<string, string>>
     */
    public function parseXlsx(string $path): array
    {
        if (! class_exists(ZipArchive::class)) {
            return [];
        }

        $zip = new ZipArchive;
        if ($zip->open($path) !== true) {
            return [];
        }

        $sharedStrings = [];
        $sharedXml = $zip->getFromName('xl/sharedStrings.xml');
        if ($sharedXml !== false) {
            $sx = simplexml_load_string($sharedXml);
            if ($sx !== false) {
                foreach ($sx->si as $si) {
                    $sharedStrings[] = isset($si->t) ? (string) $si->t : implode('', array_map(fn ($r) => (string) $r->t, iterator_to_array($si->r ?? [])));
                }
            }
        }

        $sheetXml = $zip->getFromName('xl/worksheets/sheet1.xml');
        $zip->close();

        if ($sheetXml === false) {
            return [];
        }

        $sheet = simplexml_load_string($sheetXml);
        if ($sheet === false || ! isset($sheet->sheetData->row)) {
            return [];
        }

        $matrix = [];
        foreach ($sheet->sheetData->row as $rowNode) {
            $rowCells = [];
            foreach ($rowNode->c as $cell) {
                $ref = (string) $cell['r'];
                $colLetters = preg_replace('/\d+/', '', $ref) ?? 'A';
                $colIndex = $this->columnLettersToIndex($colLetters);
                $type = (string) $cell['t'];
                $val = (string) ($cell->v ?? '');

                if ($type === 's' && is_numeric($val)) {
                    $val = $sharedStrings[(int) $val] ?? '';
                } elseif ($type === 'inlineStr') {
                    $val = (string) ($cell->is->t ?? '');
                }

                $rowCells[$colIndex] = trim($val);
            }

            if ($rowCells !== []) {
                ksort($rowCells);
                $max = max(array_keys($rowCells));
                $normalized = [];
                for ($i = 0; $i <= $max; $i++) {
                    $normalized[] = $rowCells[$i] ?? '';
                }
                $matrix[] = $normalized;
            }
        }

        if (count($matrix) < 2) {
            return [];
        }

        $headers = $matrix[0];
        $rows = [];
        foreach (array_slice($matrix, 1) as $rowVals) {
            $assoc = [];
            foreach ($headers as $idx => $key) {
                $assoc[$key] = $rowVals[$idx] ?? '';
            }
            $rows[] = $assoc;
        }

        return $rows;
    }

    private function columnLettersToIndex(string $letters): int
    {
        $index = 0;
        $len = strlen($letters);
        for ($i = 0; $i < $len; $i++) {
            $index = $index * 26 + (ord(strtoupper($letters[$i])) - ord('A') + 1);
        }

        return max(0, $index - 1);
    }
}
