import * as vscode from 'vscode';
import { SidebarProvider } from './SidebarProvider';
import { WSServer } from './ws-server';

export function activate(context: vscode.ExtensionContext) {
  console.log('SP Editor VS Code is now active!');

  const wsServer = new WSServer(8999);
  wsServer.start();

  const sidebarProvider = new SidebarProvider(context.extensionUri, wsServer);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      "sp-editor-view",
      sidebarProvider
    )
  );

  context.subscriptions.push(wsServer); // Disposable
}

export function deactivate() {}
