// Audio Engine - Manages Web Audio API setup and audio graph
class AudioEngine {
    constructor() {
        this.audioContext = null;
        this.oscillator = null;
        this.gainNode = null;
        this.dspNode = null;
        this.inputAnalyser = null;
        this.outputAnalyser = null;
        this.isPlaying = false;
        this.frequency = 440;
        this.waveform = 'sine';
    }

    async initialize() {
        // Create AudioContext
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();

        // Load AudioWorklet processor
        try {
            await this.audioContext.audioWorklet.addModule('js/dsp-processor.js');
            console.log('AudioWorklet processor loaded successfully');
        } catch (error) {
            console.error('Failed to load AudioWorklet processor:', error);
            throw error;
        }

        // Create audio nodes
        this.createAudioGraph();

        return this;
    }

    createAudioGraph() {
        // Create oscillator (will be recreated each time we play)
        // Oscillators are one-shot, so we create them on play

        // Create gain node for volume control
        this.gainNode = this.audioContext.createGain();
        this.gainNode.gain.value = 0.3; // Reduced volume for safety

        // Create DSP processor node
        this.dspNode = new AudioWorkletNode(this.audioContext, 'dsp-processor');

        // Create analyser nodes (one before DSP, one after)
        this.inputAnalyser = this.audioContext.createAnalyser();
        this.inputAnalyser.fftSize = 2048;
        this.inputAnalyser.smoothingTimeConstant = 0.8;

        this.outputAnalyser = this.audioContext.createAnalyser();
        this.outputAnalyser.fftSize = 2048;
        this.outputAnalyser.smoothingTimeConstant = 0.8;

        // Audio graph: Oscillator -> Gain -> InputAnalyser -> DSP -> OutputAnalyser -> Destination
        // Note: We'll connect the oscillator when we start playing
    }

    async play() {
        if (this.isPlaying) return;

        // Resume audio context if suspended (browser autoplay policy)
        if (this.audioContext.state === 'suspended') {
            await this.audioContext.resume();
        }

        // Create new oscillator (they're one-shot)
        this.oscillator = this.audioContext.createOscillator();
        this.oscillator.type = this.waveform;
        this.oscillator.frequency.value = this.frequency;

        // Connect the audio graph
        this.oscillator.connect(this.gainNode);
        this.gainNode.connect(this.inputAnalyser);
        this.inputAnalyser.connect(this.dspNode);
        this.dspNode.connect(this.outputAnalyser);
        this.outputAnalyser.connect(this.audioContext.destination);

        // Start oscillator
        this.oscillator.start();
        this.isPlaying = true;

        console.log('Audio started');
    }

    stop() {
        if (!this.isPlaying || !this.oscillator) return;

        // Stop oscillator
        this.oscillator.stop();
        this.oscillator.disconnect();
        this.oscillator = null;
        this.isPlaying = false;

        console.log('Audio stopped');
    }

    setFrequency(freq) {
        this.frequency = freq;
        if (this.oscillator && this.isPlaying) {
            this.oscillator.frequency.value = freq;
        }
    }

    setWaveform(waveform) {
        this.waveform = waveform;
        if (this.oscillator && this.isPlaying) {
            this.oscillator.type = waveform;
        }
    }

    loadDSPCode(code) {
        if (!this.dspNode) {
            console.error('DSP node not initialized');
            return;
        }

        // Send code to AudioWorklet processor
        this.dspNode.port.postMessage({
            type: 'code',
            code: code
        });

        // Listen for responses
        this.dspNode.port.onmessage = (event) => {
            if (event.data.type === 'error') {
                console.error('DSP Code Error:', event.data.error);
                this.onCodeError(event.data.error);
            } else if (event.data.type === 'runtime_error') {
                console.error('DSP Runtime Error:', event.data.error);
                this.onRuntimeError(event.data.error);
            } else if (event.data.type === 'success') {
                console.log('DSP code loaded successfully');
                this.onCodeSuccess();
            }
        };
    }

    updateKnobs(knobValues) {
        if (!this.dspNode) return;

        this.dspNode.port.postMessage({
            type: 'knobs',
            values: knobValues
        });
    }

    // Callback functions (to be overridden by app)
    onCodeError(error) {
        console.error('Code error:', error);
    }

    onRuntimeError(error) {
        console.error('Runtime error:', error);
    }

    onCodeSuccess() {
        console.log('Code loaded successfully');
    }

    // Get analyser nodes for visualization
    getAnalysers() {
        return {
            input: this.inputAnalyser,
            output: this.outputAnalyser
        };
    }
}
