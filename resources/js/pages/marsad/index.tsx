import { Head, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
    ApprovalsTab,
    InternalAuditTab,
} from '@/components/marsad/ApprovalsAndAuditTab';
import { ClosureMonitoringTab } from '@/components/marsad/ClosureMonitoringTab';
import { DashboardTab } from '@/components/marsad/DashboardTab';
import {
    DataUploadTab,
    WorkspaceSetupTab,
} from '@/components/marsad/DataUploadAndSetupTab';
import { MarsadHeader } from '@/components/marsad/MarsadHeader';
import {
    ClosureEvidenceModal,
    DeleteConfirmModal,
    ExtensionModal,
    HeatmapDrilldownModal,
    NewRiskModal,
} from '@/components/marsad/MarsadModals';
import { MyTasksTab, TeamTab } from '@/components/marsad/MyTasksAndTeamTab';
import {
    ManagementReportTab,
    PrioritiesTab,
} from '@/components/marsad/PrioritiesAndReportTab';
import { RiskAnalyzerTab } from '@/components/marsad/RiskAnalyzerTab';
import { RiskRegisterTab } from '@/components/marsad/RiskRegisterTab';
import { getAllowedTabs } from '@/lib/marsad-i18n';
import { echo } from '@/lib/echo';
import pageRoutes from '@/routes/marsad/pages';
import type { MarsadPageProps, MarsadTab, RiskItem } from '@/types/marsad';

const tabRoutes: Record<MarsadTab, () => string> = {
    dash: pageRoutes.riskPanel.url,
    mine: pageRoutes.myTasks.url,
    team: pageRoutes.team.url,
    ai: pageRoutes.analyzeRisk.url,
    reg: pageRoutes.riskRecord.url,
    close: pageRoutes.closureMonitoring.url,
    appr: pageRoutes.approvals.url,
    data: pageRoutes.uploadData.url,
    prio: pageRoutes.priorities.url,
    rep: pageRoutes.managementReport.url,
    audit: pageRoutes.internalAudit.url,
    setup: pageRoutes.newSetup.url,
};

export default function MarsadWorkspace({
    initialTab,
    locale,
    organization,
    activeUser,
    departments,
    users,
    risks,
    kpis,
    heatmap,
    departmentMatrix,
    approvals,
    auditLogs,
    notifications,
    authorityRules,
    commitmentSummary,
    reportDocuments,
}: MarsadPageProps) {
    const allowed = getAllowedTabs(activeUser);
    const resolvedInitial: MarsadTab = allowed.includes(initialTab)
        ? initialTab
        : allowed[0];

    const [activeTab, setActiveTab] = useState<MarsadTab>(resolvedInitial);
    const [selectedHeatmapCell, setSelectedHeatmapCell] = useState<
        [number, number] | null
    >(null);
    const [drilldownCell, setDrilldownCell] = useState<[number, number] | null>(
        null,
    );
    const [newRiskOpen, setNewRiskOpen] = useState(false);
    const [closureRisk, setClosureRisk] = useState<RiskItem | null>(null);
    const [extensionRisk, setExtensionRisk] = useState<RiskItem | null>(null);
    const [deleteRisk, setDeleteRisk] = useState<RiskItem | null>(null);

    const isAr = locale !== 'en';

    useEffect(() => {
        document.documentElement.dir = isAr ? 'rtl' : 'ltr';
        document.documentElement.lang = isAr ? 'ar' : 'en';
    }, [isAr]);

    useEffect(() => {
        if (!allowed.includes(activeTab)) {
            setActiveTab(allowed[0]);
        }
    }, [activeUser.id, activeUser.role, allowed, activeTab]);

    useEffect(() => {
        const echoClient = echo;

        if (echoClient === null) {
            return;
        }

        const channelName = `organizations.${organization.id}`;
        let reloadTimer: number | undefined;

        echoClient.private(channelName).listen('.risk.workspace.changed', () => {
            window.clearTimeout(reloadTimer);
            reloadTimer = window.setTimeout(() => {
                router.reload({
                    only: [
                        'risks',
                        'kpis',
                        'heatmap',
                        'departmentMatrix',
                        'approvals',
                        'auditLogs',
                        'notifications',
                    ],
                });
            }, 250);
        });

        return () => {
            window.clearTimeout(reloadTimer);
            echoClient.leave(channelName);
        };
    }, [organization.id]);

    const navigateToTab = (tab: MarsadTab) => {
        if (!allowed.includes(tab)) {
            return;
        }

        const url = tabRoutes[tab]();

        if (window.location.pathname === url) {
            setActiveTab(tab);

            return;
        }

        router.get(
            url,
            {},
            {
                preserveScroll: true,
                preserveState: false,
                replace: true,
            },
        );
    };

    const notify = (msg: string) => {
        toast.success(msg);
    };

    const todayIso = new Date().toISOString().slice(0, 10);
    const pendingApprovalsCount = approvals.filter(
        (a) => a.decision === 'PENDING',
    ).length;
    const overdueRisksCount = risks.filter(
        (r) =>
            r.status !== 'CLOSED' &&
            r.closing_date &&
            r.closing_date < todayIso,
    ).length;

    const handleSelectHeatmapCell = (possibility: number, impact: number) => {
        setDrilldownCell([possibility, impact]);
    };

    const handleOpenDrilldownInRegister = () => {
        if (!drilldownCell) {
            return;
        }
        setSelectedHeatmapCell(drilldownCell);
        setDrilldownCell(null);
        if (allowed.includes('reg')) {
            navigateToTab('reg');
        }
    };

    return (
        <div
            className="marsad-shell"
            dir={isAr ? 'rtl' : 'ltr'}
            lang={isAr ? 'ar' : 'en'}
        >
            <Head
                title={
                    isAr ? 'مرصاد للمكاتب الهندسية' : 'Marsad – Engineering ERM'
                }
            />

            <MarsadHeader
                locale={locale}
                organization={organization}
                activeUser={activeUser}
                activeTab={activeTab}
                onSelectTab={navigateToTab}
                notifications={notifications}
                pendingApprovalsCount={pendingApprovalsCount}
                overdueRisksCount={overdueRisksCount}
                onNotify={notify}
            />

            <main className="mx-auto max-w-[1240px] px-4 pt-5 pb-24 sm:px-8 sm:pt-7 md:pb-8">
                {activeTab === 'dash' && (
                    <DashboardTab
                        locale={locale}
                        organization={organization}
                        activeUser={activeUser}
                        kpis={kpis}
                        heatmap={heatmap}
                        risks={risks}
                        departmentMatrix={departmentMatrix}
                        pendingApprovalsCount={pendingApprovalsCount}
                        selectedHeatmapCell={
                            drilldownCell ?? selectedHeatmapCell
                        }
                        onSelectHeatmapCell={handleSelectHeatmapCell}
                        onNavigateTab={navigateToTab}
                    />
                )}

                {activeTab === 'reg' && (
                    <RiskRegisterTab
                        locale={locale}
                        activeUser={activeUser}
                        risks={risks}
                        departments={departments}
                        users={users}
                        selectedHeatmapCell={selectedHeatmapCell}
                        onClearHeatmapCell={() => setSelectedHeatmapCell(null)}
                        onBackToHeatmap={() => {
                            setSelectedHeatmapCell(null);
                            navigateToTab('dash');
                        }}
                        onOpenNewRisk={() => setNewRiskOpen(true)}
                        onRequestClosure={setClosureRisk}
                        onConfirmDelete={setDeleteRisk}
                        onNotify={notify}
                    />
                )}

                {activeTab === 'close' && (
                    <ClosureMonitoringTab
                        locale={locale}
                        activeUser={activeUser}
                        risks={risks}
                        onRequestClosure={setClosureRisk}
                        onRequestExtension={setExtensionRisk}
                    />
                )}

                {activeTab === 'ai' && (
                    <RiskAnalyzerTab
                        locale={locale}
                        activeUser={activeUser}
                        departments={departments}
                        users={users}
                        onAddedToRegister={() => navigateToTab('reg')}
                        onNotify={notify}
                    />
                )}

                {activeTab === 'prio' && (
                    <PrioritiesTab
                        locale={locale}
                        organization={organization}
                        activeUser={activeUser}
                        risks={risks}
                        onNotify={notify}
                    />
                )}

                {activeTab === 'appr' && (
                    <ApprovalsTab
                        locale={locale}
                        activeUser={activeUser}
                        approvals={approvals}
                        authorityRules={authorityRules}
                        onNotify={notify}
                    />
                )}

                {activeTab === 'mine' && (
                    <MyTasksTab
                        locale={locale}
                        activeUser={activeUser}
                        risks={risks}
                        onOpenNewRisk={() => setNewRiskOpen(true)}
                        onRequestClosure={setClosureRisk}
                        onNotify={notify}
                    />
                )}

                {activeTab === 'team' && (
                    <TeamTab
                        locale={locale}
                        activeUser={activeUser}
                        departments={departments}
                        users={users}
                        risks={risks}
                        onNotify={notify}
                    />
                )}

                {activeTab === 'audit' && (
                    <InternalAuditTab
                        locale={locale}
                        organization={organization}
                        onNotify={notify}
                        activeUser={activeUser}
                        auditLogs={auditLogs}
                        departments={departments}
                        risks={risks}
                        reportDocuments={reportDocuments}
                    />
                )}

                {activeTab === 'rep' && (
                    <ManagementReportTab
                        locale={locale}
                        organization={organization}
                        activeUser={activeUser}
                        kpis={kpis}
                        risks={risks}
                        departmentMatrix={departmentMatrix}
                        commitmentSummary={commitmentSummary}
                        reportDocuments={reportDocuments}
                        onNotify={notify}
                    />
                )}

                {activeTab === 'data' && (
                    <DataUploadTab locale={locale} onNotify={notify} />
                )}

                {activeTab === 'setup' && (
                    <WorkspaceSetupTab
                        locale={locale}
                        organization={organization}
                        onComplete={() => navigateToTab('dash')}
                        onNotify={notify}
                    />
                )}
            </main>

            {drilldownCell && (
                <HeatmapDrilldownModal
                    locale={locale}
                    cell={drilldownCell}
                    risks={risks}
                    canOpenRegister={allowed.includes('reg')}
                    onClose={() => setDrilldownCell(null)}
                    onOpenInRegister={handleOpenDrilldownInRegister}
                />
            )}

            {newRiskOpen && (
                <NewRiskModal
                    locale={locale}
                    departments={departments}
                    users={users}
                    onClose={() => setNewRiskOpen(false)}
                    onNotify={notify}
                />
            )}

            {closureRisk && (
                <ClosureEvidenceModal
                    locale={locale}
                    risk={closureRisk}
                    onClose={() => setClosureRisk(null)}
                    onNotify={notify}
                />
            )}

            {extensionRisk && (
                <ExtensionModal
                    locale={locale}
                    risk={extensionRisk}
                    onClose={() => setExtensionRisk(null)}
                    onNotify={notify}
                />
            )}

            {deleteRisk && (
                <DeleteConfirmModal
                    locale={locale}
                    risk={deleteRisk}
                    onClose={() => setDeleteRisk(null)}
                    onNotify={notify}
                />
            )}
        </div>
    );
}
