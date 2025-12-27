# SP Editor VS Code Architecture

This repository has been modified to support running SP Editor as a VS Code extension, communicating with a "Headless" Browser Extension via WebSockets.

## Architecture

1.  **VS Code Extension** (`vscode-extension/`):
    *   Acts as the UI Host (Webview) and Communication Server.
    *   Starts a WebSocket server on port `8999`.
    *   Serves the React Application inside a Webview.
    *   Forwards messages between the React App and the connected Browser Extension.

2.  **Browser Extension** (Headless Agent):
    *   The standard SP Editor extension, but when the user navigates to `#/bridge` (or opens the dedicated Bridge mode), it connects to `ws://localhost:8999`.
    *   It listens for commands from VS Code, executes them in the SharePoint page context (using `chrome.scripting`), and returns the results.

3.  **React Application** (`src/`):
    *   The core logic and UI.
    *   `src/services/bridge.ts`: Abstracts the execution environment.
        *   If running in Chrome (legacy): Executes directly via `chrome.devtools`.
        *   If running in VS Code: Sends commands to the WebSocket Bridge.

## How to Run

### 1. Setup
```bash
npm install
cd vscode-extension
npm install
cd ..
```

### 2. Build for VS Code
Run the build script to compile the React app and place it in the VS Code extension folder:
```bash
./scripts/build-vscode.sh
```

### 3. Run VS Code Extension
1.  Open the repository in VS Code.
2.  Go to `Run and Debug`.
3.  Select "Launch VS Code Extension".
4.  A new VS Code window opens. Open the "SP Editor" view in the Activity Bar.

### 4. Connect Browser
1.  Load the extension in Chrome/Edge (from the `build/` folder or `public/` if running dev server).
2.  Open Developer Tools (F12) on a SharePoint page.
3.  Select the "SharePoint" tab.
4.  Click "Connect to VS Code" (or navigate to `#/bridge` if the button is missing in your build).
    *   *Note: In the current POC, you might need to manually trigger the bridge mode via URL hash if the UI button is not prominent.*

## Development
*   **VS Code Side**: Edit `vscode-extension/src/`.
*   **React Side**: Edit `src/`. Run `./scripts/build-vscode.sh` to update the VS Code view.
