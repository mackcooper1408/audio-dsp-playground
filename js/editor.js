// Editor - Monaco Editor integration with VSCode features
class Editor {
    constructor() {
        this.editor = null;
        this.onRunCallback = null;
        this.defaultCode = `// You can define global variables and helper functions!
// They persist across process() calls.

let phase = 0;
const twoPi = Math.PI * 2;

// Helper function
function distort(signal, amount) {
    return Math.tanh(signal * amount);
}

// Main DSP function called for each audio sample
// input: current sample value (-1 to 1)
// knob1, knob2, knob3: parameter values (0 to 1)
function process(input, knob1, knob2, knob3) {
    // Example: distortion with subtle vibrato
    const distAmount = 1 + (knob1 * 10);
    const vibratoRate = knob2 * 8; // 0-8 Hz
    const vibratoDepth = knob3 * 0.02;

    // Apply vibrato using global phase variable
    phase += (vibratoRate * twoPi) / 48000;
    if (phase > twoPi) phase -= twoPi;

    const vibrato = 1 + (Math.sin(phase) * vibratoDepth);

    // Use helper function
    return distort(input * vibrato, distAmount);
}`;
    }

    initialize() {
        // Wait for Monaco to be available
        if (typeof monaco === 'undefined') {
            console.error('Monaco editor not loaded');
            return this;
        }

        const editorContainer = document.getElementById('editor');
        if (!editorContainer) {
            console.error('Editor container not found');
            return this;
        }

        // Create Monaco editor instance
        this.editor = monaco.editor.create(editorContainer, {
            value: this.defaultCode,
            language: 'javascript',
            theme: 'vs-dark',
            automaticLayout: true,
            fontSize: 14,
            lineNumbers: 'on',
            roundedSelection: false,
            scrollBeyondLastLine: false,
            minimap: {
                enabled: false
            },
            folding: true,
            glyphMargin: false,
            lineDecorationsWidth: 0,
            lineNumbersMinChars: 3,
            renderLineHighlight: 'all',
            scrollbar: {
                verticalScrollbarSize: 10,
                horizontalScrollbarSize: 10
            },
            suggestOnTriggerCharacters: true,
            quickSuggestions: true,
            wordBasedSuggestions: true,
            tabSize: 4,
            insertSpaces: true,
            bracketPairColorization: {
                enabled: true
            }
        });

        // Add VSCode-style keybindings
        this.setupKeybindings();

        // Add custom completion provider for DSP context
        this.setupAutocompletion();

        return this;
    }

    setupKeybindings() {
        // Cmd/Ctrl+Enter to run code
        this.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
            if (this.onRunCallback) {
                this.onRunCallback();
            }
        });

        // Cmd/Ctrl+S to run code (save & run)
        this.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
            if (this.onRunCallback) {
                this.onRunCallback();
            }
        });

        // Shift+Enter to run code
        this.editor.addCommand(monaco.KeyMod.Shift | monaco.KeyCode.Enter, () => {
            if (this.onRunCallback) {
                this.onRunCallback();
            }
        });
    }

    setupAutocompletion() {
        // Register custom completion provider for DSP context
        monaco.languages.registerCompletionItemProvider('javascript', {
            provideCompletionItems: (model, position) => {
                const suggestions = [
                    {
                        label: 'process',
                        kind: monaco.languages.CompletionItemKind.Function,
                        insertText: 'function process(input, knob1, knob2, knob3) {\n\t${1:return input;}\n}',
                        insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                        documentation: 'Main DSP processing function called for each audio sample'
                    },
                    {
                        label: 'input',
                        kind: monaco.languages.CompletionItemKind.Variable,
                        insertText: 'input',
                        documentation: 'Current audio sample value (-1 to 1)'
                    },
                    {
                        label: 'knob1',
                        kind: monaco.languages.CompletionItemKind.Variable,
                        insertText: 'knob1',
                        documentation: 'Parameter 1 value (0 to 1)'
                    },
                    {
                        label: 'knob2',
                        kind: monaco.languages.CompletionItemKind.Variable,
                        insertText: 'knob2',
                        documentation: 'Parameter 2 value (0 to 1)'
                    },
                    {
                        label: 'knob3',
                        kind: monaco.languages.CompletionItemKind.Variable,
                        insertText: 'knob3',
                        documentation: 'Parameter 3 value (0 to 1)'
                    },
                    {
                        label: 'Math.tanh',
                        kind: monaco.languages.CompletionItemKind.Function,
                        insertText: 'Math.tanh(${1:x})',
                        insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                        documentation: 'Hyperbolic tangent - great for soft clipping/distortion'
                    },
                    {
                        label: 'Math.sin',
                        kind: monaco.languages.CompletionItemKind.Function,
                        insertText: 'Math.sin(${1:x})',
                        insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                        documentation: 'Sine function - useful for oscillators and modulation'
                    }
                ];

                return { suggestions };
            }
        });
    }

    getCode() {
        return this.editor ? this.editor.getValue() : '';
    }

    setCode(code) {
        if (this.editor) {
            this.editor.setValue(code);
        }
    }

    onRun(callback) {
        this.onRunCallback = callback;
    }

    showError(error) {
        const errorDisplay = document.getElementById('errorDisplay');
        if (errorDisplay) {
            errorDisplay.textContent = `Error: ${error}`;
            errorDisplay.classList.add('show');
        }

        // Also show error in editor as a decoration
        if (this.editor) {
            const model = this.editor.getModel();
            monaco.editor.setModelMarkers(model, 'dsp', [{
                severity: monaco.MarkerSeverity.Error,
                message: error,
                startLineNumber: 1,
                startColumn: 1,
                endLineNumber: 1,
                endColumn: 1
            }]);
        }
    }

    clearError() {
        const errorDisplay = document.getElementById('errorDisplay');
        if (errorDisplay) {
            errorDisplay.textContent = '';
            errorDisplay.classList.remove('show');
        }

        // Clear error markers in editor
        if (this.editor) {
            const model = this.editor.getModel();
            monaco.editor.setModelMarkers(model, 'dsp', []);
        }
    }

    focus() {
        if (this.editor) {
            this.editor.focus();
        }
    }
}
