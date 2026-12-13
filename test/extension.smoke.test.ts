import { strict as assert } from 'node:assert';
import { after, test } from 'node:test';

/**
 * Activation smoke test. It substitutes a minimal `vscode` module stub so the
 * real `extension.ts` code runs without an Extension Host. It does not replace
 * a manual check inside VS Code.
 */

interface FakeDisposable {
  dispose(): void;
}

interface FakeConfiguration {
  get(key: string): unknown;
}

class FakeMarkdownString {
  public supportThemeIcons = false;
  constructor(public value = '') {}
}

class FakeThemeColor {
  constructor(public readonly id: string) {}
}

interface FakeStatusBarItem extends FakeDisposable {
  text: string;
  tooltip: unknown;
  color: unknown;
  backgroundColor: unknown;
  command: string | undefined;
  name: string | undefined;
  visible: boolean;
  disposed: boolean;
  readonly alignment: number;
  show(): void;
  hide(): void;
}

const configurationValues: Record<string, unknown> = {};
let quickPickResponse: unknown = undefined;
const informationMessages: string[] = [];
const createdItems: FakeStatusBarItem[] = [];
const registeredCommands = new Map<string, () => unknown>();
const stateListeners: Array<(state: { focused: boolean }) => void> = [];
const configListeners: Array<(event: { affectsConfiguration(section: string): boolean }) => void> = [];

function makeDisposable(onDispose?: () => void): FakeDisposable {
  return {
    dispose() {
      onDispose?.();
    },
  };
}

const fakeVscode = {
  ThemeColor: FakeThemeColor,
  MarkdownString: FakeMarkdownString,
  StatusBarAlignment: { Left: 1, Right: 2 },
  window: {
    createStatusBarItem(alignment: number): FakeStatusBarItem {
      const item: FakeStatusBarItem = {
        alignment,
        text: '',
        tooltip: undefined,
        color: undefined,
        backgroundColor: undefined,
        command: undefined,
        name: undefined,
        visible: false,
        disposed: false,
        show() {
          item.visible = true;
        },
        hide() {
          item.visible = false;
        },
        dispose() {
          item.disposed = true;
          item.visible = false;
        },
      };
      createdItems.push(item);
      return item;
    },
    onDidChangeWindowState(listener: (state: { focused: boolean }) => void): FakeDisposable {
      stateListeners.push(listener);
      return makeDisposable();
    },
    showQuickPick(): Promise<unknown> {
      return Promise.resolve(quickPickResponse);
    },
    showInformationMessage(message: string): Promise<undefined> {
      informationMessages.push(message);
      return Promise.resolve(undefined);
    },
  },
  workspace: {
    getConfiguration(): FakeConfiguration {
      return {
        get(key: string): unknown {
          return configurationValues[key];
        },
      };
    },
    onDidChangeConfiguration(
      listener: (event: { affectsConfiguration(section: string): boolean }) => void,
    ): FakeDisposable {
      configListeners.push(listener);
      return makeDisposable();
    },
  },
  commands: {
    registerCommand(name: string, callback: () => unknown): FakeDisposable {
      registeredCommands.set(name, callback);
      return makeDisposable(() => {
        registeredCommands.delete(name);
      });
    },
    executeCommand(): Promise<undefined> {
      return Promise.resolve(undefined);
    },
  },
  env: {
    openExternal(): Promise<boolean> {
      return Promise.resolve(true);
    },
  },
  Uri: {
    parse(value: string): { value: string } {
      return { value };
    },
  },
};

const moduleLoader = require('node:module') as {
  _load: (request: string, parent: unknown, isMain: boolean) => unknown;
};

const originalLoad = moduleLoader._load;
moduleLoader._load = function patchedLoad(
  request: string,
  parent: unknown,
  isMain: boolean,
): unknown {
  if (request === 'vscode') {
    return fakeVscode;
  }
  return originalLoad.call(moduleLoader, request, parent, isMain);
};

const extension = require('../src/extension') as {
  activate(context: unknown): void;
  deactivate(): void;
};

after(() => {
  extension.deactivate();
  moduleLoader._load = originalLoad;
});

function latestItem(): FakeStatusBarItem {
  const item = createdItems.at(-1);
  assert.ok(item, 'no status bar item was created');
  return item;
}

function tooltipText(item: FakeStatusBarItem): string {
  assert.ok(item.tooltip instanceof FakeMarkdownString);
  return (item.tooltip as FakeMarkdownString).value;
}

function fireConfigurationChange(): void {
  for (const listener of configListeners) {
    listener({ affectsConfiguration: (section) => section === 'deepseekPricing' });
  }
}

test('activation creates a visible status bar item with a countdown', () => {
  extension.activate({ subscriptions: [] });
  const item = latestItem();
  assert.equal(item.visible, true);
  assert.equal(item.alignment, fakeVscode.StatusBarAlignment.Right);
  assert.equal(item.command, 'deepseekPricing.showMenu');
  assert.match(item.text, /DEEPSEEK (PEAK|OFF-PEAK)/);
  assert.match(item.text, / in \d{2}:\d{2}:\d{2}/);
  assert.match(tooltipText(item), /DeepSeek API/);
  assert.ok(registeredCommands.has('deepseekPricing.showMenu'));
});

test('configuration change: disabling hides the item', () => {
  configurationValues.enabled = false;
  fireConfigurationChange();
  assert.equal(latestItem().disposed, true);
});

test('configuration change: re-enable and left position', () => {
  configurationValues.enabled = true;
  configurationValues.position = 'left';
  fireConfigurationChange();
  const item = latestItem();
  assert.equal(item.alignment, fakeVscode.StatusBarAlignment.Left);
  assert.equal(item.visible, true);
});

test('invalid refresh interval is clamped without errors', () => {
  configurationValues.updateInterval = Number.NaN;
  fireConfigurationChange();
  configurationValues.updateInterval = 1;
  fireConfigurationChange();
  configurationValues.updateInterval = 999_999;
  fireConfigurationChange();
  assert.equal(latestItem().visible, true);
});

test('configured time zone is used in the tooltip', () => {
  configurationValues.timeZone = 'Asia/Tokyo';
  fireConfigurationChange();
  const item = latestItem();
  assert.match(tooltipText(item), /Asia\/Tokyo/);
  assert.match(tooltipText(item), /UTC\+09:00/);
});

test('invalid time zone falls back with a tooltip warning', () => {
  configurationValues.timeZone = 'Mars/Olympus';
  fireConfigurationChange();
  const tooltip = tooltipText(latestItem());
  assert.match(tooltip, /Unknown time zone "Mars\/Olympus"/);
  assert.match(tooltip, /using the system time zone/);
});

test('Quick Pick: selecting details shows the pricing message', async () => {
  quickPickResponse = { action: 'details', label: '$(info) Current pricing details' };
  const command = registeredCommands.get('deepseekPricing.showMenu');
  assert.ok(command);
  command();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.ok(informationMessages.some((message) => message.includes('DeepSeek pricing:')));
  quickPickResponse = undefined;
});

test('window focus restoration refreshes the counter', () => {
  configurationValues.timeZone = 'system';
  fireConfigurationChange();
  const item = latestItem();
  item.text = 'stale state';
  for (const listener of stateListeners) {
    listener({ focused: true });
  }
  assert.match(item.text, /DEEPSEEK/);
});

test('deactivation releases resources and removes the command', () => {
  extension.deactivate();
  assert.equal(latestItem().disposed, true);
  assert.equal(registeredCommands.has('deepseekPricing.showMenu'), false);
});
