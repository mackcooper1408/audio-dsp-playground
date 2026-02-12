// DSP Processor - AudioWorklet for real-time audio processing
class DSPProcessor extends AudioWorkletProcessor {
    constructor() {
        super();
        this.userProcess = null;
        this.knobs = [0.5, 0.5, 0.5];
        this.bypass = false;
        this.sampleRate = 44100; // Will be updated

        // Listen for messages from main thread
        this.port.onmessage = (event) => {
            switch (event.data.type) {
                case 'code':
                    this.loadUserCode(event.data.code);
                    break;
                case 'knobs':
                    this.knobs = event.data.values;
                    break;
                case 'bypass':
                    this.bypass = event.data.value;
                    break;
            }
        };
    }

    loadUserCode(code) {
        try {
            // Create a function that executes user code and returns the process function
            // This allows global variables and helper functions to be defined outside process()
            // They will be captured in the closure and persist across calls
            const fullCode = `
                ${code}
                return process;
            `;

            // Execute the code and get the process function
            // Global variables/functions will be in the closure
            this.userProcess = new Function(fullCode)();

            // Send success message
            this.port.postMessage({ type: 'success', message: 'Code loaded successfully' });
        } catch (error) {
            this.userProcess = null;
            this.port.postMessage({ type: 'error', error: error.message });
        }
    }

    process(inputs, outputs, parameters) {
        const input = inputs[0];
        const output = outputs[0];

        // If no input or output, return
        if (!input || !output || input.length === 0 || output.length === 0) {
            return true;
        }

        // Process each channel
        for (let channel = 0; channel < output.length; channel++) {
            const inputChannel = input[channel];
            const outputChannel = output[channel];

            if (!inputChannel || !outputChannel) continue;

            // Process each sample
            for (let i = 0; i < outputChannel.length; i++) {
                try {
                    const inputSample = inputChannel[i] || 0;

                    // If bypass or no user code, pass through
                    if (this.bypass || !this.userProcess) {
                        outputChannel[i] = inputSample;
                    } else {
                        // Call user's process function
                        const processed = this.userProcess(
                            inputSample,
                            this.knobs[0],
                            this.knobs[1],
                            this.knobs[2]
                        );

                        // Safety: clamp output to prevent speaker damage
                        outputChannel[i] = Math.max(-1, Math.min(1, processed));
                    }
                } catch (error) {
                    // On error, output silence to prevent noise
                    outputChannel[i] = 0;

                    // Report error (only once to avoid spam)
                    if (i === 0 && channel === 0) {
                        this.port.postMessage({ type: 'runtime_error', error: error.message });
                    }
                }
            }
        }

        return true; // Keep processor alive
    }
}

registerProcessor('dsp-processor', DSPProcessor);
