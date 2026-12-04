<?php

namespace App\Enums;

enum NotificationTrigger: string
{
    case CriticalScore = 'CRITICAL_SCORE';
    case Expiry60Days = 'EXPIRY_60_DAYS';
    case OverdueClosure = 'OVERDUE_CLOSURE';
    case ApprovalNeeded = 'APPROVAL_NEEDED';
    case TaskAssigned = 'TASK_ASSIGNED';
    case ApprovalDecided = 'APPROVAL_DECIDED';
}
