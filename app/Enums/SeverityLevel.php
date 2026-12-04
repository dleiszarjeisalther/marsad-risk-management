<?php

namespace App\Enums;

enum SeverityLevel: string
{
    case Critical = 'CRITICAL';
    case High = 'HIGH';
    case Average = 'AVERAGE';
    case Low = 'LOW';

    public static function fromScore(int $score): self
    {
        return match (true) {
            $score >= 20 => self::Critical,
            $score >= 10 => self::High,
            $score >= 6 => self::Average,
            default => self::Low,
        };
    }

    public function labelAr(): string
    {
        return match ($this) {
            self::Critical => 'حرج',
            self::High => 'مرتفع',
            self::Average => 'متوسط',
            self::Low => 'منخفض',
        };
    }

    public function labelEn(): string
    {
        return match ($this) {
            self::Critical => 'Critical',
            self::High => 'High',
            self::Average => 'Average',
            self::Low => 'Low',
        };
    }

    public function slaDays(): int
    {
        return match ($this) {
            self::Critical => 30,
            self::High => 60,
            self::Average => 90,
            self::Low => 180,
        };
    }
}
