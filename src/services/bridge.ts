// The Bridge Service abstracts communication between the UI and the Environment (Chrome vs VSCode)

export interface IBridge {
  executeScript<T>(functionName: string, args: any[]): Promise<T>;
}

export class ChromeBridge implements IBridge {
  private registry: { [key: string]: Function };

  constructor(registry: { [key: string]: Function }) {
    this.registry = registry;
  }

  async executeScript<T>(functionName: string, args: any[]): Promise<T> {
    const func = this.registry[functionName];
    if (!func) {
      throw new Error(`Function ${functionName} not found in registry`);
    }

    // Resolve chrome.runtime.getURL inside args if present
    // args might contain placeholders or we expect the caller to pass them?
    // In chrome-actions.ts, `chrome.runtime.getURL('')` is passed.
    // We should let the caller handle that if possible, but here we are in Chrome mode, so it works.

    return new Promise((resolve, reject) => {
        chrome.scripting.executeScript({
            target: { tabId: chrome.devtools.inspectedWindow.tabId },
            world: 'MAIN',
            args: args,
            func: func as any, // casting to any because of TS checks on func reference
        }).then((injectionResults: any[]) => {
            if (injectionResults && injectionResults[0] && injectionResults[0].result) {
                resolve(injectionResults[0].result);
            } else {
                // If it returns null/undefined or failed
                resolve(null as any);
            }
        }).catch(reject);
    });
  }
}

export class VsCodeBridge implements IBridge {
  private vscode: any;
  private pendingRequests: Map<string, { resolve: Function, reject: Function }>;

  constructor() {
    // @ts-ignore
    this.vscode = window.vscode; // Acquired in index.html
    this.pendingRequests = new Map();

    // Listen for responses
    window.addEventListener('message', event => {
        const message = event.data;
        if (message.requestId && this.pendingRequests.has(message.requestId)) {
            const { resolve, reject } = this.pendingRequests.get(message.requestId)!;
            if (message.success) {
                resolve(message.result);
            } else {
                reject(message.error || 'Unknown error from bridge');
            }
            this.pendingRequests.delete(message.requestId);
        }
    });
  }

  async executeScript<T>(functionName: string, args: any[]): Promise<T> {
    const requestId = Math.random().toString(36).substring(7);

    this.vscode.postMessage({
        command: 'executeScript',
        functionName,
        args,
        requestId
    });

    return new Promise((resolve, reject) => {
        this.pendingRequests.set(requestId, { resolve, reject });
        // Timeout?
        setTimeout(() => {
            if (this.pendingRequests.has(requestId)) {
                this.pendingRequests.delete(requestId);
                reject('Timeout waiting for bridge response');
            }
        }, 30000);
    });
  }
}

import { FUNCTION_REGISTRY } from './registry';

// Factory
export const getBridge = (): IBridge => {
    // Check if running in VS Code
    // @ts-ignore
    if (window.vscode) {
        return new VsCodeBridge();
    }
    return new ChromeBridge(FUNCTION_REGISTRY);
};

export const bridge = getBridge();
