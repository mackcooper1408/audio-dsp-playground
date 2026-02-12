// Visualizer - Audio waveform and spectrum visualization
class Visualizer {
    constructor() {
        this.inputCanvas = null;
        this.outputCanvas = null;
        this.spectrumCanvas = null;
        this.inputCtx = null;
        this.outputCtx = null;
        this.spectrumCtx = null;
        this.inputAnalyser = null;
        this.outputAnalyser = null;
        this.animationId = null;
        this.isRunning = false;
    }

    initialize(inputAnalyser, outputAnalyser) {
        // Get canvas elements
        this.inputCanvas = document.getElementById('inputCanvas');
        this.outputCanvas = document.getElementById('outputCanvas');
        this.spectrumCanvas = document.getElementById('spectrumCanvas');

        if (!this.inputCanvas || !this.outputCanvas || !this.spectrumCanvas) {
            console.error('Canvas elements not found');
            return this;
        }

        // Get 2D contexts
        this.inputCtx = this.inputCanvas.getContext('2d');
        this.outputCtx = this.outputCanvas.getContext('2d');
        this.spectrumCtx = this.spectrumCanvas.getContext('2d');

        // Store analyser nodes
        this.inputAnalyser = inputAnalyser;
        this.outputAnalyser = outputAnalyser;

        return this;
    }

    start() {
        if (this.isRunning) return;
        this.isRunning = true;
        this.draw();
    }

    stop() {
        this.isRunning = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    draw() {
        if (!this.isRunning) return;

        // Draw visualizations
        this.drawWaveform(this.inputAnalyser, this.inputCtx, this.inputCanvas);
        this.drawWaveform(this.outputAnalyser, this.outputCtx, this.outputCanvas);
        this.drawSpectrum(this.outputAnalyser, this.spectrumCtx, this.spectrumCanvas);

        // Request next frame
        this.animationId = requestAnimationFrame(() => this.draw());
    }

    drawWaveform(analyser, ctx, canvas) {
        if (!analyser) return;

        const width = canvas.width;
        const height = canvas.height;
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        analyser.getByteTimeDomainData(dataArray);

        // Clear canvas
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, width, height);

        // Draw waveform
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#4a90e2';
        ctx.beginPath();

        const sliceWidth = width / bufferLength;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
            const v = dataArray[i] / 128.0;
            const y = v * height / 2;

            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }

            x += sliceWidth;
        }

        ctx.lineTo(width, height / 2);
        ctx.stroke();

        // Draw center line
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.stroke();
    }

    drawSpectrum(analyser, ctx, canvas) {
        if (!analyser) return;

        const width = canvas.width;
        const height = canvas.height;
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        analyser.getByteFrequencyData(dataArray);

        // Clear canvas
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, width, height);

        // Draw spectrum bars
        const barWidth = width / bufferLength * 2.5;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
            const barHeight = (dataArray[i] / 255) * height;

            // Create gradient for bars
            const gradient = ctx.createLinearGradient(0, height - barHeight, 0, height);
            gradient.addColorStop(0, '#4a90e2');
            gradient.addColorStop(0.5, '#357abd');
            gradient.addColorStop(1, '#2c5f96');

            ctx.fillStyle = gradient;
            ctx.fillRect(x, height - barHeight, barWidth, barHeight);

            x += barWidth + 1;
        }

        // Draw grid lines
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
            const y = (height / 4) * i;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }
    }
}
