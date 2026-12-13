import * as vscode from 'vscode';

import { DEFAULT_HOLIDAY_INDEX } from './holidays';
import {
  buildDetailsMessage,
  buildStatusBarText,
  buildTodayScheduleMessage,
  buildTooltipMarkdown,
  type DisplayOptions,
} from './presentation';
import {
  DEEPSEEK_PRICING_URL,
  DEFAULT_SCHEDULE_OPTIONS,
  getPricingSnapshot,
  type PricingSnapshot,
} from './schedule';
import { getSystemTimeZone, resolveTimeZone } from './timezoneSettings';

const CONFIG_SECTION = 'deepseekPricing';
const COMMAND_SHOW_MENU = 'deepseekPricing.showMenu';
const DEFAULT_INTERVAL_MS = 1000;
const MIN_INTERVAL_MS = 250;
const MAX_INTERVAL_MS = 60_000;
const STATUS_BAR_PRIORITY = 100;

const PEAK_FOREGROUND = new vscode.ThemeColor('statusBarItem.warningForeground');
const PEAK_BACKGROUND = new vscode.ThemeColor('statusBarItem.warningBackground');
const OFF_PEAK_FOREGROUND = new vscode.ThemeColor('charts.green');

type MenuAction = 'details' | 'schedule' | 'settings' | 'pricing';

interface MenuItem extends vscode.QuickPickItem {
  readonly action: MenuAction;
}

const MENU_ITEMS: readonly MenuItem[] = [
  { action: 'details', label: '$(info) Current pricing details' },
  { action: 'schedule', label: "$(calendar) Today's schedule" },
  { action: 'settings', label: '$(gear) Open extension settings' },
  { action: 'pricing', label: '$(link-external) Open official DeepSeek pricing' },
];

function readBooleanSetting(
  configuration: vscode.WorkspaceConfiguration,
  key: string,
  fallback: boolean,
): boolean {
  const value = configuration.get<unknown>(key);
  return typeof value === 'boolean' ? value : fallback;
}

function readUpdateInterval(configuration: vscode.WorkspaceConfiguration): number {
  const value = configuration.get<unknown>('updateInterval');
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_INTERVAL_MS;
  }
  return Math.min(MAX_INTERVAL_MS, Math.max(MIN_INTERVAL_MS, Math.round(value)));
}

class DeepSeekPricingController implements vscode.Disposable {
  private item: vscode.StatusBarItem | undefined;
  private timer: ReturnType<typeof setInterval> | undefined;
  private alignment: vscode.StatusBarAlignment | undefined;
  private display: DisplayOptions = { showIcon: true, showMultiplier: true };
  private readonly disposables: vscode.Disposable[] = [];
  private disposed = false;

  constructor() {
    this.disposables.push(
      vscode.commands.registerCommand(COMMAND_SHOW_MENU, () => {
        void this.showMenu();
      }),
      vscode.workspace.onDidChangeConfiguration((event) => {
        if (event.affectsConfiguration(CONFIG_SECTION)) {
          this.applyConfiguration();
        }
      }),
      vscode.window.onDidChangeWindowState((state) => {
        if (state.focused) {
          this.update();
        }
      }),
    );
    this.applyConfiguration();
  }

  private applyConfiguration(): void {
    if (this.disposed) {
      return;
    }
    const configuration = vscode.workspace.getConfiguration(CONFIG_SECTION);
    const enabled = readBooleanSetting(configuration, 'enabled', true);
    const position = configuration.get<string>('position') === 'left' ? 'left' : 'right';
    const intervalMs = readUpdateInterval(configuration);
    this.display = {
      showIcon: readBooleanSetting(configuration, 'showIcon', true),
      showMultiplier: readBooleanSetting(configuration, 'showMultiplier', true),
    };

    if (!enabled) {
      this.stopTimer();
      this.disposeItem();
      return;
    }

    this.restartTimer(intervalMs);

    const alignment =
      position === 'left' ? vscode.StatusBarAlignment.Left : vscode.StatusBarAlignment.Right;
    if (this.item === undefined || this.alignment !== alignment) {
      this.disposeItem();
      this.item = vscode.window.createStatusBarItem(alignment, STATUS_BAR_PRIORITY);
      this.item.name = 'DeepSeek Pricing';
      this.item.command = COMMAND_SHOW_MENU;
      this.alignment = alignment;
    }

    this.item.show();
    this.update();
  }

  private restartTimer(intervalMs: number): void {
    this.stopTimer();
    this.timer = setInterval(() => {
      this.update();
    }, intervalMs);
  }

  private stopTimer(): void {
    if (this.timer !== undefined) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
  }

  private currentWarnings(): string[] {
    const warnings: string[] = [];
    if (DEFAULT_HOLIDAY_INDEX.errors.length > 0) {
      warnings.push(
        `Holiday calendar data contains ${DEFAULT_HOLIDAY_INDEX.errors.length} error(s); some days may be classified incorrectly.`,
      );
    }
    return warnings;
  }

  private update(): void {
    if (this.item === undefined) {
      return;
    }

    const reference = new Date();
    const configuration = vscode.workspace.getConfiguration(CONFIG_SECTION);
    const zone = resolveTimeZone(configuration.get<unknown>('timeZone'), getSystemTimeZone());
    const warnings = this.currentWarnings();
    if (zone.warning !== null) {
      warnings.push(zone.warning);
    }

    let snapshot: PricingSnapshot;
    try {
      snapshot = getPricingSnapshot(reference, DEFAULT_SCHEDULE_OPTIONS);
    } catch (error) {
      this.item.text = '$(warning) DEEPSEEK — schedule error';
      this.item.tooltip = error instanceof Error ? error.message : String(error);
      this.item.color = PEAK_FOREGROUND;
      this.item.backgroundColor = PEAK_BACKGROUND;
      return;
    }

    this.item.text = buildStatusBarText(snapshot, this.display);
    const tooltip = new vscode.MarkdownString(
      buildTooltipMarkdown(reference, snapshot, zone.effective, warnings),
    );
    tooltip.supportThemeIcons = true;
    this.item.tooltip = tooltip;

    if (snapshot.period === 'peak') {
      this.item.color = PEAK_FOREGROUND;
      this.item.backgroundColor = PEAK_BACKGROUND;
    } else {
      this.item.color = OFF_PEAK_FOREGROUND;
      this.item.backgroundColor = undefined;
    }
  }

  private currentContext(): { reference: Date; snapshot: PricingSnapshot; zone: string; warnings: string[] } {
    const reference = new Date();
    const configuration = vscode.workspace.getConfiguration(CONFIG_SECTION);
    const zone = resolveTimeZone(configuration.get<unknown>('timeZone'), getSystemTimeZone());
    const warnings = this.currentWarnings();
    if (zone.warning !== null) {
      warnings.push(zone.warning);
    }
    return {
      reference,
      snapshot: getPricingSnapshot(reference, DEFAULT_SCHEDULE_OPTIONS),
      zone: zone.effective,
      warnings,
    };
  }

  private async showMenu(): Promise<void> {
    const selection = await vscode.window.showQuickPick(MENU_ITEMS, {
      title: 'DeepSeek Pricing Monitor',
      placeHolder: 'Choose an action',
    });
    if (selection === undefined) {
      return;
    }

    switch (selection.action) {
      case 'details': {
        const context = this.currentContext();
        await vscode.window.showInformationMessage(
          buildDetailsMessage(context.reference, context.snapshot, context.zone, context.warnings),
        );
        break;
      }
      case 'schedule': {
        const context = this.currentContext();
        await vscode.window.showInformationMessage(
          buildTodayScheduleMessage(
            context.reference,
            context.snapshot,
            context.zone,
            DEFAULT_SCHEDULE_OPTIONS,
            context.warnings,
          ),
        );
        break;
      }
      case 'settings':
        await vscode.commands.executeCommand(
          'workbench.action.openSettings',
          CONFIG_SECTION,
        );
        break;
      case 'pricing':
        await vscode.env.openExternal(vscode.Uri.parse(DEEPSEEK_PRICING_URL));
        break;
    }
  }

  private disposeItem(): void {
    this.item?.dispose();
    this.item = undefined;
    this.alignment = undefined;
  }

  dispose(): void {
    this.disposed = true;
    this.stopTimer();
    this.disposeItem();
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
    this.disposables.length = 0;
  }
}

let controller: DeepSeekPricingController | undefined;

export function activate(context: vscode.ExtensionContext): void {
  controller = new DeepSeekPricingController();
  context.subscriptions.push(controller);
}

export function deactivate(): void {
  controller?.dispose();
  controller = undefined;
}
