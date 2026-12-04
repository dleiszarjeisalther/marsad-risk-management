<?php

namespace App\Enums;

enum RiskStatus: string
{
    case Open = 'OPEN';
    case UnderProcessing = 'UNDER_PROCESSING';
    case PendingClosure = 'PENDING_CLOSURE';
    case Closed = 'CLOSED';

    public function labelAr(): string
    {
        return match ($this) {
            self::Open => 'مفتوح',
            self::UnderProcessing => 'قيد المعالجة',
            self::PendingClosure => 'قيد اعتماد الإقفال',
            self::Closed => 'مغلق',
        };
    }

    public function labelEn(): string
    {
        return match ($this) {
            self::Open => 'Open',
            self::UnderProcessing => 'Under Processing',
            self::PendingClosure => 'Pending Approval: Risk Closure',
            self::Closed => 'Closed',
        };
    }
}
