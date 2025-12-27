import * as WebSocket from 'ws';
import * as vscode from 'vscode';
import { EventEmitter } from 'events';

export class WSServer extends EventEmitter {
  private wss: WebSocket.Server | undefined;
  private clients: WebSocket[] = [];

  constructor(private port: number = 8999) {
    super();
  }

  public start() {
    this.wss = new WebSocket.Server({ port: this.port });
    console.log(`WebSocket server started on port ${this.port}`);

    this.wss.on('connection', (ws: WebSocket) => {
      console.log('Client connected');
      this.clients.push(ws);
      vscode.window.showInformationMessage('SP Editor: Browser Extension Connected');

      ws.on('message', (message: string) => {
        console.log('Received:', message);
        // Forward message to listeners (The Webview)
        this.emit('message', message);
      });

      ws.on('close', () => {
        console.log('Client disconnected');
        this.clients = this.clients.filter(c => c !== ws);
        vscode.window.showWarningMessage('SP Editor: Browser Extension Disconnected');
      });

      ws.on('error', (err) => {
        console.error('WS Error', err);
      });
    });

    this.wss.on('error', (err) => {
      vscode.window.showErrorMessage(`SP Editor WS Error: ${err.message}`);
    });
  }

  public send(message: any) {
    const msgString = JSON.stringify(message);
    this.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(msgString);
      }
    });
  }

  public dispose() {
    this.wss?.close();
  }
}
