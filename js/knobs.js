// Knobs - Parameter control management
class Knobs {
    constructor() {
        this.knobElements = [];
        this.valueElements = [];
        this.values = [0.5, 0.5, 0.5];
        this.onChangeCallback = null;
    }

    initialize() {
        // Get knob elements
        for (let i = 1; i <= 3; i++) {
            const knob = document.getElementById(`knob${i}`);
            const valueDisplay = document.getElementById(`knob${i}Value`);

            if (knob && valueDisplay) {
                this.knobElements.push(knob);
                this.valueElements.push(valueDisplay);

                // Set initial CSS custom property for styling
                knob.style.setProperty('--value', knob.value);

                // Add event listener
                knob.addEventListener('input', (e) => this.handleKnobChange(i - 1, e));
            }
        }

        return this;
    }

    handleKnobChange(index, event) {
        const rawValue = parseInt(event.target.value);
        const normalizedValue = rawValue / 100; // Convert 0-100 to 0-1

        // Update internal value
        this.values[index] = normalizedValue;

        // Update display
        this.valueElements[index].textContent = normalizedValue.toFixed(2);

        // Update CSS custom property for visual feedback
        event.target.style.setProperty('--value', rawValue);

        // Trigger callback
        if (this.onChangeCallback) {
            this.onChangeCallback(this.values);
        }
    }

    onChange(callback) {
        this.onChangeCallback = callback;
    }

    getValues() {
        return this.values;
    }

    setValue(index, value) {
        if (index < 0 || index >= this.knobElements.length) return;

        const rawValue = Math.round(value * 100);
        this.knobElements[index].value = rawValue;
        this.values[index] = value;
        this.valueElements[index].textContent = value.toFixed(2);
        this.knobElements[index].style.setProperty('--value', rawValue);
    }
}
