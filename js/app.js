// Main Application - Initializes and coordinates all components
class App {
    constructor() {
        this.audioEngine = null;
        this.editor = null;
        this.knobs = null;
        this.visualizer = null;
        this.snippetManager = null;
    }

    async initialize() {
        console.log('Initializing Audio DSP Playground...');

        try {
            // Initialize audio engine
            this.audioEngine = new AudioEngine();
            await this.audioEngine.initialize();

            // Initialize editor
            this.editor = new Editor();
            this.editor.initialize();

            // Initialize snippet manager
            this.snippetManager = new SnippetManager();
            this.snippetManager.initialize();

            // Connect snippet manager to editor
            this.snippetManager.setGetCurrentCode(() => this.editor.getCode());
            this.snippetManager.onLoad((code) => {
                this.editor.setCode(code);
                this.runCode();
            });

            // Load auto-saved code if available
            if (this.snippetManager.hasAutoSave()) {
                const autoSaved = this.snippetManager.loadAutoSave();
                if (autoSaved && confirm('Load your last session?')) {
                    this.editor.setCode(autoSaved);
                }
            }

            // Initialize knobs
            this.knobs = new Knobs();
            this.knobs.initialize();

            // Initialize visualizer
            const analysers = this.audioEngine.getAnalysers();
            this.visualizer = new Visualizer();
            this.visualizer.initialize(analysers.input, analysers.output);

            // Set up event handlers
            this.setupEventHandlers();

            // Load default code
            this.runCode();

            console.log('Initialization complete!');
        } catch (error) {
            console.error('Initialization failed:', error);
            alert('Failed to initialize audio engine. Please make sure your browser supports Web Audio API.');
        }
    }

    setupEventHandlers() {
        // Play button
        const playButton = document.getElementById('playButton');
        playButton.addEventListener('click', () => this.handlePlay());

        // Stop button
        const stopButton = document.getElementById('stopButton');
        stopButton.addEventListener('click', () => this.handleStop());

        // Run button
        const runButton = document.getElementById('runButton');
        runButton.addEventListener('click', () => this.runCode());

        // Editor run callback
        this.editor.onRun(() => this.runCode());

        // Waveform selector
        const waveformSelect = document.getElementById('waveformSelect');
        waveformSelect.addEventListener('change', (e) => {
            this.audioEngine.setWaveform(e.target.value);
        });

        // Frequency input
        const frequencyInput = document.getElementById('frequencyInput');
        frequencyInput.addEventListener('input', (e) => {
            const freq = parseFloat(e.target.value);
            if (!isNaN(freq) && freq > 0) {
                this.audioEngine.setFrequency(freq);
            }
        });

        // Knobs change handler
        this.knobs.onChange((values) => {
            this.audioEngine.updateKnobs(values);
        });

        // Audio engine callbacks
        this.audioEngine.onCodeError = (error) => {
            this.editor.showError(error);
        };

        this.audioEngine.onRuntimeError = (error) => {
            console.error('Runtime error:', error);
        };

        this.audioEngine.onCodeSuccess = () => {
            this.editor.clearError();
        };

        // Example selector
        this.setupExampleSelector();
    }

    async handlePlay() {
        const playButton = document.getElementById('playButton');
        const stopButton = document.getElementById('stopButton');

        try {
            await this.audioEngine.play();
            playButton.disabled = true;
            stopButton.disabled = false;

            // Start visualizer
            this.visualizer.start();
        } catch (error) {
            console.error('Failed to start audio:', error);
            alert('Failed to start audio. Please check your browser permissions.');
        }
    }

    handleStop() {
        const playButton = document.getElementById('playButton');
        const stopButton = document.getElementById('stopButton');

        this.audioEngine.stop();
        playButton.disabled = false;
        stopButton.disabled = true;

        // Stop visualizer
        this.visualizer.stop();
    }

    runCode() {
        const code = this.editor.getCode();
        this.audioEngine.loadDSPCode(code);

        // Auto-save current code
        if (this.snippetManager) {
            this.snippetManager.autoSave(code);
        }
    }

    setupExampleSelector() {
        const selector = document.getElementById('exampleSelector');

        // Define examples
        const examples = {
            'distortion': {
                name: 'Distortion',
                code: `// Distortion effect
function process(input, knob1, knob2, knob3) {
    const gain = 1 + (knob1 * 20); // 1x to 21x gain
    return Math.tanh(input * gain);
}`
            },
            'hardclip': {
                name: 'Hard Clip',
                code: `// Hard clipping
function process(input, knob1, knob2, knob3) {
    const threshold = 0.1 + (knob1 * 0.9); // 0.1 to 1.0
    return Math.max(-threshold, Math.min(threshold, input));
}`
            },
            'bitcrusher': {
                name: 'Bit Crusher',
                code: `// Bit crusher effect
function process(input, knob1, knob2, knob3) {
    const bits = 2 + Math.floor(knob1 * 14); // 2 to 16 bits
    const levels = Math.pow(2, bits);
    return Math.round(input * levels) / levels;
}`
            },
            'tremolo': {
                name: 'Tremolo',
                code: `// Tremolo effect
let phase = 0;
const rate = 5; // Hz

function process(input, knob1, knob2, knob3) {
    const depth = knob1; // 0 to 1
    const modulator = 1 - (depth * 0.5 * (1 + Math.sin(phase)));

    phase += (2 * Math.PI * rate) / 48000; // Assuming 48kHz
    if (phase > 2 * Math.PI) phase -= 2 * Math.PI;

    return input * modulator;
}`
            },
            'filter': {
                name: 'Simple Low-pass Filter',
                code: `// One-pole low-pass filter
let prev = 0;

function process(input, knob1, knob2, knob3) {
    const cutoff = 0.01 + (knob1 * 0.98); // 0.01 to 0.99
    prev = prev + cutoff * (input - prev);
    return prev;
}`
            },
            'ringmod': {
                name: 'Ring Modulator',
                code: `// Ring modulator with global phase
let phase = 0;

function process(input, knob1, knob2, knob3) {
    // Modulator frequency controlled by knob1
    const modFreq = 50 + (knob1 * 500); // 50-550 Hz
    const mix = knob2; // Dry/wet mix

    // Generate modulator signal
    phase += (2 * Math.PI * modFreq) / 48000;
    if (phase > 2 * Math.PI) phase -= 2 * Math.PI;

    const modulator = Math.sin(phase);

    // Ring modulation
    const wet = input * modulator;
    return input * (1 - mix) + wet * mix;
}`
            },
            'echo': {
                name: 'Echo / Delay',
                code: `// Simple echo using circular buffer
const bufferSize = 48000; // 1 second at 48kHz
const buffer = new Float32Array(bufferSize);
let writePos = 0;

function process(input, knob1, knob2, knob3) {
    // Delay time controlled by knob1
    const delayTime = 0.1 + (knob1 * 0.9); // 0.1-1.0 seconds
    const feedback = knob2 * 0.7; // 0-70% feedback
    const mix = knob3; // Dry/wet mix

    // Calculate read position
    const delaySamples = Math.floor(delayTime * 48000);
    let readPos = writePos - delaySamples;
    if (readPos < 0) readPos += bufferSize;

    // Read delayed sample
    const delayed = buffer[readPos];

    // Write to buffer (input + feedback)
    buffer[writePos] = input + (delayed * feedback);

    // Move write position
    writePos = (writePos + 1) % bufferSize;

    // Mix dry and wet
    return input * (1 - mix) + delayed * mix;
}`
            },
            'autowah': {
                name: 'Auto-Wah (Advanced)',
                code: `// Auto-wah using envelope follower and filter
// Global state variables
let envFollower = 0;
let lp1 = 0, lp2 = 0;
let bp1 = 0, bp2 = 0;

// Helper: envelope follower
function followEnvelope(input, current) {
    const rectified = Math.abs(input);
    const attack = 0.01;
    const release = 0.001;
    if (rectified > current) {
        return current + attack * (rectified - current);
    } else {
        return current + release * (rectified - current);
    }
}

// Helper: state variable filter
function svFilter(input, cutoff, resonance) {
    const f = 2 * Math.sin(Math.PI * cutoff);
    const q = resonance;

    lp1 = lp1 + f * bp1;
    const hp = input - lp1 - q * bp1;
    bp1 = bp1 + f * hp;

    return bp1; // Return bandpass output
}

function process(input, knob1, knob2, knob3) {
    const sensitivity = knob1 * 10; // Envelope sensitivity
    const resonance = 1 + (knob2 * 9); // Filter resonance
    const range = knob3; // Frequency range

    // Follow input envelope
    envFollower = followEnvelope(input, envFollower);

    // Map envelope to filter cutoff (200Hz - 2kHz)
    const minFreq = 200;
    const maxFreq = 2000;
    const freq = minFreq + (envFollower * sensitivity * range * (maxFreq - minFreq));
    const cutoff = Math.min(0.45, freq / 48000);

    // Apply filter
    return svFilter(input, cutoff, resonance);
}`
            }
        };

        // Populate selector
        for (const [key, example] of Object.entries(examples)) {
            const option = document.createElement('option');
            option.value = key;
            option.textContent = example.name;
            selector.appendChild(option);
        }

        // Handle selection
        selector.addEventListener('change', (e) => {
            const selected = e.target.value;
            if (selected && examples[selected]) {
                this.editor.setCode(examples[selected].code);
                this.runCode();
            }
            // Reset selector
            setTimeout(() => {
                e.target.value = '';
            }, 100);
        });
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', async () => {
    const app = new App();
    await app.initialize();
});
