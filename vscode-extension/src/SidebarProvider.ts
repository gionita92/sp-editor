import * as vscode from 'vscode';
import { WSServer } from './ws-server';

export class SidebarProvider implements vscode.WebviewViewProvider {
  _view?: vscode.WebviewView;
  _doc?: vscode.TextDocument;

  constructor(private readonly _extensionUri: vscode.Uri, private wsServer: WSServer) {}

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken,
  ) {
    this._view = webviewView;

    webviewView.webview.options = {
      // Allow scripts in the webview
      enableScripts: true,
      localResourceRoots: [this._extensionUri],
    };

    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

    // Listen for messages from the UI and forward to WS
    webviewView.webview.onDidReceiveMessage(async (data) => {
      // Forward to Browser Extension via WebSocket
      this.wsServer.send(data);
    });

    // Listen for messages from WS and forward to UI
    this.wsServer.on('message', (message: string) => {
        // message is a buffer or string, likely string JSON
        try {
            const parsed = JSON.parse(message.toString());
            webviewView.webview.postMessage(parsed);
        } catch (e) {
            console.error('Failed to parse WS message', e);
        }
    });
  }

  public revive(panel: vscode.WebviewView) {
    this._view = panel;
  }

  private _getHtmlForWebview(webview: vscode.Webview) {
    // The React app will be built into media/
    // We expect a structure like: media/static/js/...
    // But since the React build has hashed filenames, we might need a manifest or a way to discover them.
    // For this MVP, we will assume a fixed build output or we need to read the asset-manifest.json.
    // Simpler: We will look for index.html logic or just inject the scripts if we know their names.

    // BUT, the React app's index.html expects to load chunks.
    // A common pattern is to just embed the React App's index.html content here, adjusting paths.

    // For now, I will use a placeholder that loads a specific known bundle name.
    // I'll configure the React build to output a predictable filename if possible, or I will use a simple script tag wrapper.

    // Let's assume we copy the `build` folder content to `media`
    // So `media/static/js/main.js` etc.

    // Actually, I can use `scriptUri` and `styleUri` pointing to the build artifacts.
    // I will write a simple placeholder here, and in the next steps when I configure the React build, I'll update this or ensure filenames match.

    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'static', 'js', 'main.js'));
    const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'static', 'css', 'main.css'));
    const nonce = getNonce();

    return `<!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link href="${styleUri}" rel="stylesheet">
        <title>SP Editor</title>
      </head>
      <body>
        <div id="root"></div>
        <script nonce="${nonce}">
            const vscode = acquireVsCodeApi();
            window.vscode = vscode;
        </script>
        <script nonce="${nonce}" src="${scriptUri}"></script>
      </body>
      </html>`;
  }
}

function getNonce() {
  let text = '';
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 32; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}
