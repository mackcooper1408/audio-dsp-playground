# Audio DSP Playground

A lightweight, browser-based Audio DSP experimentation tool for learning and exploring real-time audio processing with JavaScript.

![Audio DSP Playground](screenshot.png)

## Features

- 🎵 **Real-time Audio Processing** - Write JavaScript code to process audio samples in real-time
- 🎛️ **Interactive Parameters** - Three knobs for controlling your DSP algorithms
- 📊 **Visual Feedback** - Waveform and spectrum analyzer visualizations
- 🎹 **Built-in Synth** - Oscillator with multiple waveforms as audio source
- ⌨️ **Monaco Editor** - Full VSCode editor with syntax highlighting, IntelliSense, and VSCode keybindings
- 💾 **Save & Load** - Save your DSP snippets locally and auto-save your work
- 🎨 **Example Algorithms** - Pre-built examples including distortion, filters, and more
- 🚀 **Zero Build Step** - Just open `index.html` in a browser!

## Quick Start

**Important:** AudioWorklet requires files to be served over HTTP, not opened directly as files.

### Option 1: Using the start script (easiest)
```bash
cd audio-dsp-playground
./start.sh
```
Then open http://localhost:8080 in your browser.

### Option 2: Using Python's built-in server
```bash
cd audio-dsp-playground
python3 -m http.server 8080
```
Then open http://localhost:8080 in your browser.

### Option 3: Using any other HTTP server
Use any local HTTP server (Node's `http-server`, PHP's built-in server, etc.)

### Then:
1. **Click Play** to start the oscillator
2. **Edit the code** in the editor
3. **Click Run Code** (or press Cmd/Ctrl+Enter) to apply your changes
4. **Adjust the knobs** to hear parameter changes in real-time

## Browser Requirements

- Modern browser with Web Audio API and AudioWorklet support:
  - Chrome 66+
  - Firefox 76+
  - Safari 14.1+
  - Edge 79+

## How It Works

### The DSP Function

You write a `process()` function that processes audio sample-by-sample:

```javascript
function process(input, knob1, knob2, knob3) {
    // input: current audio sample (-1 to 1)
    // knob1, knob2, knob3: parameter values (0 to 1)

    // Your DSP code here
    const processed = input * knob1; // Example: volume control

    return processed; // Return processed sample (-1 to 1)
}
```

### Audio Flow

```
Oscillator → DSP Code → Visualizers → Speakers
             (Your process function)
```

The audio runs on a separate high-priority thread (AudioWorklet) for glitch-free performance.

## Example Algorithms

### 1. Distortion
```javascript
function process(input, knob1, knob2, knob3) {
    const gain = 1 + (knob1 * 20);
    return Math.tanh(input * gain);
}
```

### 2. Hard Clip
```javascript
function process(input, knob1, knob2, knob3) {
    const threshold = 0.1 + (knob1 * 0.9);
    return Math.max(-threshold, Math.min(threshold, input));
}
```

### 3. Bit Crusher
```javascript
function process(input, knob1, knob2, knob3) {
    const bits = 2 + Math.floor(knob1 * 14);
    const levels = Math.pow(2, bits);
    return Math.round(input * levels) / levels;
}
```

### 4. Simple Low-pass Filter
```javascript
let prev = 0;

function process(input, knob1, knob2, knob3) {
    const cutoff = 0.01 + (knob1 * 0.98);
    prev = prev + cutoff * (input - prev);
    return prev;
}
```

### 5. Ring Modulator (with global state)
```javascript
let phase = 0;

function process(input, knob1, knob2, knob3) {
    const modFreq = 50 + (knob1 * 500); // 50-550 Hz
    const mix = knob2;

    phase += (2 * Math.PI * modFreq) / 48000;
    if (phase > 2 * Math.PI) phase -= 2 * Math.PI;

    const modulator = Math.sin(phase);
    const wet = input * modulator;
    return input * (1 - mix) + wet * mix;
}
```

### 6. Echo / Delay (with buffer)
```javascript
const bufferSize = 48000; // 1 second
const buffer = new Float32Array(bufferSize);
let writePos = 0;

function process(input, knob1, knob2, knob3) {
    const delayTime = 0.1 + (knob1 * 0.9); // 0.1-1.0s
    const feedback = knob2 * 0.7;
    const mix = knob3;

    const delaySamples = Math.floor(delayTime * 48000);
    let readPos = writePos - delaySamples;
    if (readPos < 0) readPos += bufferSize;

    const delayed = buffer[readPos];
    buffer[writePos] = input + (delayed * feedback);
    writePos = (writePos + 1) % bufferSize;

    return input * (1 - mix) + delayed * mix;
}
```

## Tips & Tricks

### Keyboard Shortcuts (VSCode-style!)
- **Cmd/Ctrl+Enter** - Run code
- **Cmd/Ctrl+S** - Run code (save & execute)
- **Shift+Enter** - Run code
- **All VSCode editing shortcuts** - Multi-cursor, find/replace, etc.

### Monaco Editor Features ⌨️
The editor is powered by Monaco (VSCode's editor), giving you professional IDE features:
- **Syntax Highlighting** - Full JavaScript syntax coloring
- **IntelliSense** - Auto-completion for DSP context (`input`, `knob1`, `knob2`, `knob3`)
- **Error Detection** - Real-time syntax error highlighting
- **Multi-cursor Editing** - Alt+Click or Cmd/Ctrl+Alt+↑/↓
- **Find & Replace** - Cmd/Ctrl+F to find, Cmd/Ctrl+H to replace
- **Code Folding** - Collapse functions and blocks
- **Bracket Matching** - Colorized matching brackets
- **Line Numbers** - Easy navigation
- **All VSCode Keybindings** - Works just like VSCode!

### Save & Load Your Work 💾
Never lose your creations! Your code is automatically saved and you can create named snippets:

**Auto-save:**
- Your code is automatically saved every time you run it
- Refresh the page and you'll be asked if you want to restore your last session
- Never lose work due to accidental page close!

**Save snippets:**
1. Click the **💾 Save** button
2. Give your snippet a name (e.g., "Epic Distortion")
3. Access it anytime from the **My Saved Snippets** dropdown

**Manage snippets:**
- **Load**: Select from the "My Saved Snippets" dropdown
- **Delete**: Click the 🗑️ button to delete saved snippets
- **Storage**: All snippets are saved locally in your browser (localStorage)

### Parameter Ranges
- All knobs output values from 0 to 1
- Scale them to your needs (e.g., `knob1 * 100` for 0-100 range)

### Global Variables & Helper Functions ✨
You can define variables and helper functions outside `process()`! They persist across calls and are captured in a closure:

**State variables:**
```javascript
let phase = 0;
let buffer = new Float32Array(48000);

function process(input, knob1, knob2, knob3) {
    phase += 0.01;
    // phase persists between calls!
    return input * Math.sin(phase);
}
```

**Helper functions:**
```javascript
// Define helper functions outside process()
function distort(signal, amount) {
    return Math.tanh(signal * amount);
}

function filter(input, cutoff) {
    // ... filter implementation
    return filtered;
}

function process(input, knob1, knob2, knob3) {
    const distorted = distort(input, knob1 * 10);
    return filter(distorted, knob2);
}
```

**Constants:**
```javascript
const twoPi = Math.PI * 2;
const sampleRate = 48000;

function process(input, knob1, knob2, knob3) {
    // Use your constants
    return input;
}
```

### Safety
- Always return values between -1 and 1 to prevent speaker damage
- The engine automatically clamps outputs, but be careful!

### Performance
- The `process()` function is called for every audio sample (~48,000 times per second!)
- Keep it simple and efficient
- Avoid heavy operations like `console.log()` inside the function

## Architecture

### Technology Stack
- **Web Audio API** - Native browser audio processing
- **AudioWorklet** - Runs DSP on dedicated audio thread
- **AnalyserNode** - Provides FFT and waveform data
- **Canvas 2D** - Hardware-accelerated visualizations
- **Monaco Editor** - VSCode's editor with IntelliSense and syntax highlighting
- **Vanilla JavaScript** - Zero build step, instant load

### File Structure
```
audio-dsp-playground/
├── index.html              # Main page
├── css/
│   ├── style.css          # Main styles
│   └── knobs.css          # Knob styling
├── js/
│   ├── app.js             # Application initialization
│   ├── editor.js          # Code editor management
│   ├── audio-engine.js    # Web Audio setup
│   ├── dsp-processor.js   # AudioWorklet processor
│   ├── knobs.js           # Parameter controls
│   └── visualizer.js      # Visualization rendering
└── README.md              # This file
```

## Educational Use

This tool is perfect for:
- Learning DSP fundamentals
- Experimenting with audio effects
- Teaching signal processing concepts
- Prototyping audio algorithms
- Understanding how digital audio works

## Inspiration

Inspired by [Formula VST](https://github.com/soundspear/formula) - a VST plugin that lets you write DSP code in a similar way.

## Future Enhancements

Possible additions:
- [ ] Save/load code snippets
- [ ] File upload for processing audio files
- [ ] MIDI input support
- [ ] More complex synth (ADSR envelope, multiple oscillators)
- [ ] Advanced filters (biquad, state-variable)
- [ ] Delay lines for echo/reverb
- [ ] Export processed audio
- [ ] Mobile-optimized interface

## License

MIT License - Feel free to use, modify, and distribute!

## Contributing

Contributions are welcome! Feel free to:
- Add new example algorithms
- Improve the UI/UX
- Add features
- Fix bugs
- Improve documentation

## Troubleshooting

### "Failed to initialize audio engine" error?
- **Most common cause:** You're opening the file directly (file:// protocol)
- **Solution:** Use a local HTTP server (see Quick Start section above)
- AudioWorklet requires HTTP/HTTPS protocol for security reasons

### No audio output?
- Check that audio is enabled in your browser
- Try clicking on the page before pressing Play (browser autoplay policies)
- Check your system volume

### Code not running?
- Check the error display below the editor
- Make sure you have a `process()` function defined
- Verify your function returns a number

### Performance issues?
- Close other browser tabs
- Avoid complex operations in the `process()` function
- Try a simpler waveform (sine instead of square)

## Contact

Questions? Issues? Suggestions? Feel free to open an issue on GitHub!

---

**Happy DSP experimentation!** 🎵
