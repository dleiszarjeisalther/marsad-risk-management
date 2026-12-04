<?php

namespace App\Enums;

enum RiskCategory: string
{
    case Financial = 'financial';
    case Compliance = 'compliance';
    case Hr = 'hr';
    case Contractual = 'contractual';
    case Technical = 'technical';
    case Professional = 'professional';
    case Operational = 'operational';
    case Safety = 'safety';
    case Other = 'other';

    public function labelAr(): string
    {
        return match ($this) {
            self::Financial => 'مالي',
            self::Compliance => 'امتثال',
            self::Hr => 'موارد بشرية',
            self::Contractual => 'تعاقدي',
            self::Technical => 'فني وتقني',
            self::Professional => 'مهني',
            self::Operational => 'تشغيلي',
            self::Safety => 'سلامة',
            self::Other => 'أخرى',
        };
    }

    public function labelEn(): string
    {
        return match ($this) {
            self::Financial => 'Financial',
            self::Compliance => 'Compliance',
            self::Hr => 'Human Resources',
            self::Contractual => 'Contractual',
            self::Technical => 'Technical',
            self::Professional => 'Professional',
            self::Operational => 'Operational',
            self::Safety => 'Safety',
            self::Other => 'Other',
        };
    }

    public static function fromArabicOrSlug(string $value): self
    {
        $trimmed = trim($value);

        return self::tryFrom(strtolower($trimmed)) ?? match ($trimmed) {
            'مالي' => self::Financial,
            'امتثال' => self::Compliance,
            'موارد بشرية' => self::Hr,
            'تعاقدي' => self::Contractual,
            'فني', 'تقني', 'فني وتقني' => self::Technical,
            'مهني' => self::Professional,
            'تشغيلي' => self::Operational,
            'سلامة' => self::Safety,
            default => self::Other,
        };
    }
}
