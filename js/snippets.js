// Snippets - Save and load code snippets using localStorage
class SnippetManager {
    constructor() {
        this.storageKey = 'dsp-snippets';
        this.autoSaveKey = 'dsp-autosave';
        this.onLoadCallback = null;
    }

    initialize() {
        this.setupUI();
        this.loadSnippetsList();
        return this;
    }

    setupUI() {
        // Save button handler
        const saveButton = document.getElementById('saveButton');
        if (saveButton) {
            saveButton.addEventListener('click', () => this.showSaveDialog());
        }

        // Saved snippets selector
        const snippetsSelector = document.getElementById('snippetsSelector');
        if (snippetsSelector) {
            snippetsSelector.addEventListener('change', (e) => {
                if (e.target.value) {
                    this.loadSnippet(e.target.value);
                    // Reset selector after a short delay
                    setTimeout(() => {
                        e.target.value = '';
                    }, 100);
                }
            });
        }

        // Delete button handler
        const deleteButton = document.getElementById('deleteButton');
        if (deleteButton) {
            deleteButton.addEventListener('click', () => this.showDeleteDialog());
        }

        // Save dialog handlers
        const saveDialogClose = document.getElementById('saveDialogClose');
        const saveDialogCancel = document.getElementById('saveDialogCancel');
        const saveDialogConfirm = document.getElementById('saveDialogConfirm');

        if (saveDialogClose) {
            saveDialogClose.addEventListener('click', () => this.closeSaveDialog());
        }
        if (saveDialogCancel) {
            saveDialogCancel.addEventListener('click', () => this.closeSaveDialog());
        }
        if (saveDialogConfirm) {
            saveDialogConfirm.addEventListener('click', () => this.saveSnippet());
        }

        // Enter key in save dialog
        const snippetNameInput = document.getElementById('snippetNameInput');
        if (snippetNameInput) {
            snippetNameInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.saveSnippet();
                }
            });
        }

        // Delete dialog handlers
        const deleteDialogClose = document.getElementById('deleteDialogClose');
        const deleteDialogCancel = document.getElementById('deleteDialogCancel');
        const deleteDialogConfirm = document.getElementById('deleteDialogConfirm');

        if (deleteDialogClose) {
            deleteDialogClose.addEventListener('click', () => this.closeDeleteDialog());
        }
        if (deleteDialogCancel) {
            deleteDialogCancel.addEventListener('click', () => this.closeDeleteDialog());
        }
        if (deleteDialogConfirm) {
            deleteDialogConfirm.addEventListener('click', () => this.deleteSelectedSnippet());
        }
    }

    showSaveDialog() {
        const dialog = document.getElementById('saveDialog');
        const input = document.getElementById('snippetNameInput');
        if (dialog && input) {
            dialog.style.display = 'flex';
            input.value = '';
            input.focus();
        }
    }

    closeSaveDialog() {
        const dialog = document.getElementById('saveDialog');
        if (dialog) {
            dialog.style.display = 'none';
        }
    }

    showDeleteDialog() {
        const snippets = this.getSnippets();
        if (Object.keys(snippets).length === 0) {
            alert('No saved snippets to delete!');
            return;
        }

        const dialog = document.getElementById('deleteDialog');
        const select = document.getElementById('deleteSnippetSelect');

        if (dialog && select) {
            // Populate delete select
            select.innerHTML = '<option value="">Select snippet to delete...</option>';
            for (const [name, data] of Object.entries(snippets)) {
                const option = document.createElement('option');
                option.value = name;
                option.textContent = name;
                select.appendChild(option);
            }

            dialog.style.display = 'flex';
        }
    }

    closeDeleteDialog() {
        const dialog = document.getElementById('deleteDialog');
        if (dialog) {
            dialog.style.display = 'none';
        }
    }

    saveSnippet() {
        const input = document.getElementById('snippetNameInput');
        const name = input.value.trim();

        if (!name) {
            alert('Please enter a name for your snippet!');
            return;
        }

        // Get current code from editor (via callback)
        if (!this.getCurrentCode) {
            console.error('getCurrentCode callback not set');
            return;
        }

        const code = this.getCurrentCode();
        const snippets = this.getSnippets();

        // Check if name already exists
        if (snippets[name]) {
            if (!confirm(`Snippet "${name}" already exists. Overwrite?`)) {
                return;
            }
        }

        // Save snippet
        snippets[name] = {
            code: code,
            timestamp: Date.now()
        };

        this.saveSnippets(snippets);
        this.loadSnippetsList();
        this.closeSaveDialog();

        // Show success message
        this.showMessage(`Saved "${name}"!`);
    }

    deleteSelectedSnippet() {
        const select = document.getElementById('deleteSnippetSelect');
        const name = select.value;

        if (!name) {
            alert('Please select a snippet to delete!');
            return;
        }

        if (!confirm(`Delete snippet "${name}"?`)) {
            return;
        }

        const snippets = this.getSnippets();
        delete snippets[name];
        this.saveSnippets(snippets);
        this.loadSnippetsList();
        this.closeDeleteDialog();

        this.showMessage(`Deleted "${name}"`);
    }

    loadSnippet(name) {
        const snippets = this.getSnippets();
        const snippet = snippets[name];

        if (!snippet) {
            console.error('Snippet not found:', name);
            return;
        }

        // Load code via callback
        if (this.onLoadCallback) {
            this.onLoadCallback(snippet.code);
        }

        this.showMessage(`Loaded "${name}"`);
    }

    getSnippets() {
        const data = localStorage.getItem(this.storageKey);
        return data ? JSON.parse(data) : {};
    }

    saveSnippets(snippets) {
        localStorage.setItem(this.storageKey, JSON.stringify(snippets));
    }

    loadSnippetsList() {
        const selector = document.getElementById('snippetsSelector');
        if (!selector) return;

        const snippets = this.getSnippets();

        // Clear current options (except the first one)
        selector.innerHTML = '<option value="">My Saved Snippets...</option>';

        // Add snippets
        const sortedNames = Object.keys(snippets).sort();
        for (const name of sortedNames) {
            const option = document.createElement('option');
            option.value = name;
            option.textContent = name;
            selector.appendChild(option);
        }

        // Update count badge
        const count = sortedNames.length;
        if (count > 0) {
            selector.options[0].textContent = `My Saved Snippets (${count})...`;
        }
    }

    // Auto-save current code
    autoSave(code) {
        localStorage.setItem(this.autoSaveKey, code);
    }

    // Load auto-saved code
    loadAutoSave() {
        return localStorage.getItem(this.autoSaveKey);
    }

    // Check if there's auto-saved code
    hasAutoSave() {
        return localStorage.getItem(this.autoSaveKey) !== null;
    }

    // Clear auto-save
    clearAutoSave() {
        localStorage.removeItem(this.autoSaveKey);
    }

    // Callback setters
    onLoad(callback) {
        this.onLoadCallback = callback;
    }

    setGetCurrentCode(callback) {
        this.getCurrentCode = callback;
    }

    // Show temporary message
    showMessage(message) {
        const messageEl = document.getElementById('snippetMessage');
        if (messageEl) {
            messageEl.textContent = message;
            messageEl.classList.add('show');
            setTimeout(() => {
                messageEl.classList.remove('show');
            }, 2000);
        }
    }

    // Export snippet to file
    exportSnippet(name) {
        const snippets = this.getSnippets();
        const snippet = snippets[name];

        if (!snippet) return;

        const blob = new Blob([snippet.code], { type: 'text/javascript' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${name}.js`;
        a.click();
        URL.revokeObjectURL(url);
    }

    // Import snippet from file
    importSnippet(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const code = e.target.result;
            const name = file.name.replace('.js', '');

            const snippets = this.getSnippets();
            snippets[name] = {
                code: code,
                timestamp: Date.now()
            };

            this.saveSnippets(snippets);
            this.loadSnippetsList();
            this.showMessage(`Imported "${name}"`);
        };
        reader.readAsText(file);
    }
}
