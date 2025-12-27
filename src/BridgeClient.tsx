import React, { useEffect, useState } from 'react';
import { FUNCTION_REGISTRY } from './services/registry';

const EXTENSION_URL_PLACEHOLDER = '___EXTENSION_URL_PLACEHOLDER___';

export const BridgeClient = () => {
    const [status, setStatus] = useState('Disconnected');
    const [log, setLog] = useState<string[]>([]);

    useEffect(() => {
        let ws: WebSocket | null = null;
        let reconnectTimeout: any = null;

        const connect = () => {
            ws = new WebSocket('ws://localhost:8999');

            ws.onopen = () => {
                setStatus('Connected to VS Code');
                setLog(prev => [...prev, 'Connected']);
            };

            ws.onmessage = async (event) => {
                try {
                    const message = JSON.parse(event.data);
                    // message structure: { command: 'executeScript', functionName: string, args: any[], requestId: string }

                    if (message.command === 'executeScript') {
                        setLog(prev => [...prev, `Executing ${message.functionName}`]);

                        const func = FUNCTION_REGISTRY[message.functionName];
                        if (func) {
                            // Process Args to replace placeholders
                            const processedArgs = message.args.map((arg: any) => {
                                if (typeof arg === 'string' && arg.includes(EXTENSION_URL_PLACEHOLDER)) {
                                    // If the arg IS the placeholder
                                    if (arg === EXTENSION_URL_PLACEHOLDER) {
                                        return chrome.runtime.getURL('');
                                    }
                                    // If it contains it (e.g. path)
                                    return arg.replace(EXTENSION_URL_PLACEHOLDER, chrome.runtime.getURL(''));
                                }
                                return arg;
                            });

                            // Execute in inspected window
                            chrome.scripting.executeScript({
                                target: { tabId: chrome.devtools.inspectedWindow.tabId },
                                world: 'MAIN',
                                args: processedArgs,
                                func: func as any,
                            }).then((injectionResults: any[]) => {
                                let result = null;

                                if (injectionResults && injectionResults[0] && injectionResults[0].result) {
                                    result = injectionResults[0].result;
                                    ws?.send(JSON.stringify({
                                        requestId: message.requestId,
                                        success: true,
                                        result: result
                                    }));
                                } else {
                                     ws?.send(JSON.stringify({
                                        requestId: message.requestId,
                                        success: true,
                                        result: null
                                    }));
                                }
                            }).catch((err: any) => {
                                ws?.send(JSON.stringify({
                                    requestId: message.requestId,
                                    success: false,
                                    error: err.message
                                }));
                            });

                        } else {
                            ws?.send(JSON.stringify({
                                requestId: message.requestId,
                                success: false,
                                error: `Function ${message.functionName} not found`
                            }));
                        }
                    }

                } catch (e: any) {
                    console.error(e);
                    setLog(prev => [...prev, `Error: ${e.message}`]);
                }
            };

            ws.onclose = () => {
                setStatus('Disconnected. Retrying in 5s...');
                reconnectTimeout = setTimeout(connect, 5000);
            };

            ws.onerror = (err) => {
                console.error('WS Error', err);
            };
        };

        connect();

        return () => {
            if (ws) {
                ws.close();
            }
            if (reconnectTimeout) {
                clearTimeout(reconnectTimeout);
            }
        };
    }, []);

    return (
        <div style={{ padding: 20, background: '#333', color: '#fff' }}>
            <h1>SP Editor Bridge</h1>
            <h3>Status: {status}</h3>
            <div style={{ maxHeight: 400, overflow: 'auto', border: '1px solid #555', padding: 10 }}>
                {log.map((l, i) => <div key={i}>{l}</div>)}
            </div>
        </div>
    );
};
