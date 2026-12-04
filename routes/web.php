<?php

use App\Http\Controllers\Auth\EmployeeLoginController;
use App\Http\Controllers\Marsad\ApprovalController;
use App\Http\Controllers\Marsad\FinancialCommitmentController;
use App\Http\Controllers\Marsad\MarsadWorkspaceController;
use App\Http\Controllers\Marsad\ReportDocumentController;
use App\Http\Controllers\Marsad\RiskController;
use App\Http\Controllers\Marsad\TeamController;
use App\Http\Controllers\Marsad\WorkspaceSetupController;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/login', [EmployeeLoginController::class, 'login'])->middleware('guest')->name('login');
Route::post('/login', [EmployeeLoginController::class, 'store'])->middleware(['guest', 'throttle:5,1'])->name('employee-login.store');
Route::post('/logout', [EmployeeLoginController::class, 'destroy'])->middleware('auth')->name('logout');
Route::get('/', [MarsadWorkspaceController::class, 'index'])->middleware('auth')->name('home');

Route::get('/health', function (): JsonResponse {
    try {
        DB::select('SELECT 1');

        return response()->json([
            'status' => 'ok',
            'database' => 'connected',
        ]);
    } catch (Throwable) {
        return response()->json([
            'status' => 'error',
            'database' => 'disconnected',
        ], 503);
    }
})->name('health');

Route::middleware(['auth', 'verified'])->group(function (): void {
    Route::get('dashboard', [MarsadWorkspaceController::class, 'index'])->name('dashboard');
});

Route::name('marsad.pages.')->middleware('auth')->group(function (): void {
    Route::get('risk-panel', [MarsadWorkspaceController::class, 'page'])
        ->defaults('page', 'risk-panel')
        ->name('risk-panel');
    Route::get('my-tasks', [MarsadWorkspaceController::class, 'page'])
        ->defaults('page', 'my-tasks')
        ->name('my-tasks');
    Route::get('team', [MarsadWorkspaceController::class, 'page'])
        ->defaults('page', 'team')
        ->name('team');
    Route::get('analyze-risk', [MarsadWorkspaceController::class, 'page'])
        ->defaults('page', 'analyze-risk')
        ->name('analyze-risk');
    Route::get('risk-record', [MarsadWorkspaceController::class, 'page'])
        ->defaults('page', 'risk-record')
        ->name('risk-record');
    Route::get('closure-monitoring', [MarsadWorkspaceController::class, 'page'])
        ->defaults('page', 'closure-monitoring')
        ->name('closure-monitoring');
    Route::get('approvals', [MarsadWorkspaceController::class, 'page'])
        ->defaults('page', 'approvals')
        ->name('approvals');
    Route::get('upload-data', [MarsadWorkspaceController::class, 'page'])
        ->defaults('page', 'upload-data')
        ->name('upload-data');
    Route::get('priorities', [MarsadWorkspaceController::class, 'page'])
        ->defaults('page', 'priorities')
        ->name('priorities');
    Route::get('management-report', [MarsadWorkspaceController::class, 'page'])
        ->defaults('page', 'management-report')
        ->name('management-report');
    Route::get('internal-audit', [MarsadWorkspaceController::class, 'page'])
        ->defaults('page', 'internal-audit')
        ->name('internal-audit');
    Route::get('new-setup', [MarsadWorkspaceController::class, 'page'])
        ->defaults('page', 'new-setup')
        ->name('new-setup');
});

Route::name('marsad.')->middleware(['auth', 'throttle:marsad-write'])->group(function (): void {
    Route::post('switch-locale', [MarsadWorkspaceController::class, 'switchLocale'])->name('switch-locale');
    Route::post('reports', [ReportDocumentController::class, 'store'])->name('reports.store');
    Route::post('notifications/read-all', [MarsadWorkspaceController::class, 'readAllNotifications'])->name('notifications.read-all');
    Route::post('notifications/{notification}/read', [MarsadWorkspaceController::class, 'readNotification'])->name('notifications.read');

    Route::post('risks', [RiskController::class, 'store'])->name('risks.store');
    Route::patch('risks/{risk}', [RiskController::class, 'update'])->name('risks.update');
    Route::post('risks/{risk}/request-closure', [RiskController::class, 'requestClosure'])->name('risks.request-closure');
    Route::post('risks/{risk}/request-extension', [RiskController::class, 'requestExtension'])->name('risks.request-extension');
    Route::delete('risks/{risk}', [RiskController::class, 'destroy'])->name('risks.destroy');
    Route::post('analyze', [RiskController::class, 'analyze'])->middleware('throttle:marsad-heavy')->name('analyze');

    Route::post('approvals/{approval}/decide', [ApprovalController::class, 'decide'])->name('approvals.decide');
    Route::patch('authority-matrix/{rule}', [ApprovalController::class, 'updateMatrix'])->name('authority-matrix.update');

    Route::post('employees', [TeamController::class, 'store'])->name('employees.store');
    Route::patch('employees/{user}', [TeamController::class, 'update'])->name('employees.update');
    Route::delete('employees/{user}', [TeamController::class, 'destroy'])->name('employees.destroy');
    Route::post('team/auto-assign', [TeamController::class, 'autoAssign'])->name('team.auto-assign');

    Route::post('setup', [WorkspaceSetupController::class, 'setup'])->middleware('throttle:marsad-heavy')->name('setup');
    Route::post('cash', [WorkspaceSetupController::class, 'updateCash'])->name('cash.update');
    Route::post('import', [WorkspaceSetupController::class, 'import'])->middleware('throttle:marsad-heavy')->name('import');
    Route::get('templates/{type}', [WorkspaceSetupController::class, 'downloadTemplate'])->name('templates.download');
    Route::post('imports/commitments', [FinancialCommitmentController::class, 'import'])->middleware('throttle:marsad-heavy')->name('imports.commitments');
    Route::get('templates/commitments', [FinancialCommitmentController::class, 'template'])->name('templates.commitments');
});

Route::prefix('api')->name('api.')->middleware(['auth', 'throttle:marsad-write'])->group(function (): void {
    Route::get('risks/{risk}', [RiskController::class, 'show'])->name('risks.show');
    Route::patch('risks/{risk}', [RiskController::class, 'update'])->name('risks.update');
});

require __DIR__.'/settings.php';
