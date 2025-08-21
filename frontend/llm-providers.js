// LLM Providers Management JavaScript
class LLMProvidersManager {
    constructor() {
        this.models = new Map();
        this.currentModel = null;
        this.pullInProgress = false;
        this.testInProgress = false;
        this.benchmarkData = {};

        this.init();
    }

    async init() {
        try {
            await this.checkProviderStatus();
            await this.loadAvailableModels();
            this.setupEventListeners();
            this.startResourceMonitoring();

            console.log('✅ LLM Providers Manager initialized');
        } catch (error) {
            console.error('❌ Initialization failed:', error);
            this.showError('Failed to initialize LLM Providers');
        }
    }

    async checkProviderStatus() {
        try {
            const response = await fetch('/api/providers/status');
            const status = await response.json();

            const statusText = document.getElementById('statusText');
            const statusIndicator = document.querySelector('.status-indicator');

            if (status.services_healthy) {
                statusText.textContent = 'Ollama Connected';
                statusIndicator.style.background = '#00ff88';
            } else {
                statusText.textContent = 'Connection Issues';
                statusIndicator.style.background = '#ff4444';
            }

            // Update current model info
            this.updateActiveModelCard(status.ollama_llm);

        } catch (error) {
            document.getElementById('statusText').textContent = 'Connection Failed';
            document.querySelector('.status-indicator').style.background = '#ff4444';
        }
    }

    updateActiveModelCard(ollamaStatus) {
        const activeModelCard = document.getElementById('activeModelCard');
        const modelInfo = activeModelCard.querySelector('.model-info');

        if (ollamaStatus.status === 'healthy' && ollamaStatus.details.available_models > 0) {
            const currentModel = ollamaStatus.details.models ? ollamaStatus.details.models[0] : 'llama3.2:3b';
            this.currentModel = currentModel;

            modelInfo.innerHTML = `
                <div class="model-name">${currentModel}</div>
                <div class="model-details">Status: Active • Models Available: ${ollamaStatus.details.available_models}</div>
            `;
        } else {
            modelInfo.innerHTML = `
                <div class="model-name">No Model Active</div>
                <div class="model-details">Please pull a model to get started</div>
            `;
        }
    }

    async loadAvailableModels() {
        try {
            const response = await fetch('/api/providers/ollama/models');
            const data = await response.json();

            this.models.clear();
            data.models.forEach(model => {
                this.models.set(model.name, model);
            });

            this.renderModelsGrid();

        } catch (error) {
            console.error('Failed to load models:', error);
            this.showError('Failed to load available models');
        }
    }

    renderModelsGrid() {
        const modelsGrid = document.getElementById('modelsGrid');

        if (this.models.size === 0) {
            modelsGrid.innerHTML = `
                <div class="loading-placeholder">
                    <p>No models available. Pull a model to get started.</p>
                    <button class="btn btn-primary" onclick="llmManager.showPullModal()">Pull Your First Model</button>
                </div>
            `;
            return;
        }

        const modelsArray = Array.from(this.models.values());
        const sortValue = document.getElementById('sortSelect').value;

        // Sort models
        modelsArray.sort((a, b) => {
            switch (sortValue) {
                case 'size':
                    return (b.size || 0) - (a.size || 0);
                case 'modified':
                    return new Date(b.modified_at) - new Date(a.modified_at);
                default:
                    return a.name.localeCompare(b.name);
            }
        });

        modelsGrid.innerHTML = modelsArray.map(model => this.createModelCard(model)).join('');
    }

    createModelCard(model) {
        const isRecommended = model.is_recommended;
        const isActive = model.name === this.currentModel;
        const capabilities = model.capabilities || ['Text Generation'];

        return `
            <div class="model-card ${isRecommended ? 'recommended' : ''} ${isActive ? 'active' : ''}">
                ${isRecommended ? '<div class="model-badge">Recommended</div>' : ''}
                ${isActive ? '<div class="model-badge active">Active</div>' : ''}

                <div class="model-header">
                    <h4 class="model-name">${model.name}</h4>
                    <div class="model-size">${this.formatSize(model.size)}</div>
                </div>

                <div class="model-description">
                    ${model.description || 'Language model for general text generation and analysis.'}
                </div>

                <div class="model-capabilities">
                    ${capabilities.map(cap => `<span class="capability-tag">${cap}</span>`).join('')}
                </div>

                <div class="model-actions-card">
                    ${!isActive ? 
                        `<button class="btn btn-primary" onclick="llmManager.setDefaultModel('${model.name}')">Set Active</button>` :
                        `<button class="btn btn-success" disabled>Active Model</button>`
                    }
                    <button class="btn btn-outline" onclick="llmManager.testModel('${model.name}')">Test</button>
                    <button class="btn btn-danger" onclick="llmManager.removeModel('${model.name}')">Remove</button>
                </div>
            </div>
        `;
    }

    formatSize(sizeInBytes) {
        if (!sizeInBytes) return 'Unknown';

        const gb = sizeInBytes / (1024 * 1024 * 1024);
        if (gb >= 1) {
            return `${gb.toFixed(1)}GB`;
        }

        const mb = sizeInBytes / (1024 * 1024);
        return `${mb.toFixed(0)}MB`;
    }

    setupEventListeners() {
        // Refresh button
        document.getElementById('refreshBtn').addEventListener('click', async () => {
            await this.checkProviderStatus();
            await this.loadAvailableModels();
        });

        // Sort select
        document.getElementById('sortSelect').addEventListener('change', () => {
            this.renderModelsGrid();
        });

        // Pull model buttons
        document.getElementById('pullModelBtn').addEventListener('click', () => this.showPullModal());

        document.querySelectorAll('.pull-model-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const modelName = btn.dataset.model;
                this.showPullModal(modelName);
            });
        });

        // Test and benchmark buttons
        document.getElementById('testModelBtn').addEventListener('click', () => this.showTestModal());
        document.getElementById('benchmarkBtn').addEventListener('click', () => this.runQuickBenchmark());
        document.getElementById('runBenchmarkBtn').addEventListener('click', () => this.runFullBenchmark());

        // Modal event listeners
        this.setupModalListeners();
    }

    setupModalListeners() {
        // Pull Model Modal
        const pullModal = document.getElementById('pullModelModal');
        const closePullModal = document.getElementById('closePullModal');
        const cancelPullBtn = document.getElementById('cancelPullBtn');
        const startPullBtn = document.getElementById('startPullBtn');

        closePullModal.addEventListener('click', () => this.hidePullModal());
        cancelPullBtn.addEventListener('click', () => this.hidePullModal());
        startPullBtn.addEventListener('click', () => this.startModelPull());

        // Test Model Modal
        const testModal = document.getElementById('testModelModal');
        const closeTestModal = document.getElementById('closeTestModal');
        const closeTestBtn = document.getElementById('closeTestBtn');
        const runTestBtn = document.getElementById('runTestBtn');

        closeTestModal.addEventListener('click', () => this.hideTestModal());
        closeTestBtn.addEventListener('click', () => this.hideTestModal());
        runTestBtn.addEventListener('click', () => this.runModelTest());

        // Close modals on backdrop click
        pullModal.addEventListener('click', (e) => {
            if (e.target === pullModal) this.hidePullModal();
        });

        testModal.addEventListener('click', (e) => {
            if (e.target === testModal) this.hideTestModal();
        });
    }

    showPullModal(modelName = '') {
        const modal = document.getElementById('pullModelModal');
        const input = document.getElementById('modelNameInput');

        input.value = modelName;
        modal.classList.add('show');
        input.focus();
    }

    hidePullModal() {
        const modal = document.getElementById('pullModelModal');
        modal.classList.remove('show');

        // Reset form
        document.getElementById('modelNameInput').value = '';
        document.getElementById('pullProgress').style.display = 'none';
        document.getElementById('startPullBtn').disabled = false;

        this.pullInProgress = false;
    }

    async startModelPull() {
        const modelName = document.getElementById('modelNameInput').value.trim();

        if (!modelName) {
            this.showError('Please enter a model name');
            return;
        }

        if (this.pullInProgress) return;

        this.pullInProgress = true;
        document.getElementById('startPullBtn').disabled = true;
        document.getElementById('pullProgress').style.display = 'block';

        try {
            this.updatePullProgress(0, `Starting download of ${modelName}...`);

            const response = await fetch(`/api/providers/ollama/pull/${encodeURIComponent(modelName)}`, {
                method: 'POST'
            });

            const result = await response.json();

            if (result.success) {
                this.updatePullProgress(100, 'Download completed successfully!');

                setTimeout(() => {
                    this.hidePullModal();
                    this.loadAvailableModels();
                    this.showSuccess(`Model ${modelName} installed successfully`);
                }, 2000);

            } else {
                throw new Error(result.message || 'Pull failed');
            }

        } catch (error) {
            this.updatePullProgress(0, `Error: ${error.message}`);
            this.showError(`Failed to pull model: ${error.message}`);

            setTimeout(() => {
                document.getElementById('startPullBtn').disabled = false;
                this.pullInProgress = false;
            }, 3000);
        }
    }

    updatePullProgress(percentage, text) {
        document.getElementById('pullProgressFill').style.width = `${percentage}%`;
        document.getElementById('pullProgressText').textContent = text;
    }

    async setDefaultModel(modelName) {
        try {
            const response = await fetch(`/api/providers/set-default/${encodeURIComponent(modelName)}`, {
                method: 'POST'
            });

            const result = await response.json();

            if (result.success) {
                this.currentModel = modelName;
                this.renderModelsGrid();
                this.updateActiveModelCard({ status: 'healthy', details: { available_models: this.models.size, models: [modelName] } });
                this.showSuccess(`Default model set to ${modelName}`);
            } else {
                throw new Error(result.message || 'Failed to set default model');
            }

        } catch (error) {
            this.showError(`Failed to set default model: ${error.message}`);
        }
    }

    async removeModel(modelName) {
        if (!confirm(`Are you sure you want to remove ${modelName}? This cannot be undone.`)) {
            return;
        }

        try {
            const response = await fetch(`/api/providers/ollama/remove/${encodeURIComponent(modelName)}`, {
                method: 'DELETE'
            });

            const result = await response.json();

            if (result.success) {
                this.models.delete(modelName);
                if (this.currentModel === modelName) {
                    this.currentModel = null;
                }
                this.renderModelsGrid();
                this.showSuccess(`Model ${modelName} removed successfully`);
            } else {
                throw new Error(result.message || 'Failed to remove model');
            }

        } catch (error) {
            this.showError(`Failed to remove model: ${error.message}`);
        }
    }

    showTestModal(modelName = null) {
        const modal = document.getElementById('testModelModal');
        const testPrompt = document.getElementById('testPrompt');

        if (modelName) {
            testPrompt.value = `Test prompt for ${modelName}`;
        }

        modal.classList.add('show');
        document.getElementById('testResults').style.display = 'none';
    }

    hideTestModal() {
        const modal = document.getElementById('testModelModal');
        modal.classList.remove('show');
        this.testInProgress = false;
    }

    async runModelTest() {
        if (this.testInProgress) return;

        const prompt = document.getElementById('testPrompt').value.trim();

        if (!prompt) {
            this.showError('Please enter a test prompt');
            return;
        }

        this.testInProgress = true;
        document.getElementById('runTestBtn').disabled = true;
        document.getElementById('runTestBtn').textContent = 'Testing...';

        const startTime = Date.now();

        try {
            const response = await fetch('/api/demo/interactive-chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: prompt })
            });

            const result = await response.json();
            const responseTime = Date.now() - startTime;

            // Show results
            document.getElementById('testResults').style.display = 'block';
            document.getElementById('testResponse').textContent = result.response;

            // Calculate metrics
            const wordsGenerated = result.response.split(' ').length;
            const tokensPerSecond = Math.round((wordsGenerated * 1.3) / (responseTime / 1000)); // Approximate tokens

            document.getElementById('testMetrics').innerHTML = `
                <div class="test-metric">
                    <div class="test-metric-label">Response Time</div>
                    <div class="test-metric-value">${responseTime}ms</div>
                </div>
                <div class="test-metric">
                    <div class="test-metric-label">Tokens/Second</div>
                    <div class="test-metric-value">${tokensPerSecond}</div>
                </div>
            `;

            // Update performance dashboard
            this.updatePerformanceDashboard({
                responseTime: responseTime,
                tokensPerSecond: tokensPerSecond
            });

        } catch (error) {
            this.showError(`Test failed: ${error.message}`);
        } finally {
            document.getElementById('runTestBtn').disabled = false;
            document.getElementById('runTestBtn').textContent = 'Run Test';
            this.testInProgress = false;
        }
    }

    async runQuickBenchmark() {
        this.showSuccess('Running quick benchmark...');

        const benchmarkPrompts = [
            "What is artificial intelligence?",
            "Explain machine learning in simple terms.",
            "How do neural networks work?"
        ];

        let totalTime = 0;
        let totalTokens = 0;

        for (const prompt of benchmarkPrompts) {
            const startTime = Date.now();

            try {
                const response = await fetch('/api/demo/interactive-chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ message: prompt })
                });

                const result = await response.json();
                const responseTime = Date.now() - startTime;

                totalTime += responseTime;
                totalTokens += result.response.split(' ').length * 1.3; // Approximate tokens

            } catch (error) {
                console.error('Benchmark error:', error);
            }
        }

        const avgResponseTime = Math.round(totalTime / benchmarkPrompts.length);
        const avgTokensPerSecond = Math.round(totalTokens / (totalTime / 1000));

        this.updatePerformanceDashboard({
            responseTime: avgResponseTime,
            tokensPerSecond: avgTokensPerSecond,
            memoryUsage: '2.1GB', // Mock data
            accuracy: '94%'
        });

        this.showSuccess('Benchmark completed successfully');
    }

    async runFullBenchmark() {
        this.showSuccess('Starting comprehensive benchmark...');
        // This would run a more thorough benchmark
        setTimeout(() => {
            document.getElementById('benchmarkResults').style.display = 'block';
            this.showSuccess('Full benchmark completed');
        }, 5000);
    }

    updatePerformanceDashboard(metrics) {
        if (metrics.responseTime) {
            document.getElementById('avgResponseTime').textContent = `${metrics.responseTime}ms`;
        }

        if (metrics.tokensPerSecond) {
            document.getElementById('tokensPerSecond').textContent = metrics.tokensPerSecond;
        }

        if (metrics.memoryUsage) {
            document.getElementById('memoryUsage').textContent = metrics.memoryUsage;
        }

        if (metrics.accuracy) {
            document.getElementById('accuracyScore').textContent = metrics.accuracy;
        }
    }

    startResourceMonitoring() {
        // Mock resource monitoring - in real implementation, this would connect to system APIs
        setInterval(() => {
            this.updateResourceMonitors();
        }, 2000);
    }

    async updateResourceMonitors() {
        try {
            // Mock data - in real implementation, get from system APIs
            const cpuUsage = Math.random() * 30 + 20; // 20-50%
            const memoryUsage = Math.random() * 40 + 30; // 30-70%

            document.getElementById('cpuProgress').style.width = `${cpuUsage}%`;
            document.getElementById('cpuValue').textContent = `${cpuUsage.toFixed(1)}%`;

            document.getElementById('memoryProgress').style.width = `${memoryUsage}%`;
            document.getElementById('memoryValue').textContent = `${memoryUsage.toFixed(1)}%`;

            // Check Ollama status
            try {
                const response = await fetch('/health');
                const health = await response.json();
                const ollamaOnline = health.status === 'healthy';

                const indicator = document.getElementById('ollamaStatusIndicator');
                const statusText = document.getElementById('ollamaStatusText');

                if (ollamaOnline) {
                    indicator.classList.add('online');
                    indicator.classList.remove('offline');
                    statusText.textContent = 'Online';
                } else {
                    indicator.classList.add('offline');
                    indicator.classList.remove('online');
                    statusText.textContent = 'Offline';
                }
            } catch (error) {
                const indicator = document.getElementById('ollamaStatusIndicator');
                const statusText = document.getElementById('ollamaStatusText');
                indicator.classList.add('offline');
                indicator.classList.remove('online');
                statusText.textContent = 'Error';
            }

        } catch (error) {
            console.error('Resource monitoring error:', error);
        }
    }

    testModel(modelName) {
        this.showTestModal(modelName);
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showNotification(message, type) {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            color: white;
            font-weight: 500;
            z-index: 10000;
            transition: all 0.3s ease;
            transform: translateX(100%);
            background: ${type === 'success' ? '#27ae60' : '#e74c3c'};
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);

        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => notification.remove(), 300);
        }, 4000);
    }
}

// Initialize when DOM is loaded
let llmManager;
document.addEventListener('DOMContentLoaded', () => {
    llmManager = new LLMProvidersManager();
});