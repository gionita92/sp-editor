#!/bin/bash

# Build the React app
npm run build

# Ensure VS Code media directory exists
mkdir -p vscode-extension/media/static/js
mkdir -p vscode-extension/media/static/css

# Copy build artifacts to VS Code extension media
# We rename them to main.js and main.css to simplify the SidebarProvider logic
cp build/static/js/main.*.js vscode-extension/media/static/js/main.js
cp build/static/css/main.*.css vscode-extension/media/static/css/main.css

echo "React app built and copied to VS Code extension."
