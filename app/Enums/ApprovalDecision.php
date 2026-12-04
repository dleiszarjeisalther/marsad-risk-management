<?php

namespace App\Enums;

enum ApprovalDecision: string
{
    case Pending = 'PENDING';
    case Approved = 'APPROVED';
    case Rejected = 'REJECTED';

    public function labelAr(): string
    {
        return match ($this) {
            self::Pending => 'قيد الاعتماد',
            self::Approved => 'معتمد',
            self::Rejected => 'مرفوض',
        };
    }

    public function labelEn(): string
    {
        return match ($this) {
            self::Pending => 'Pending',
            self::Approved => 'Approved',
            self::Rejected => 'Rejected',
        };
    }
}
