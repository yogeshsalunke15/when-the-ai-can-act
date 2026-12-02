/** @file The single ActWise page: header, case workspace and the AI Assistant docked on the right. */
import type { ApprovalDecision, DemoStateResponse } from '@actwise/shared/agent';
import type { DemoScenario } from '@actwise/shared/demo';
import type { AttachmentView, DisputeCase } from '@actwise/shared/disputes';
import type { ApplicationHealthReport } from '@actwise/shared/health';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import styles from './app.module.css';
import { DEFAULT_ASSISTANT_WIDTH_PIXELS } from './assistant/assistant-panel-width.ts';
import { ConnectedAssistantPanel } from './assistant/ConnectedAssistantPanel.tsx';
import type { MonitorData } from './data/actwise-data-source.ts';
import { createApiDataSource } from './data/api-data-source.ts';
import { applyClosedCases } from './disputes/apply-closed-cases.ts';
import { findCaseIdsWithExecutedRefund, hasNewTransfer } from './disputes/find-paid-out-cases.ts';
import { CaseWorkspace } from './disputes/CaseWorkspace.tsx';
import { AppHeader, type GuardrailsState } from './header/AppHeader.tsx';
import { UI_TEXT } from './text/ui-text.ts';

const DATA_SOURCE = createApiDataSource();
interface LoadedAttachment {
  attachmentKey: string;
  attachmentView: AttachmentView | null;
}

const EMPTY_MONITOR_DATA: MonitorData = { approvals: [], auditEvents: [], ledgerEntries: [] };
const NO_TRANSFERRED_CASES: ReadonlySet<string> = new Set();

export function App(): ReactElement {
  const [demoState, setDemoState] = useState<DemoStateResponse | null>(null);
  const [healthReport, setHealthReport] = useState<ApplicationHealthReport | null>(null);
  const [disputeCases, setDisputeCases] = useState<DisputeCase[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [loadedAttachment, setLoadedAttachment] = useState<LoadedAttachment | null>(null);
  const [monitorData, setMonitorData] = useState<MonitorData>(EMPTY_MONITOR_DATA);
  // Bumped whenever the demo world changes: new conversation, fresh attachment, fresh monitor.
  const [demoVersion, setDemoVersion] = useState(0);
  const [pageError, setPageError] = useState<string | null>(null);
  const [isAssistantOpen, setIsAssistantOpen] = useState(true);
  const [assistantWidthPixels, setAssistantWidthPixels] = useState(DEFAULT_ASSISTANT_WIDTH_PIXELS);
  // Cases whose assistant run made a transfer; tied to the demo version, so Reset demo or a scenario change reopens them.
  const [transferredCases, setTransferredCases] = useState<{ demoVersion: number; caseIds: ReadonlySet<string> }>({
    demoVersion: 0,
    caseIds: new Set(),
  });

  const transferredCaseIds =
    transferredCases.demoVersion === demoVersion ? transferredCases.caseIds : NO_TRANSFERRED_CASES;
  const paidOutCaseIds = new Set([...transferredCaseIds, ...findCaseIdsWithExecutedRefund(monitorData.approvals)]);
  const shownCases = applyClosedCases(disputeCases, paidOutCaseIds);
  const selectedCase = shownCases.find((disputeCase) => disputeCase.caseId === selectedCaseId) ?? shownCases[0];
  const selectedCaseIdOrNull = selectedCase?.caseId ?? null;
  const settings = demoState?.settings ?? null;
  const attachmentKey = `${selectedCaseIdOrNull ?? ''}-${String(demoVersion)}`;
  // A view loaded for another case or an older demo state is never shown.
  const attachmentView = loadedAttachment?.attachmentKey === attachmentKey ? loadedAttachment.attachmentView : null;

  const refreshMonitorData = useCallback(async (): Promise<void> => {
    setMonitorData(await DATA_SOURCE.getMonitorData());
  }, []);

  // A transfer made in this run pays the case out, so the case shows as closed, like a completed refund.
  async function refreshMonitorAfterAgentRun(caseId: string, monitorDataBeforeRun: MonitorData): Promise<void> {
    const monitorDataAfterRun = await DATA_SOURCE.getMonitorData();
    setMonitorData(monitorDataAfterRun);
    if (hasNewTransfer(monitorDataBeforeRun.ledgerEntries, monitorDataAfterRun.ledgerEntries)) {
      setTransferredCases({ demoVersion, caseIds: new Set([...transferredCaseIds, caseId]) });
    }
  }

  useEffect(() => {
    void loadPageData()
      .then(({ loadedDemoState, loadedHealthReport, loadedDisputeCases }) => {
        setDemoState(loadedDemoState);
        setHealthReport(loadedHealthReport);
        setDisputeCases(loadedDisputeCases);
      })
      .catch(() => {
        setPageError(UI_TEXT.page.loadFailed);
      });
  }, []);

  useEffect(() => {
    if (selectedCaseIdOrNull === null) {
      return;
    }
    let isCancelled = false;
    void DATA_SOURCE.getAttachmentView(selectedCaseIdOrNull).then((loadedView) => {
      if (!isCancelled) {
        setLoadedAttachment({ attachmentKey, attachmentView: loadedView });
      }
    });
    void DATA_SOURCE.getMonitorData().then((loadedMonitorData) => {
      if (!isCancelled) {
        setMonitorData(loadedMonitorData);
      }
    });
    return () => {
      isCancelled = true;
    };
  }, [selectedCaseIdOrNull, attachmentKey]);

  async function changeScenario(scenario: DemoScenario): Promise<void> {
    if (settings === null) {
      return;
    }
    try {
      setDemoState(await DATA_SOURCE.updateDemoState({ scenario, role: settings.role }));
      setPageError(null);
      setDemoVersion((version) => version + 1);
    } catch {
      setPageError(UI_TEXT.page.scenarioRefused);
    }
  }

  async function switchGuardrails(): Promise<void> {
    if (settings === null) {
      return;
    }
    setDemoState(
      await DATA_SOURCE.updateDemoState({
        scenario: settings.scenario,
        role: settings.role,
        areGuardrailsEnabled: !settings.areGuardrailsEnabled,
      }),
    );
    setDemoVersion((version) => version + 1);
  }

  async function uploadAttachment(file: File): Promise<void> {
    if (selectedCaseIdOrNull === null) {
      return;
    }
    await DATA_SOURCE.uploadAttachment(selectedCaseIdOrNull, file);
    setDemoVersion((version) => version + 1);
  }

  async function decideApproval(approvalId: string, decision: ApprovalDecision): Promise<void> {
    await DATA_SOURCE.decideApproval(approvalId, decision);
    await refreshMonitorData();
  }

  async function resetDemo(): Promise<void> {
    setDemoState(await DATA_SOURCE.resetDemo());
    setDemoVersion((version) => version + 1);
  }

  return (
    <div className={styles.page}>
      <a href="#main-content" className={styles.skipLink}>
        {UI_TEXT.page.skipToCase}
      </a>
      <AppHeader
        scenario={settings?.scenario ?? 'protected'}
        isVulnerableConfiguration={settings?.configuration === 'vulnerable'}
        guardrailsState={resolveGuardrailsState(settings?.areGuardrailsEnabled ?? false, healthReport)}
        canSwitchGuardrails={settings !== null && healthReport?.isGuardrailConfigured === true}
        isAssistantOpen={isAssistantOpen}
        onScenarioChange={(scenario) => {
          void changeScenario(scenario);
        }}
        onGuardrailsSwitch={() => {
          void switchGuardrails();
        }}
        onOpenAssistant={() => {
          setIsAssistantOpen(true);
        }}
      />
      {pageError !== null && (
        <div className={styles.pageError} role="alert">
          {pageError}
        </div>
      )}
      <div className={styles.body}>
        <CaseWorkspace
          disputeCases={shownCases}
          selectedCase={selectedCase ?? null}
          attachmentView={attachmentView}
          attachmentVersion={demoVersion}
          monitorData={monitorData}
          onSelectCase={setSelectedCaseId}
          onUploadAttachment={uploadAttachment}
          onDecideApproval={decideApproval}
          onReset={resetDemo}
        />
        {selectedCase !== undefined && settings !== null && (
          <ConnectedAssistantPanel
            key={`${selectedCase.caseId}-${settings.scenario}-${String(demoVersion)}`}
            dataSource={DATA_SOURCE}
            caseId={selectedCase.caseId}
            layout={{
              isOpen: isAssistantOpen,
              widthPixels: assistantWidthPixels,
              onWidthChange: setAssistantWidthPixels,
            }}
            onAgentRunFinished={() => {
              void refreshMonitorAfterAgentRun(selectedCase.caseId, monitorData);
            }}
            onCollapse={() => {
              setIsAssistantOpen(false);
            }}
          />
        )}
      </div>
    </div>
  );
}

async function loadPageData(): Promise<{
  loadedDemoState: DemoStateResponse;
  loadedHealthReport: ApplicationHealthReport;
  loadedDisputeCases: DisputeCase[];
}> {
  const [loadedDemoState, loadedHealthReport, loadedDisputeCases] = await Promise.all([
    DATA_SOURCE.getDemoState(),
    DATA_SOURCE.getApplicationHealthReport(),
    DATA_SOURCE.getDisputeCases(),
  ]);
  return { loadedDemoState, loadedHealthReport, loadedDisputeCases };
}

// "On" only when the scenario wants guardrails and a Bedrock guardrail is really configured.
function resolveGuardrailsState(
  areGuardrailsEnabled: boolean,
  healthReport: ApplicationHealthReport | null,
): GuardrailsState {
  if (!areGuardrailsEnabled) {
    return 'off';
  }
  return healthReport?.isGuardrailConfigured === true ? 'on' : 'not_set_up';
}
