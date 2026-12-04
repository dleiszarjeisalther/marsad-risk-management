<?php

namespace App\Enums;

enum ApprovalType: string
{
    case NewRisk = 'NEW_RISK';
    case ScoreChange = 'SCORE_CHANGE';
    case RiskClosure = 'RISK_CLOSURE';
    case DueExtension = 'DUE_EXTENSION';
    case SoftDelete = 'SOFT_DELETE';

    public function labelAr(): string
    {
        return match ($this) {
            self::NewRisk => 'اعتماد خطر جديد',
            self::ScoreChange => 'تخفيض تقييم خطر',
            self::RiskClosure => 'إقفال خطر',
            self::DueExtension => 'تمديد موعد الإقفال',
            self::SoftDelete => 'حذف خطر',
        };
    }

    public function labelEn(): string
    {
        return match ($this) {
            self::NewRisk => 'New Risk',
            self::ScoreChange => 'Score Reduction',
            self::RiskClosure => 'Risk Closure',
            self::DueExtension => 'Deadline Extension',
            self::SoftDelete => 'Risk Deletion',
        };
    }
}
