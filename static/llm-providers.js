// // LLM Providers Management JavaScript
// class LLMProvidersManager {
//     constructor() {
//         this.models = new Map();
//         this.currentModel = null;
//         this.pullInProgress = false;
//         this.testInProgress = false;
//         this.benchmarkData = {};

//         this.init();
//     }

//     async init() {
//         try {
//             await this.checkProviderStatus();
//             await this.loadAvailableModels();
//             this.setupEventListeners();
//             this.startResourceMonitoring();

//             console.log('✅ LLM Providers Manager initialized');
//         } catch (error) {
//             console.error('❌ Initialization failed:', error);
//             this.showError('Failed to initialize LLM Providers');
//         }
//     }

//     async checkProviderStatus() {
//         try {
//             const response = await fetch('/api/providers/status');
//             const status = await response.json();

//             const statusText = document.getElementById('statusText');
//             const statusIndicator = document.querySelector('.status-indicator');

//             if (status.services_healthy) {
//                 statusText.textContent = 'Ollama Connected';
//                 statusIndicator.style.background = '#00ff88';
//             } else {
//                 statusText.textContent = 'Connection Issues';
//                 statusIndicator.style.background = '#ff4444';
//             }

//             // Update current model info
//             this.updateActiveModelCard(status.ollama_llm);

//         } catch (error) {
//             document.getElementById('statusText').textContent = 'Connection Failed';
//             document.querySelector('.status-indicator').style.background = '#ff4444';
//         }
//     }

//     updateActiveModelCard(ollamaStatus) {
//         const activeModelCard = document.getElementById('activeModelCard');
//         const modelInfo = activeModelCard.querySelector('.model-info');

//         if (ollamaStatus.status === 'healthy' && ollamaStatus.details.available_models > 0) {
//             const currentModel = ollamaStatus.details.models ? ollamaStatus.details.models[0] : 'llama3.2:3b';
//             this.currentModel = currentModel;

//             modelInfo.innerHTML = `
//                 <div class="model-name">${currentModel}</div>
//                 <div class="model-details">Status: Active • Models Available: ${ollamaStatus.details.available_models}</div>
//             `;
//         } else {
//             modelInfo.innerHTML = `
//                 <div class="model-name">No Model Active</div>
//                 <div class="model-details">Please pull a model to get started</div>
//             `;
//         }
//     }

//     async loadAvailableModels() {
//         try {
//             const response = await fetch('/api/providers/ollama/models');
//             const data = await response.json();

//             this.models.clear();
//             data.models.forEach(model => {
//                 this.models.set(model.name, model);
//             });

//             this.renderModelsGrid();

//         } catch (error) {
//             console.error('Failed to load models:', error);
//             this.showError('Failed to load available models');
//         }
//     }

//     renderModelsGrid() {
//         const modelsGrid = document.getElementById('modelsGrid');

//         if (this.models.size === 0) {
//             modelsGrid.innerHTML = `
//                 <div class="loading-placeholder">
//                     <p>No models available. Pull a model to get started.</p>
//                     <button class="btn btn-primary" onclick="llmManager.showPullModal()">Pull Your First Model</button>
//                 </div>
//             `;
//             return;
//         }

//         const modelsArray = Array.from(this.models.values());
//         const sortValue = document.getElementById('sortSelect').value;

//         // Sort models
//         modelsArray.sort((a, b) => {
//             switch (sortValue) {
//                 case 'size':
//                     return (b.size || 0) - (a.size || 0);
//                 case 'modified':
//                     return new Date(b.modified_at) - new Date(a.modified_at);
//                 default:
//                     return a.name.localeCompare(b.name);
//             }
//         });

//         modelsGrid.innerHTML = modelsArray.map(model => this.createModelCard(model)).join('');
//     }

//     createModelCard(model) {
//         const isRecommended = model.is_recommended;
//         const isActive = model.name === this.currentModel;
//         const capabilities = model.capabilities || ['Text Generation'];

//         return `
//             <div class="model-card ${isRecommended ? 'recommended' : ''} ${isActive ? 'active' : ''}">
//                 ${isRecommended ? '<div class="model-badge">Recommended</div>' : ''}
//                 ${isActive ? '<div class="model-badge active">Active</div>' : ''}

//                 <div class="model-header">
//                     <h4 class="model-name">${model.name}</h4>
//                     <div class="model-size">${this.formatSize(model.size)}</div>
//                 </div>

//                 <div class="model-description">
//                     ${model.description || 'Language model for general text generation and analysis.'}
//                 </div>

//                 <div class="model-capabilities">
//                     ${capabilities.map(cap => `<span class="capability-tag">${cap}</span>`).join('')}
//                 </div>

//                 <div class="model-actions-card">
//                     ${!isActive ? 
//                         `<button class="btn btn-primary" onclick="llmManager.setDefaultModel('${model.name}')">Set Active</button>` :
//                         `<button class="btn btn-success" disabled>Active Model</button>`
//                     }
//                     <button class="btn btn-outline" onclick="llmManager.testModel('${model.name}')">Test</button>
//                     <button class="btn btn-danger" onclick="llmManager.removeModel('${model.name}')">Remove</button>
//                 </div>
//             </div>
//         `;
//     }

//     formatSize(sizeInBytes) {
//         if (!sizeInBytes) return 'Unknown';

//         const gb = sizeInBytes / (1024 * 1024 * 1024);
//         if (gb >= 1) {
//             return `${gb.toFixed(1)}GB`;
//         }

//         const mb = sizeInBytes / (1024 * 1024);
//         return `${mb.toFixed(0)}MB`;
//     }

//     setupEventListeners() {
//         // Refresh button
//         document.getElementById('refreshBtn').addEventListener('click', async () => {
//             await this.checkProviderStatus();
//             await this.loadAvailableModels();
//         });

//         // Sort select
//         document.getElementById('sortSelect').addEventListener('change', () => {
//             this.renderModelsGrid();
//         });

//         // Pull model buttons
//         document.getElementById('pullModelBtn').addEventListener('click', () => this.showPullModal());

//         document.querySelectorAll('.pull-model-btn').forEach(btn => {
//             btn.addEventListener('click', () => {
//                 const modelName = btn.dataset.model;
//                 this.showPullModal(modelName);
//             });
//         });

//         // Test and benchmark buttons
//         document.getElementById('testModelBtn').addEventListener('click', () => this.showTestModal());
//         document.getElementById('benchmarkBtn').addEventListener('click', () => this.runQuickBenchmark());
//         document.getElementById('runBenchmarkBtn').addEventListener('click', () => this.runFullBenchmark());

//         // Modal event listeners
//         this.setupModalListeners();
//     }

//     setupModalListeners() {
//         // Pull Model Modal
//         const pullModal = document.getElementById('pullModelModal');
//         const closePullModal = document.getElementById('closePullModal');
//         const cancelPullBtn = document.getElementById('cancelPullBtn');
//         const startPullBtn = document.getElementById('startPullBtn');

//         closePullModal.addEventListener('click', () => this.hidePullModal());
//         cancelPullBtn.addEventListener('click', () => this.hidePullModal());
//         startPullBtn.addEventListener('click', () => this.startModelPull());

//         // Test Model Modal
//         const testModal = document.getElementById('testModelModal');
//         const closeTestModal = document.getElementById('closeTestModal');
//         const closeTestBtn = document.getElementById('closeTestBtn');
//         const runTestBtn = document.getElementById('runTestBtn');

//         closeTestModal.addEventListener('click', () => this.hideTestModal());
//         closeTestBtn.addEventListener('click', () => this.hideTestModal());
//         runTestBtn.addEventListener('click', () => this.runModelTest());

//         // Close modals on backdrop click
//         pullModal.addEventListener('click', (e) => {
//             if (e.target === pullModal) this.hidePullModal();
//         });

//         testModal.addEventListener('click', (e) => {
//             if (e.target === testModal) this.hideTestModal();
//         });
//     }

//     showPullModal(modelName = '') {
//         const modal = document.getElementById('pullModelModal');
//         const input = document.getElementById('modelNameInput');

//         input.value = modelName;
//         modal.classList.add('show');
//         input.focus();
//     }

//     hidePullModal() {
//         const modal = document.getElementById('pullModelModal');
//         modal.classList.remove('show');

//         // Reset form
//         document.getElementById('modelNameInput').value = '';
//         document.getElementById('pullProgress').style.display = 'none';
//         document.getElementById('startPullBtn').disabled = false;

//         this.pullInProgress = false;
//     }

//     async startModelPull() {
//         const modelName = document.getElementById('modelNameInput').value.trim();

//         if (!modelName) {
//             this.showError('Please enter a model name');
//             return;
//         }

//         if (this.pullInProgress) return;

//         this.pullInProgress = true;
//         document.getElementById('startPullBtn').disabled = true;
//         document.getElementById('pullProgress').style.display = 'block';

//         try {
//             this.updatePullProgress(0, `Starting download of ${modelName}...`);

//             const response = await fetch(`/api/providers/ollama/pull/${encodeURIComponent(modelName)}`, {
//                 method: 'POST'
//             });

//             const result = await response.json();

//             if (result.success) {
//                 this.updatePullProgress(100, 'Download completed successfully!');

//                 setTimeout(() => {
//                     this.hidePullModal();
//                     this.loadAvailableModels();
//                     this.showSuccess(`Model ${modelName} installed successfully`);
//                 }, 2000);

//             } else {
//                 throw new Error(result.message || 'Pull failed');
//             }

//         } catch (error) {
//             this.updatePullProgress(0, `Error: ${error.message}`);
//             this.showError(`Failed to pull model: ${error.message}`);

//             setTimeout(() => {
//                 document.getElementById('startPullBtn').disabled = false;
//                 this.pullInProgress = false;
//             }, 3000);
//         }
//     }

//     updatePullProgress(percentage, text) {
//         document.getElementById('pullProgressFill').style.width = `${percentage}%`;
//         document.getElementById('pullProgressText').textContent = text;
//     }

//     async setDefaultModel(modelName) {
//         try {
//             const response = await fetch(`/api/providers/set-default/${encodeURIComponent(modelName)}`, {
//                 method: 'POST'
//             });

//             const result = await response.json();

//             if (result.success) {
//                 this.currentModel = modelName;
//                 this.renderModelsGrid();
//                 this.updateActiveModelCard({ status: 'healthy', details: { available_models: this.models.size, models: [modelName] } });
//                 this.showSuccess(`Default model set to ${modelName}`);
//             } else {
//                 throw new Error(result.message || 'Failed to set default model');
//             }

//         } catch (error) {
//             this.showError(`Failed to set default model: ${error.message}`);
//         }
//     }

//     async removeModel(modelName) {
//         if (!confirm(`Are you sure you want to remove ${modelName}? This cannot be undone.`)) {
//             return;
//         }

//         try {
//             const response = await fetch(`/api/providers/ollama/remove/${encodeURIComponent(modelName)}`, {
//                 method: 'DELETE'
//             });

//             const result = await response.json();

//             if (result.success) {
//                 this.models.delete(modelName);
//                 if (this.currentModel === modelName) {
//                     this.currentModel = null;
//                 }
//                 this.renderModelsGrid();
//                 this.showSuccess(`Model ${modelName} removed successfully`);
//             } else {
//                 throw new Error(result.message || 'Failed to remove model');
//             }

//         } catch (error) {
//             this.showError(`Failed to remove model: ${error.message}`);
//         }
//     }

//     showTestModal(modelName = null) {
//         const modal = document.getElementById('testModelModal');
//         const testPrompt = document.getElementById('testPrompt');

//         if (modelName) {
//             testPrompt.value = `Test prompt for ${modelName}`;
//         }

//         modal.classList.add('show');
//         document.getElementById('testResults').style.display = 'none';
//     }

//     hideTestModal() {
//         const modal = document.getElementById('testModelModal');
//         modal.classList.remove('show');
//         this.testInProgress = false;
//     }

//     async runModelTest() {
//         if (this.testInProgress) return;

//         const prompt = document.getElementById('testPrompt').value.trim();

//         if (!prompt) {
//             this.showError('Please enter a test prompt');
//             return;
//         }

//         this.testInProgress = true;
//         document.getElementById('runTestBtn').disabled = true;
//         document.getElementById('runTestBtn').textContent = 'Testing...';

//         const startTime = Date.now();

//         try {
//             const response = await fetch('/api/demo/interactive-chat', {
//                 method: 'POST',
//                 headers: { 'Content-Type': 'application/json' },
//                 body: JSON.stringify({ message: prompt })
//             });

//             const result = await response.json();
//             const responseTime = Date.now() - startTime;

//             // Show results
//             document.getElementById('testResults').style.display = 'block';
//             document.getElementById('testResponse').textContent = result.response;

//             // Calculate metrics
//             const wordsGenerated = result.response.split(' ').length;
//             const tokensPerSecond = Math.round((wordsGenerated * 1.3) / (responseTime / 1000)); // Approximate tokens

//             document.getElementById('testMetrics').innerHTML = `
//                 <div class="test-metric">
//                     <div class="test-metric-label">Response Time</div>
//                     <div class="test-metric-value">${responseTime}ms</div>
//                 </div>
//                 <div class="test-metric">
//                     <div class="test-metric-label">Tokens/Second</div>
//                     <div class="test-metric-value">${tokensPerSecond}</div>
//                 </div>
//             `;

//             // Update performance dashboard
//             this.updatePerformanceDashboard({
//                 responseTime: responseTime,
//                 tokensPerSecond: tokensPerSecond
//             });

//         } catch (error) {
//             this.showError(`Test failed: ${error.message}`);
//         } finally {
//             document.getElementById('runTestBtn').disabled = false;
//             document.getElementById('runTestBtn').textContent = 'Run Test';
//             this.testInProgress = false;
//         }
//     }

//     async runQuickBenchmark() {
//         this.showSuccess('Running quick benchmark...');

//         const benchmarkPrompts = [
//             "What is artificial intelligence?",
//             "Explain machine learning in simple terms.",
//             "How do neural networks work?"
//         ];

//         let totalTime = 0;
//         let totalTokens = 0;

//         for (const prompt of benchmarkPrompts) {
//             const startTime = Date.now();

//             try {
//                 const response = await fetch('/api/demo/interactive-chat', {
//                     method: 'POST',
//                     headers: { 'Content-Type': 'application/json' },
//                     body: JSON.stringify({ message: prompt })
//                 });

//                 const result = await response.json();
//                 const responseTime = Date.now() - startTime;

//                 totalTime += responseTime;
//                 totalTokens += result.response.split(' ').length * 1.3; // Approximate tokens

//             } catch (error) {
//                 console.error('Benchmark error:', error);
//             }
//         }

//         const avgResponseTime = Math.round(totalTime / benchmarkPrompts.length);
//         const avgTokensPerSecond = Math.round(totalTokens / (totalTime / 1000));

//         this.updatePerformanceDashboard({
//             responseTime: avgResponseTime,
//             tokensPerSecond: avgTokensPerSecond,
//             memoryUsage: '2.1GB', // Mock data
//             accuracy: '94%'
//         });

//         this.showSuccess('Benchmark completed successfully');
//     }

//     async runFullBenchmark() {
//         this.showSuccess('Starting comprehensive benchmark...');
//         // This would run a more thorough benchmark
//         setTimeout(() => {
//             document.getElementById('benchmarkResults').style.display = 'block';
//             this.showSuccess('Full benchmark completed');
//         }, 5000);
//     }

//     updatePerformanceDashboard(metrics) {
//         if (metrics.responseTime) {
//             document.getElementById('avgResponseTime').textContent = `${metrics.responseTime}ms`;
//         }

//         if (metrics.tokensPerSecond) {
//             document.getElementById('tokensPerSecond').textContent = metrics.tokensPerSecond;
//         }

//         if (metrics.memoryUsage) {
//             document.getElementById('memoryUsage').textContent = metrics.memoryUsage;
//         }

//         if (metrics.accuracy) {
//             document.getElementById('accuracyScore').textContent = metrics.accuracy;
//         }
//     }

//     startResourceMonitoring() {
//         // Mock resource monitoring - in real implementation, this would connect to system APIs
//         setInterval(() => {
//             this.updateResourceMonitors();
//         }, 2000);
//     }

//     async updateResourceMonitors() {
//         try {
//             // Mock data - in real implementation, get from system APIs
//             const cpuUsage = Math.random() * 30 + 20; // 20-50%
//             const memoryUsage = Math.random() * 40 + 30; // 30-70%

//             document.getElementById('cpuProgress').style.width = `${cpuUsage}%`;
//             document.getElementById('cpuValue').textContent = `${cpuUsage.toFixed(1)}%`;

//             document.getElementById('memoryProgress').style.width = `${memoryUsage}%`;
//             document.getElementById('memoryValue').textContent = `${memoryUsage.toFixed(1)}%`;

//             // Check Ollama status
//             try {
//                 const response = await fetch('/health');
//                 const health = await response.json();
//                 const ollamaOnline = health.status === 'healthy';

//                 const indicator = document.getElementById('ollamaStatusIndicator');
//                 const statusText = document.getElementById('ollamaStatusText');

//                 if (ollamaOnline) {
//                     indicator.classList.add('online');
//                     indicator.classList.remove('offline');
//                     statusText.textContent = 'Online';
//                 } else {
//                     indicator.classList.add('offline');
//                     indicator.classList.remove('online');
//                     statusText.textContent = 'Offline';
//                 }
//             } catch (error) {
//                 const indicator = document.getElementById('ollamaStatusIndicator');
//                 const statusText = document.getElementById('ollamaStatusText');
//                 indicator.classList.add('offline');
//                 indicator.classList.remove('online');
//                 statusText.textContent = 'Error';
//             }

//         } catch (error) {
//             console.error('Resource monitoring error:', error);
//         }
//     }

//     testModel(modelName) {
//         this.showTestModal(modelName);
//     }

//     showSuccess(message) {
//         this.showNotification(message, 'success');
//     }

//     showError(message) {
//         this.showNotification(message, 'error');
//     }

//     showNotification(message, type) {
//         const notification = document.createElement('div');
//         notification.className = `notification notification-${type}`;
//         notification.textContent = message;
//         notification.style.cssText = `
//             position: fixed;
//             top: 20px;
//             right: 20px;
//             padding: 1rem 1.5rem;
//             border-radius: 8px;
//             color: white;
//             font-weight: 500;
//             z-index: 10000;
//             transition: all 0.3s ease;
//             transform: translateX(100%);
//             background: ${type === 'success' ? '#27ae60' : '#e74c3c'};
//         `;

//         document.body.appendChild(notification);

//         setTimeout(() => {
//             notification.style.transform = 'translateX(0)';
//         }, 100);

//         setTimeout(() => {
//             notification.style.transform = 'translateX(100%)';
//             setTimeout(() => notification.remove(), 300);
//         }, 4000);
//     }
// }

// // Initialize when DOM is loaded
// let llmManager;
// document.addEventListener('DOMContentLoaded', () => {
//     llmManager = new LLMProvidersManager();
// });

// Enhanced LLM Providers Management - Fixed Version
/**
 * Enhanced LLM Providers Management System
 * Complete JavaScript implementation for modern provider management
 * @version 2.0.0
 */

// class EnhancedLLMProvidersManager {
//     constructor() {
//         // Core data
//         this.providers = new Map();
//         this.models = new Map();
//         this.config = {
//             selectedProvider: null,
//             selectedModel: null,
//             currentView: 'grid',
//             theme: 'light',
//             autoRefresh: true,
//             refreshInterval: 30000
//         };
        
//         // State management
//         this.state = {
//             loading: false,
//             initialized: false,
//             lastRefresh: null,
//             activeRequests: new Set(),
//             errors: new Map()
//         };
        
//         // UI elements cache
//         this.elements = {};
        
//         // Event listeners
//         this.listeners = new Map();
        
//         // Performance tracking
//         this.metrics = {
//             responseTime: [],
//             errorRate: 0,
//             totalRequests: 0,
//             successfulRequests: 0
//         };
        
//         // Initialize system
//         this.init();
//     }

//     /**
//      * Initialize the LLM Providers Manager
//      */
//     async init() {
//         try {
//             console.log('🚀 Initializing Enhanced LLM Providers Manager...');
            
//             // Show global loading
//             this.showGlobalLoading('Initializing system components...');
            
//             // Cache DOM elements
//             this.cacheElements();
            
//             // Load user preferences
//             this.loadUserPreferences();
            
//             // Setup event listeners
//             this.setupEventListeners();
            
//             // Apply theme
//             this.applyTheme(this.config.theme);
            
//             // Initialize data with retry logic
//             await this.initializeDataWithRetry();
            
//             // Setup auto-refresh
//             this.setupAutoRefresh();
            
//             // Mark as initialized
//             this.state.initialized = true;
            
//             console.log('✅ Enhanced LLM Providers Manager initialized successfully');
            
//             // Hide global loading
//             this.hideGlobalLoading();
            
//             // Show success message
//             this.showToast('System initialized successfully', 'success');
            
//         } catch (error) {
//             console.error('❌ Initialization failed:', error);
//             this.hideGlobalLoading();
//             this.showInitializationError(error);
//         }
//     }

//     /**
//      * Cache frequently used DOM elements
//      */
//     cacheElements() {
//         const selectors = {
//             // Main containers
//             globalLoading: '#globalLoading',
//             loadingMessage: '#loadingMessage',
//             systemStatusBar: '#systemStatusBar',
//             alertBanner: '#alertBanner',
//             providersGrid: '#providersGrid',
//             modelsGrid: '#modelsGrid',
            
//             // Status indicators
//             systemStatusIndicator: '#systemStatusIndicator',
//             systemStatusText: '#systemStatusText',
//             activeProvidersCount: '#activeProvidersCount',
//             availableModelsCount: '#availableModelsCount',
            
//             // Current configuration
//             currentProviderDisplay: '#currentProviderDisplay',
//             currentProviderName: '#currentProviderName',
//             currentProviderType: '#currentProviderType',
//             currentProviderStatus: '#currentProviderStatus',
//             currentModelDisplay: '#currentModelDisplay',
//             currentModelName: '#currentModelName',
//             currentModelSpecs: '#currentModelSpecs',
//             currentModelStatus: '#currentModelStatus',
            
//             // Controls
//             providerSearch: '#providerSearch',
//             providerFilter: '#providerFilter',
//             themeToggle: '#themeToggle',
//             helpToggle: '#helpToggle',
//             helpPanel: '#helpPanel',
            
//             // Buttons
//             addProviderBtn: '#addProviderBtn',
//             refreshProvidersBtn: '#refreshProvidersBtn',
//             quickSetupBtn: '#quickSetupBtn',
//             testConfigBtn: '#testConfigBtn',
//             clearConfigBtn: '#clearConfigBtn',
            
//             // Modals
//             addProviderModal: '#addProviderModal',
//             addProviderForm: '#addProviderForm',
//             pullModelModal: '#pullModelModal',
//             confirmModal: '#confirmModal',
            
//             // Statistics
//             totalProvidersCount: '#totalProvidersCount',
//             healthyProvidersCount: '#healthyProvidersCount',
//             localProvidersCount: '#localProvidersCount',
//             remoteProvidersCount: '#remoteProvidersCount',
            
//             // Model selection
//             modelSelectionSection: '#modelSelectionSection',
//             selectedProviderName: '#selectedProviderName',
//             modelComparisonBody: '#modelComparisonBody',
            
//             // View toggles
//             gridViewBtn: '#gridViewBtn',
//             listViewBtn: '#listViewBtn',
//             tableViewBtn: '#tableViewBtn',
            
//             // Toast container
//             toastContainer: '#toastContainer'
//         };

//         // Cache all elements
//         for (const [key, selector] of Object.entries(selectors)) {
//             this.elements[key] = document.querySelector(selector);
//         }

//         console.log('✅ DOM elements cached');
//     }

//     /**
//      * Setup all event listeners
//      */
//     setupEventListeners() {
//         const eventMap = [
//             // Main actions
//             ['addProviderBtn', 'click', () => this.showAddProviderModal()],
//             ['refreshProvidersBtn', 'click', () => this.refreshAllData()],
//             ['quickSetupBtn', 'click', () => this.startQuickSetup()],
//             ['testConfigBtn', 'click', () => this.testCurrentConfiguration()],
//             ['clearConfigBtn', 'click', () => this.clearConfiguration()],
            
//             // Theme and help
//             ['themeToggle', 'click', () => this.toggleTheme()],
//             ['helpToggle', 'click', () => this.toggleHelp()],
//             ['closeHelpBtn', 'click', () => this.closeHelp()],
            
//             // Search and filter
//             ['providerSearch', 'input', (e) => this.handleSearch(e.target.value)],
//             ['providerFilter', 'change', (e) => this.handleFilter(e.target.value)],
            
//             // View toggles
//             ['gridViewBtn', 'click', () => this.setViewMode('grid')],
//             ['listViewBtn', 'click', () => this.setViewMode('list')],
//             ['tableViewBtn', 'click', () => this.setViewMode('table')],
            
//             // Modal controls
//             ['closeModalBtn', 'click', () => this.closeAddProviderModal()],
//             ['cancelBtn', 'click', () => this.closeAddProviderModal()],
//             ['addProviderForm', 'submit', (e) => this.handleAddProvider(e)],
            
//             // System status
//             ['refreshSystemStatus', 'click', () => this.refreshSystemStatus()],
//             ['dismissAlertBtn', 'click', () => this.dismissAlert()],
            
//             // Advanced options toggle
//             ['advancedToggle', 'click', () => this.toggleAdvancedOptions()],
            
//             // Password toggles
//             ['.password-toggle', 'click', (e) => this.togglePasswordVisibility(e)],
            
//             // Provider type selection
//             ['[name="providerType"]', 'change', (e) => this.handleProviderTypeChange(e.target.value)]
//         ];

//         // Attach event listeners
//         eventMap.forEach(([selector, event, handler]) => {
//             if (selector.startsWith('[') || selector.startsWith('.')) {
//                 // Multiple elements or complex selectors
//                 document.querySelectorAll(selector).forEach(element => {
//                     element.addEventListener(event, handler);
//                 });
//             } else {
//                 // Single element by ID
//                 const element = this.elements[selector];
//                 if (element) {
//                     element.addEventListener(event, handler);
//                     this.listeners.set(selector, { element, event, handler });
//                 }
//             }
//         });

//         // Global keyboard shortcuts
//         document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
        
//         // Window events
//         window.addEventListener('beforeunload', () => this.cleanup());
//         window.addEventListener('online', () => this.handleOnline());
//         window.addEventListener('offline', () => this.handleOffline());

//         console.log('✅ Event listeners setup complete');
//     }

//     /**
//      * Load user preferences from localStorage
//      */
//     loadUserPreferences() {
//         try {
//             const saved = localStorage.getItem('llm-providers-config');
//             if (saved) {
//                 const config = JSON.parse(saved);
//                 this.config = { ...this.config, ...config };
//             }
//         } catch (error) {
//             console.warn('Failed to load user preferences:', error);
//         }
//     }

//     /**
//      * Save user preferences to localStorage
//      */
//     saveUserPreferences() {
//         try {
//             localStorage.setItem('llm-providers-config', JSON.stringify(this.config));
//         } catch (error) {
//             console.warn('Failed to save user preferences:', error);
//         }
//     }

//     /**
//      * Initialize data with retry logic
//      */
//     async initializeDataWithRetry(maxRetries = 3) {
//         for (let attempt = 1; attempt <= maxRetries; attempt++) {
//             try {
//                 this.updateLoadingMessage(`Loading providers (attempt ${attempt}/${maxRetries})...`);
                
//                 await Promise.all([
//                     this.loadProviders(),
//                     this.loadSystemStatus(),
//                     this.loadCurrentConfiguration()
//                 ]);
                
//                 this.updateStatistics();
//                 return;
                
//             } catch (error) {
//                 console.error(`Attempt ${attempt} failed:`, error);
                
//                 if (attempt === maxRetries) {
//                     throw new Error(`Failed to load data after ${maxRetries} attempts: ${error.message}`);
//                 }
                
//                 // Wait before retry (exponential backoff)
//                 await this.sleep(Math.pow(2, attempt - 1) * 1000);
//             }
//         }
//     }

//     /**
//      * Load providers from API
//      */
//     async loadProviders() {
//         const startTime = Date.now();
        
//         try {
//             this.showLoadingState(this.elements.providersGrid);
            
//             const response = await this.fetchWithTimeout('/api/providers/list', {
//                 timeout: 10000
//             });
            
//             const data = await response.json();
            
//             // Update providers map
//             this.providers.clear();
//             data.providers.forEach(provider => {
//                 this.providers.set(provider.id, provider);
//             });
            
//             // Render providers
//             this.renderProviders();
            
//             // Update metrics
//             this.updateMetrics(startTime, true);
            
//             console.log(`✅ Loaded ${this.providers.size} providers`);
            
//         } catch (error) {
//             this.updateMetrics(startTime, false);
//             this.showError('Failed to load providers: ' + error.message);
//             this.showErrorState(this.elements.providersGrid, 'Failed to load providers');
//             throw error;
//         }
//     }

//     /**
//      * Load system status
//      */
//     async loadSystemStatus() {
//         try {
//             const response = await this.fetchWithTimeout('/health', { timeout: 5000 });
//             const status = await response.json();
            
//             this.updateSystemStatus(status);
            
//         } catch (error) {
//             console.error('Failed to load system status:', error);
//             this.updateSystemStatus({ status: 'error', error: error.message });
//         }
//     }

//     /**
//      * Load current configuration
//      */
//     async loadCurrentConfiguration() {
//         try {
//             const response = await this.fetchWithTimeout('/api/providers/list');
//             const data = await response.json();
            
//             this.updateCurrentConfiguration(data);
            
//         } catch (error) {
//             console.error('Failed to load current configuration:', error);
//         }
//     }

//     /**
//      * Render providers grid
//      */
//     renderProviders() {
//         const container = this.elements.providersGrid;
//         if (!container) return;

//         // Get filtered providers
//         const filteredProviders = this.getFilteredProviders();
        
//         if (filteredProviders.length === 0) {
//             this.showEmptyState(container, 'providers');
//             return;
//         }

//         // Render based on current view mode
//         switch (this.config.currentView) {
//             case 'grid':
//                 this.renderProvidersGrid(container, filteredProviders);
//                 break;
//             case 'list':
//                 this.renderProvidersList(container, filteredProviders);
//                 break;
//             case 'table':
//                 this.renderProvidersTable(container, filteredProviders);
//                 break;
//         }

//         // Update statistics
//         this.updateStatistics();
//     }

//     /**
//      * Render providers in grid view
//      */
//     renderProvidersGrid(container, providers) {
//         container.innerHTML = providers.map(provider => `
//             <div class="provider-card ${this.getProviderCardClasses(provider)}" 
//                  data-provider-id="${provider.id}">
                
//                 ${provider.is_default ? this.renderDefaultBadge() : ''}
                
//                 <div class="provider-header">
//                     <div class="provider-info">
//                         <div class="provider-title">
//                             <div class="provider-icon">
//                                 ${this.getProviderIcon(provider.type)}
//                             </div>
//                             <div class="provider-details">
//                                 <h3>${this.escapeHtml(provider.name)}</h3>
//                                 <span class="provider-type">${provider.type.toUpperCase()}</span>
//                             </div>
//                         </div>
//                     </div>
                    
//                     <div class="provider-status">
//                         <div class="status-indicator ${this.getStatusClass(provider)}"></div>
//                         <span class="status-text">${this.getStatusText(provider)}</span>
//                     </div>
//                 </div>

//                 <div class="provider-metrics">
//                     <div class="metric-item">
//                         <i class="fas fa-brain"></i>
//                         <span class="metric-label">Models</span>
//                         <span class="metric-value">${provider.models_count || 0}</span>
//                     </div>
//                     <div class="metric-item">
//                         <i class="fas fa-${provider.is_local ? 'home' : 'cloud'}"></i>
//                         <span class="metric-label">Type</span>
//                         <span class="metric-value">${provider.is_local ? 'Local' : 'Remote'}</span>
//                     </div>
//                     <div class="metric-item">
//                         <i class="fas fa-key"></i>
//                         <span class="metric-label">Auth</span>
//                         <span class="metric-value ${provider.has_api_key ? 'success' : 'warning'}">
//                             ${provider.has_api_key ? 'Configured' : 'Missing'}
//                         </span>
//                     </div>
//                 </div>

//                 <div class="provider-description">
//                     <p>${this.getProviderDescription(provider)}</p>
//                 </div>

//                 <div class="provider-actions">
//                     ${this.renderProviderActions(provider)}
//                 </div>
//             </div>
//         `).join('');

//         // Attach event listeners to cards
//         this.attachProviderCardListeners(container);
//     }

//     /**
//      * Render providers in list view
//      */
//     renderProvidersList(container, providers) {
//         container.innerHTML = `
//             <div class="providers-list">
//                 ${providers.map(provider => `
//                     <div class="provider-list-item ${this.getProviderCardClasses(provider)}" 
//                          data-provider-id="${provider.id}">
                        
//                         <div class="list-item-main">
//                             <div class="list-item-icon">
//                                 ${this.getProviderIcon(provider.type)}
//                             </div>
                            
//                             <div class="list-item-content">
//                                 <div class="list-item-header">
//                                     <h4>${this.escapeHtml(provider.name)}</h4>
//                                     <span class="provider-type-badge">${provider.type}</span>
//                                     ${provider.is_default ? '<span class="default-badge">DEFAULT</span>' : ''}
//                                 </div>
                                
//                                 <div class="list-item-meta">
//                                     <span class="meta-item">
//                                         <i class="fas fa-brain"></i>
//                                         ${provider.models_count || 0} models
//                                     </span>
//                                     <span class="meta-item">
//                                         <i class="fas fa-${provider.is_local ? 'home' : 'cloud'}"></i>
//                                         ${provider.is_local ? 'Local' : 'Remote'}
//                                     </span>
//                                     <span class="meta-item status-${this.getStatusClass(provider)}">
//                                         <i class="fas fa-circle"></i>
//                                         ${this.getStatusText(provider)}
//                                     </span>
//                                 </div>
//                             </div>
                            
//                             <div class="list-item-actions">
//                                 ${this.renderProviderActions(provider, true)}
//                             </div>
//                         </div>
//                     </div>
//                 `).join('')}
//             </div>
//         `;

//         this.attachProviderCardListeners(container);
//     }

//     /**
//      * Render providers in table view
//      */
//     renderProvidersTable(container, providers) {
//         container.innerHTML = `
//             <div class="providers-table-container">
//                 <table class="providers-table">
//                     <thead>
//                         <tr>
//                             <th>Provider</th>
//                             <th>Type</th>
//                             <th>Status</th>
//                             <th>Models</th>
//                             <th>Location</th>
//                             <th>Auth</th>
//                             <th>Actions</th>
//                         </tr>
//                     </thead>
//                     <tbody>
//                         ${providers.map(provider => `
//                             <tr class="provider-table-row ${provider.is_default ? 'default-row' : ''}" 
//                                 data-provider-id="${provider.id}">
                                
//                                 <td class="provider-cell">
//                                     <div class="provider-cell-content">
//                                         <div class="provider-icon-sm">
//                                             ${this.getProviderIcon(provider.type)}
//                                         </div>
//                                         <div class="provider-info">
//                                             <strong>${this.escapeHtml(provider.name)}</strong>
//                                             ${provider.is_default ? '<span class="default-indicator">DEFAULT</span>' : ''}
//                                         </div>
//                                     </div>
//                                 </td>
                                
//                                 <td>
//                                     <span class="type-badge">${provider.type.toUpperCase()}</span>
//                                 </td>
                                
//                                 <td>
//                                     <span class="status-badge status-${this.getStatusClass(provider)}">
//                                         <i class="fas fa-circle"></i>
//                                         ${this.getStatusText(provider)}
//                                     </span>
//                                 </td>
                                
//                                 <td class="numeric-cell">${provider.models_count || 0}</td>
                                
//                                 <td>
//                                     <span class="location-badge ${provider.is_local ? 'local' : 'remote'}">
//                                         <i class="fas fa-${provider.is_local ? 'home' : 'cloud'}"></i>
//                                         ${provider.is_local ? 'Local' : 'Remote'}
//                                     </span>
//                                 </td>
                                
//                                 <td>
//                                     <span class="auth-status ${provider.has_api_key ? 'configured' : 'missing'}">
//                                         <i class="fas fa-${provider.has_api_key ? 'check' : 'times'}"></i>
//                                         ${provider.has_api_key ? 'Yes' : 'No'}
//                                     </span>
//                                 </td>
                                
//                                 <td class="actions-cell">
//                                     ${this.renderProviderActions(provider, true)}
//                                 </td>
//                             </tr>
//                         `).join('')}
//                     </tbody>
//                 </table>
//             </div>
//         `;

//         this.attachProviderCardListeners(container);
//     }

//     /**
//      * Render provider actions buttons
//      */
//     renderProviderActions(provider, compact = false) {
//         const actions = [];
        
//         if (provider.is_active) {
//             actions.push(`
//                 <button class="btn ${compact ? 'btn-sm' : ''} btn-primary" 
//                         onclick="llmManager.selectModels('${provider.id}')"
//                         title="Select and configure models">
//                     <i class="fas fa-brain"></i>
//                     ${compact ? '' : 'Models'}
//                 </button>
//             `);
            
//             if (!provider.is_default) {
//                 actions.push(`
//                     <button class="btn ${compact ? 'btn-sm' : ''} btn-success" 
//                             onclick="llmManager.setAsDefault('${provider.id}')"
//                             title="Set as default provider">
//                         <i class="fas fa-star"></i>
//                         ${compact ? '' : 'Set Default'}
//                     </button>
//                 `);
//             }
//         }
        
//         actions.push(`
//             <button class="btn ${compact ? 'btn-sm' : ''} btn-outline" 
//                     onclick="llmManager.showProviderDetails('${provider.id}')"
//                     title="View provider details">
//                 <i class="fas fa-info-circle"></i>
//                 ${compact ? '' : 'Details'}
//             </button>
//         `);
        
//         actions.push(`
//             <button class="btn ${compact ? 'btn-sm' : ''} btn-danger" 
//                     onclick="llmManager.confirmRemoveProvider('${provider.id}', '${this.escapeHtml(provider.name)}')"
//                     title="Remove this provider">
//                 <i class="fas fa-trash"></i>
//                 ${compact ? '' : 'Remove'}
//             </button>
//         `);
        
//         return actions.join('');
//     }

//     /**
//      * Get filtered providers based on search and filter
//      */
//     getFilteredProviders() {
//         let providers = Array.from(this.providers.values());
        
//         // Apply search filter
//         const searchTerm = this.elements.providerSearch?.value.toLowerCase() || '';
//         if (searchTerm) {
//             providers = providers.filter(provider => 
//                 provider.name.toLowerCase().includes(searchTerm) ||
//                 provider.type.toLowerCase().includes(searchTerm)
//             );
//         }
        
//         // Apply category filter
//         const filterValue = this.elements.providerFilter?.value || 'all';
//         if (filterValue !== 'all') {
//             switch (filterValue) {
//                 case 'active':
//                     providers = providers.filter(p => p.is_active && p.status === 'healthy');
//                     break;
//                 case 'local':
//                     providers = providers.filter(p => p.is_local);
//                     break;
//                 case 'remote':
//                     providers = providers.filter(p => !p.is_local);
//                     break;
//                 case 'errors':
//                     providers = providers.filter(p => p.status !== 'healthy');
//                     break;
//             }
//         }
        
//         return providers;
//     }

//     /**
//      * Update system status display
//      */
//     updateSystemStatus(status) {
//         const indicator = this.elements.systemStatusIndicator;
//         const text = this.elements.systemStatusText;
        
//         if (indicator && text) {
//             const isHealthy = status.status === 'healthy';
            
//             indicator.className = `status-indicator ${isHealthy ? 'healthy' : 'error'}`;
//             text.textContent = isHealthy ? 'System Healthy' : 'System Issues';
            
//             // Update counts
//             if (this.elements.activeProvidersCount) {
//                 const activeCount = Array.from(this.providers.values())
//                     .filter(p => p.is_active && p.status === 'healthy').length;
//                 this.elements.activeProvidersCount.textContent = activeCount;
//             }
            
//             if (this.elements.availableModelsCount) {
//                 const modelCount = Array.from(this.providers.values())
//                     .reduce((total, p) => total + (p.models_count || 0), 0);
//                 this.elements.availableModelsCount.textContent = modelCount;
//             }
//         }
        
//         // Show/hide alert banner
//         this.updateAlertBanner(status);
//     }

//     /**
//      * Update alert banner
//      */
//     updateAlertBanner(status) {
//         const banner = this.elements.alertBanner;
//         if (!banner) return;
        
//         const hasDefaultConfig = status.has_valid_default;
        
//         if (!hasDefaultConfig) {
//             banner.classList.remove('hidden');
//             const title = banner.querySelector('#alertTitle');
//             const message = banner.querySelector('#alertMessage');
            
//             if (title) title.textContent = 'Configuration Required';
//             if (message) message.textContent = 'No default provider and model selected. Please configure a default setup to start using the system.';
//         } else {
//             banner.classList.add('hidden');
//         }
//     }

//     /**
//      * Update current configuration display
//      */
//     updateCurrentConfiguration(data) {
//         // Update provider display
//         if (data.default_provider) {
//             const provider = this.providers.get(data.default_provider);
//             if (provider && this.elements.currentProviderName) {
//                 this.elements.currentProviderName.textContent = provider.name;
//                 if (this.elements.currentProviderType) {
//                     this.elements.currentProviderType.textContent = provider.type.toUpperCase();
//                 }
//                 if (this.elements.currentProviderStatus) {
//                     this.elements.currentProviderStatus.innerHTML = this.getStatusIcon(provider);
//                 }
//             }
//         } else {
//             if (this.elements.currentProviderName) {
//                 this.elements.currentProviderName.textContent = 'None selected';
//                 this.elements.currentProviderName.classList.add('empty');
//             }
//         }
        
//         // Update model display
//         if (data.default_model) {
//             if (this.elements.currentModelName) {
//                 this.elements.currentModelName.textContent = data.default_model;
//                 this.elements.currentModelName.classList.remove('empty');
//             }
//         } else {
//             if (this.elements.currentModelName) {
//                 this.elements.currentModelName.textContent = 'None selected';
//                 this.elements.currentModelName.classList.add('empty');
//             }
//         }
//     }

//     /**
//      * Update statistics display
//      */
//     updateStatistics() {
//         const providers = Array.from(this.providers.values());
        
//         // Update counts
//         const stats = {
//             total: providers.length,
//             healthy: providers.filter(p => p.status === 'healthy').length,
//             local: providers.filter(p => p.is_local).length,
//             remote: providers.filter(p => !p.is_local).length
//         };
        
//         Object.entries(stats).forEach(([key, value]) => {
//             const element = this.elements[`${key}ProvidersCount`];
//             if (element) element.textContent = value;
//         });
//     }

//     /**
//      * Handle search input
//      */
//     handleSearch(searchTerm) {
//         clearTimeout(this.searchTimeout);
//         this.searchTimeout = setTimeout(() => {
//             this.renderProviders();
//         }, 300);
//     }

//     /**
//      * Handle filter change
//      */
//     handleFilter(filterValue) {
//         this.renderProviders();
//     }

//     /**
//      * Handle provider type change in form
//      */
//     handleProviderTypeChange(type) {
//         const baseUrlInput = this.elements.addProviderForm?.querySelector('#baseUrl');
//         const apiKeyInput = this.elements.addProviderForm?.querySelector('#apiKey');
        
//         // Set default URLs and requirements
//         const defaults = {
//             ollama: { url: 'http://localhost:11434', requiresKey: false },
//             openai: { url: 'https://api.openai.com/v1', requiresKey: true },
//             anthropic: { url: 'https://api.anthropic.com', requiresKey: true },
//             gemini: { url: 'https://generativelanguage.googleapis.com/v1beta', requiresKey: true },
//             huggingface: { url: 'https://api-inference.huggingface.co', requiresKey: true }
//         };
        
//         const config = defaults[type];
//         if (config && baseUrlInput) {
//             baseUrlInput.value = config.url;
//             if (apiKeyInput) {
//                 apiKeyInput.required = config.requiresKey;
//                 apiKeyInput.placeholder = config.requiresKey ? 
//                     'Enter your API key' : 
//                     'Not required for local providers';
//             }
//         }
//     }

//     /**
//      * Show add provider modal
//      */
//     showAddProviderModal() {
//         const modal = this.elements.addProviderModal;
//         if (modal) {
//             modal.classList.remove('hidden');
//             document.body.style.overflow = 'hidden';
            
//             // Focus first input
//             setTimeout(() => {
//                 const firstInput = modal.querySelector('input[type="radio"]');
//                 if (firstInput) firstInput.focus();
//             }, 100);
//         }
//     }

//     /**
//      * Close add provider modal
//      */
//     closeAddProviderModal() {
//         const modal = this.elements.addProviderModal;
//         if (modal) {
//             modal.classList.add('hidden');
//             document.body.style.overflow = 'auto';
//             this.resetAddProviderForm();
//         }
//     }

//     /**
//      * Handle add provider form submission
//      */
//     async handleAddProvider(event) {
//         event.preventDefault();
        
//         const form = this.elements.addProviderForm;
//         if (!form.checkValidity()) {
//             form.reportValidity();
//             return;
//         }
        
//         const formData = new FormData(form);
//         const data = {
//             type: formData.get('providerType'),
//             name: formData.get('providerName'),
//             api_key: formData.get('apiKey') || '',
//             base_url: formData.get('baseUrl') || '',
//             description: formData.get('providerDescription') || '',
//             organization_id: formData.get('organizationId') || '',
//             test_connection: formData.get('testConnection') === 'on'
//         };
        
//         try {
//             this.setFormLoading(true);
            
//             const response = await this.fetchWithTimeout('/api/providers/register', {
//                 method: 'POST',
//                 headers: { 'Content-Type': 'application/json' },
//                 body: JSON.stringify(data)
//             });
            
//             const result = await response.json();
            
//             if (response.ok && result.success) {
//                 this.showToast(`Provider "${data.name}" added successfully!`, 'success');
//                 this.closeAddProviderModal();
//                 await this.refreshAllData();
//             } else {
//                 throw new Error(result.detail || result.message || 'Failed to add provider');
//             }
            
//         } catch (error) {
//             console.error('Failed to add provider:', error);
//             this.showToast('Failed to add provider: ' + error.message, 'error');
//         } finally {
//             this.setFormLoading(false);
//         }
//     }

//     /**
//      * Toggle theme between light and dark
//      */
//     toggleTheme() {
//         const newTheme = this.config.theme === 'light' ? 'dark' : 'light';
//         this.applyTheme(newTheme);
//         this.config.theme = newTheme;
//         this.saveUserPreferences();
//     }

//     /**
//      * Apply theme to document
//      */
//     applyTheme(theme) {
//         document.documentElement.setAttribute('data-theme', theme);
        
//         const themeIcon = this.elements.themeToggle?.querySelector('i');
//         if (themeIcon) {
//             themeIcon.className = theme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
//         }
//     }

//     /**
//      * Toggle help panel
//      */
//     toggleHelp() {
//         const panel = this.elements.helpPanel;
//         if (panel) {
//             panel.classList.toggle('hidden');
//         }
//     }

//     /**
//      * Close help panel
//      */
//     closeHelp() {
//         const panel = this.elements.helpPanel;
//         if (panel) {
//             panel.classList.add('hidden');
//         }
//     }

//     /**
//      * Set view mode (grid, list, table)
//      */
//     setViewMode(mode) {
//         this.config.currentView = mode;
//         this.saveUserPreferences();
        
//         // Update active button
//         document.querySelectorAll('.view-toggle-btn').forEach(btn => {
//             btn.classList.remove('active');
//         });
        
//         const activeBtn = this.elements[`${mode}ViewBtn`];
//         if (activeBtn) {
//             activeBtn.classList.add('active');
//         }
        
//         // Re-render providers
//         this.renderProviders();
//     }

//     /**
//      * Handle keyboard shortcuts
//      */
//     handleKeyboardShortcuts(event) {
//         // Escape key - close modals
//         if (event.key === 'Escape') {
//             this.closeAllModals();
//         }
        
//         // Ctrl/Cmd + R - refresh
//         if ((event.ctrlKey || event.metaKey) && event.key === 'r') {
//             event.preventDefault();
//             this.refreshAllData();
//         }
        
//         // Ctrl/Cmd + N - new provider
//         if ((event.ctrlKey || event.metaKey) && event.key === 'n') {
//             event.preventDefault();
//             this.showAddProviderModal();
//         }
//     }

//     /**
//      * Refresh all data
//      */
//     async refreshAllData() {
//         try {
//             this.showToast('Refreshing data...', 'info');
            
//             await Promise.all([
//                 this.loadProviders(),
//                 this.loadSystemStatus(),
//                 this.loadCurrentConfiguration()
//             ]);
            
//             this.state.lastRefresh = Date.now();
//             this.showToast('Data refreshed successfully', 'success');
            
//         } catch (error) {
//             console.error('Failed to refresh data:', error);
//             this.showToast('Failed to refresh data: ' + error.message, 'error');
//         }
//     }

//     /**
//      * Setup auto-refresh
//      */
//     setupAutoRefresh() {
//         if (this.config.autoRefresh) {
//             setInterval(() => {
//                 if (document.visibilityState === 'visible') {
//                     this.loadSystemStatus();
//                 }
//             }, this.config.refreshInterval);
//         }
//     }

//     /**
//      * Show global loading overlay
//      */
//     showGlobalLoading(message = 'Loading...') {
//         const loading = this.elements.globalLoading;
//         const messageEl = this.elements.loadingMessage;
        
//         if (loading) {
//             loading.classList.remove('hidden');
//             if (messageEl) messageEl.textContent = message;
//         }
//     }

//     /**
//      * Hide global loading overlay
//      */
//     hideGlobalLoading() {
//         const loading = this.elements.globalLoading;
//         if (loading) {
//             loading.classList.add('hidden');
//         }
//     }

//     /**
//      * Update loading message
//      */
//     updateLoadingMessage(message) {
//         const messageEl = this.elements.loadingMessage;
//         if (messageEl) {
//             messageEl.textContent = message;
//         }
//     }

//     /**
//      * Show loading state for container
//      */
//     showLoadingState(container) {
//         if (!container) return;
        
//         container.innerHTML = `
//             <div class="loading-state">
//                 <div class="loading-spinner"></div>
//                 <h3>Loading...</h3>
//                 <p>Please wait while we fetch the data</p>
//             </div>
//         `;
//     }

//     /**
//      * Show error state for container
//      */
//     showErrorState(container, message) {
//         if (!container) return;
        
//         container.innerHTML = `
//             <div class="error-state">
//                 <div class="error-icon">
//                     <i class="fas fa-exclamation-triangle"></i>
//                 </div>
//                 <h3>Error</h3>
//                 <p>${this.escapeHtml(message)}</p>
//                 <button class="btn btn-primary" onclick="llmManager.refreshAllData()">
//                     <i class="fas fa-sync-alt"></i>
//                     Try Again
//                 </button>
//             </div>
//         `;
//     }

//     /**
//      * Show empty state for container
//      */
//     showEmptyState(container, type) {
//         if (!container) return;
        
//         const messages = {
//             providers: {
//                 icon: 'fas fa-robot',
//                 title: 'No Providers Found',
//                 message: 'Add your first LLM provider to get started',
//                 action: 'Add Provider',
//                 handler: 'showAddProviderModal'
//             },
//             models: {
//                 icon: 'fas fa-brain',
//                 title: 'No Models Available',
//                 message: 'This provider doesn\'t have any available models',
//                 action: 'Back to Providers',
//                 handler: 'backToProviders'
//             }
//         };
        
//         const config = messages[type] || messages.providers;
        
//         container.innerHTML = `
//             <div class="empty-state">
//                 <div class="empty-icon">
//                     <i class="${config.icon}"></i>
//                 </div>
//                 <h3>${config.title}</h3>
//                 <p>${config.message}</p>
//                 <button class="btn btn-primary" onclick="llmManager.${config.handler}()">
//                     <i class="fas fa-plus"></i>
//                     ${config.action}
//                 </button>
//             </div>
//         `;
//     }

//     /**
//      * Show toast notification
//      */
//     showToast(message, type = 'info', duration = 5000) {
//         const container = this.elements.toastContainer;
//         if (!container) return;
        
//         const toast = document.createElement('div');
//         toast.className = `toast toast-${type}`;
//         toast.innerHTML = `
//             <div class="toast-content">
//                 <div class="toast-icon">
//                     <i class="fas fa-${this.getToastIcon(type)}"></i>
//                 </div>
//                 <div class="toast-message">
//                     ${this.escapeHtml(message)}
//                 </div>
//                 <button class="toast-close" onclick="this.parentElement.parentElement.remove()">
//                     <i class="fas fa-times"></i>
//                 </button>
//             </div>
//         `;
        
//         container.appendChild(toast);
        
//         // Auto remove
//         setTimeout(() => {
//             if (toast.parentElement) {
//                 toast.style.animation = 'slideOutRight 0.3s ease forwards';
//                 setTimeout(() => toast.remove(), 300);
//             }
//         }, duration);
//     }

//     /**
//      * Utility methods
//      */
    
//     getToastIcon(type) {
//         const icons = {
//             success: 'check-circle',
//             error: 'exclamation-circle',
//             warning: 'exclamation-triangle',
//             info: 'info-circle'
//         };
//         return icons[type] || 'info-circle';
//     }
    
//     getProviderIcon(type) {
//         const icons = {
//             ollama: '🦙',
//             openai: '🤖',
//             anthropic: '🧠',
//             gemini: '✨',
//             huggingface: '🤗',
//             custom: '🔧'
//         };
//         return icons[type] || '🔧';
//     }
    
//     getStatusClass(provider) {
//         if (!provider.is_active) return 'inactive';
//         return provider.status === 'healthy' ? 'healthy' : 'error';
//     }
    
//     getStatusText(provider) {
//         if (!provider.is_active) return 'Inactive';
//         return provider.status === 'healthy' ? 'Connected' : 'Error';
//     }
    
//     getStatusIcon(provider) {
//         const statusClass = this.getStatusClass(provider);
//         return `<i class="fas fa-circle status-${statusClass}"></i>`;
//     }
    
//     getProviderCardClasses(provider) {
//         const classes = [];
//         if (provider.is_default) classes.push('default');
//         if (!provider.is_active) classes.push('inactive');
//         if (provider.status !== 'healthy') classes.push('error');
//         return classes.join(' ');
//     }
    
//     getProviderDescription(provider) {
//         const descriptions = {
//             ollama: 'Local LLM server running on your machine',
//             openai: 'GPT models via OpenAI API service',
//             anthropic: 'Claude models from Anthropic',
//             gemini: 'Google\'s advanced AI models',
//             huggingface: 'Open source models from HuggingFace',
//             custom: 'Custom API endpoint configuration'
//         };
//         return descriptions[provider.type] || 'Custom LLM provider';
//     }
    
//     renderDefaultBadge() {
//         return `
//             <div class="default-badge">
//                 <i class="fas fa-star"></i>
//                 DEFAULT
//             </div>
//         `;
//     }
    
//     escapeHtml(text) {
//         if (!text) return '';
//         const div = document.createElement('div');
//         div.textContent = text;
//         return div.innerHTML;
//     }
    
//     sleep(ms) {
//         return new Promise(resolve => setTimeout(resolve, ms));
//     }
    
//     async fetchWithTimeout(url, options = {}) {
//         const { timeout = 10000, ...fetchOptions } = options;
        
//         const controller = new AbortController();
//         const timeoutId = setTimeout(() => controller.abort(), timeout);
        
//         try {
//             const response = await fetch(url, {
//                 ...fetchOptions,
//                 signal: controller.signal
//             });
            
//             clearTimeout(timeoutId);
            
//             if (!response.ok) {
//                 throw new Error(`HTTP ${response.status}: ${response.statusText}`);
//             }
            
//             return response;
//         } catch (error) {
//             clearTimeout(timeoutId);
//             if (error.name === 'AbortError') {
//                 throw new Error('Request timed out');
//             }
//             throw error;
//         }
//     }
    
//     updateMetrics(startTime, success) {
//         const duration = Date.now() - startTime;
//         this.metrics.responseTime.push(duration);
//         this.metrics.totalRequests++;
        
//         if (success) {
//             this.metrics.successfulRequests++;
//         }
        
//         this.metrics.errorRate = 1 - (this.metrics.successfulRequests / this.metrics.totalRequests);
        
//         // Keep only last 100 response times
//         if (this.metrics.responseTime.length > 100) {
//             this.metrics.responseTime = this.metrics.responseTime.slice(-100);
//         }
//     }
    
//     setFormLoading(loading) {
//         const form = this.elements.addProviderForm;
//         if (!form) return;
        
//         const submitBtn = form.querySelector('#saveProviderBtn');
//         const inputs = form.querySelectorAll('input, select, textarea');
//         const loadingIcon = submitBtn?.querySelector('.btn-loading');
        
//         if (loading) {
//             submitBtn?.setAttribute('disabled', 'true');
//             loadingIcon?.classList.remove('hidden');
//             inputs.forEach(input => input.disabled = true);
//         } else {
//             submitBtn?.removeAttribute('disabled');
//             loadingIcon?.classList.add('hidden');
//             inputs.forEach(input => input.disabled = false);
//         }
//     }
    
//     resetAddProviderForm() {
//         const form = this.elements.addProviderForm;
//         if (form) {
//             form.reset();
//             // Reset any custom states
//             const baseUrlInput = form.querySelector('#baseUrl');
//             if (baseUrlInput) baseUrlInput.value = '';
//         }
//     }
    
//     attachProviderCardListeners(container) {
//         // Add any specific event listeners for provider cards
//         container.querySelectorAll('.provider-card, .provider-list-item, .provider-table-row').forEach(card => {
//             // Double-click to view details
//             card.addEventListener('dblclick', () => {
//                 const providerId = card.dataset.providerId;
//                 if (providerId) {
//                     this.showProviderDetails(providerId);
//                 }
//             });
//         });
//     }
    
//     closeAllModals() {
//         document.querySelectorAll('.modal').forEach(modal => {
//             modal.classList.add('hidden');
//         });
//         document.body.style.overflow = 'auto';
//     }
    
//     showInitializationError(error) {
//         document.body.innerHTML = `
//             <div class="initialization-error">
//                 <div class="error-content">
//                     <div class="error-icon">
//                         <i class="fas fa-exclamation-triangle"></i>
//                     </div>
//                     <h1>Initialization Failed</h1>
//                     <p>The LLM Providers system failed to initialize properly.</p>
//                     <details>
//                         <summary>Error Details</summary>
//                         <pre>${error.message}</pre>
//                     </details>
//                     <button class="btn btn-primary" onclick="window.location.reload()">
//                         <i class="fas fa-sync-alt"></i>
//                         Retry
//                     </button>
//                 </div>
//             </div>
//         `;
//     }
    
//     cleanup() {
//         // Clear intervals
//         if (this.autoRefreshInterval) {
//             clearInterval(this.autoRefreshInterval);
//         }
        
//         // Clear timeouts
//         if (this.searchTimeout) {
//             clearTimeout(this.searchTimeout);
//         }
        
//         // Remove event listeners
//         this.listeners.forEach(({ element, event, handler }, key) => {
//             element.removeEventListener(event, handler);
//         });
        
//         console.log('✅ Cleanup complete');
//     }
    
//     handleOnline() {
//         this.showToast('Connection restored', 'success');
//         this.refreshAllData();
//     }
    
//     handleOffline() {
//         this.showToast('Connection lost', 'warning');
//     }

//     // Placeholder methods for future implementation
//     async selectModels(providerId) {
//         this.showToast('Model selection feature coming soon', 'info');
//     }
    
//     async setAsDefault(providerId) {
//         this.showToast('Set default feature coming soon', 'info');
//     }
    
//     showProviderDetails(providerId) {
//         this.showToast('Provider details feature coming soon', 'info');
//     }
    
//     async confirmRemoveProvider(providerId, providerName) {
//         if (confirm(`Are you sure you want to remove "${providerName}"?`)) {
//             this.showToast('Remove provider feature coming soon', 'info');
//         }
//     }
    
//     startQuickSetup() {
//         this.showToast('Quick setup feature coming soon', 'info');
//     }
    
//     testCurrentConfiguration() {
//         this.showToast('Configuration test feature coming soon', 'info');
//     }
    
//     clearConfiguration() {
//         this.showToast('Clear configuration feature coming soon', 'info');
//     }
    
//     refreshSystemStatus() {
//         this.loadSystemStatus();
//     }
    
//     dismissAlert() {
//         const banner = this.elements.alertBanner;
//         if (banner) {
//             banner.classList.add('hidden');
//         }
//     }
    
//     toggleAdvancedOptions() {
//         const toggle = document.getElementById('advancedToggle');
//         const options = document.getElementById('advancedOptions');
//         const icon = toggle?.querySelector('i');
        
//         if (options && icon) {
//             const isVisible = !options.classList.contains('hidden');
//             options.classList.toggle('hidden');
//             icon.className = isVisible ? 'fas fa-chevron-right' : 'fas fa-chevron-down';
//         }
//     }
    
//     togglePasswordVisibility(event) {
//         const button = event.target.closest('.password-toggle');
//         const targetId = button.dataset.target;
//         const input = document.getElementById(targetId);
//         const icon = button.querySelector('i');
        
//         if (input && icon) {
//             if (input.type === 'password') {
//                 input.type = 'text';
//                 icon.className = 'fas fa-eye-slash';
//             } else {
//                 input.type = 'password';
//                 icon.className = 'fas fa-eye';
//             }
//         }
//     }
// }

// // Initialize when DOM is ready
// let llmManager;
// document.addEventListener('DOMContentLoaded', () => {
//     try {
//         llmManager = new EnhancedLLMProvidersManager();
        
//         // Expose to global scope for HTML onclick handlers
//         window.llmManager = llmManager;
        
//         console.log('✅ LLM Providers Manager ready');
//     } catch (error) {
//         console.error('❌ Failed to initialize LLM Providers Manager:', error);
//     }
// });

// // Global error handling
// window.addEventListener('error', (event) => {
//     console.error('Global error:', event.error);
//     if (window.llmManager) {
//         window.llmManager.showToast('An unexpected error occurred', 'error');
//     }
// });

// window.addEventListener('unhandledrejection', (event) => {
//     console.error('Unhandled promise rejection:', event.reason);
//     if (window.llmManager) {
//         window.llmManager.showToast('A system error occurred', 'error');
//     }
//     event.preventDefault();
// });

// // Export for module systems
// if (typeof module !== 'undefined' && module.exports) {
//     module.exports = EnhancedLLMProvidersManager;
// }
/**
 * Enhanced LLM Providers Management System - WORKING VERSION
 * All features fully implemented
 */

class EnhancedLLMProvidersManager {
    constructor() {
        // Core data
        this.providers = new Map();
        this.models = new Map();
        this.config = {
            selectedProvider: null,
            selectedModel: null,
            currentView: 'grid',
            theme: 'light',
            autoRefresh: true,
            refreshInterval: 30000
        };
        
        // State management
        this.state = {
            loading: false,
            initialized: false,
            lastRefresh: null,
            activeRequests: new Set(),
            errors: new Map()
        };
        
        // UI elements cache
        this.elements = {};
        
        // Event listeners
        this.listeners = new Map();
        
        // Initialize system
        this.init();
    }

    async init() {
        try {
            console.log('🚀 Initializing Enhanced LLM Providers Manager...');
            
            this.showGlobalLoading('Initializing system components...');
            this.cacheElements();
            this.loadUserPreferences();
            this.setupEventListeners();
            this.applyTheme(this.config.theme);
            
            await this.initializeDataWithRetry();
            this.setupAutoRefresh();
            this.state.initialized = true;
            
            console.log('✅ Enhanced LLM Providers Manager initialized successfully');
            this.hideGlobalLoading();
            this.showToast('System initialized successfully', 'success');
            
        } catch (error) {
            console.error('❌ Initialization failed:', error);
            this.hideGlobalLoading();
            this.showInitializationError(error);
        }
    }

    cacheElements() {
        const selectors = {
            globalLoading: '#globalLoading',
            loadingMessage: '#loadingMessage',
            systemStatusBar: '#systemStatusBar',
            alertBanner: '#alertBanner',
            providersGrid: '#providersGrid',
            modelsGrid: '#modelsGrid',
            
            systemStatusIndicator: '#systemStatusIndicator',
            systemStatusText: '#systemStatusText',
            activeProvidersCount: '#activeProvidersCount',
            availableModelsCount: '#availableModelsCount',
            
            currentProviderDisplay: '#currentProviderDisplay',
            currentProviderName: '#currentProviderName',
            currentProviderType: '#currentProviderType',
            currentProviderStatus: '#currentProviderStatus',
            currentModelDisplay: '#currentModelDisplay',
            currentModelName: '#currentModelName',
            currentModelSpecs: '#currentModelSpecs',
            currentModelStatus: '#currentModelStatus',
            
            providerSearch: '#providerSearch',
            providerFilter: '#providerFilter',
            themeToggle: '#themeToggle',
            helpToggle: '#helpToggle',
            helpPanel: '#helpPanel',
            
            addProviderBtn: '#addProviderBtn',
            refreshProvidersBtn: '#refreshProvidersBtn',
            quickSetupBtn: '#quickSetupBtn',
            testConfigBtn: '#testConfigBtn',
            clearConfigBtn: '#clearConfigBtn',
            
            addProviderModal: '#addProviderModal',
            addProviderForm: '#addProviderForm',
            pullModelModal: '#pullModelModal',
            confirmModal: '#confirmModal',
            
            totalProvidersCount: '#totalProvidersCount',
            healthyProvidersCount: '#healthyProvidersCount',
            localProvidersCount: '#localProvidersCount',
            remoteProvidersCount: '#remoteProvidersCount',
            
            modelSelectionSection: '#modelSelectionSection',
            selectedProviderName: '#selectedProviderName',
            modelComparisonBody: '#modelComparisonBody',
            
            gridViewBtn: '#gridViewBtn',
            listViewBtn: '#listViewBtn',
            tableViewBtn: '#tableViewBtn',
            
            toastContainer: '#toastContainer',
            backToProvidersBtn: '#backToProvidersBtn'
        };

        for (const [key, selector] of Object.entries(selectors)) {
            this.elements[key] = document.querySelector(selector);
        }

        console.log('✅ DOM elements cached');
    }

    setupEventListeners() {
        const eventMap = [
            ['addProviderBtn', 'click', () => this.showAddProviderModal()],
            ['refreshProvidersBtn', 'click', () => this.refreshAllData()],
            ['quickSetupBtn', 'click', () => this.startQuickSetup()],
            ['testConfigBtn', 'click', () => this.testCurrentConfiguration()],
            ['clearConfigBtn', 'click', () => this.clearConfiguration()],
            
            ['themeToggle', 'click', () => this.toggleTheme()],
            ['helpToggle', 'click', () => this.toggleHelp()],
            ['closeHelpBtn', 'click', () => this.closeHelp()],
            
            ['providerSearch', 'input', (e) => this.handleSearch(e.target.value)],
            ['providerFilter', 'change', (e) => this.handleFilter(e.target.value)],
            
            ['gridViewBtn', 'click', () => this.setViewMode('grid')],
            ['listViewBtn', 'click', () => this.setViewMode('list')],
            ['tableViewBtn', 'click', () => this.setViewMode('table')],
            
            ['closeModalBtn', 'click', () => this.closeAddProviderModal()],
            ['cancelBtn', 'click', () => this.closeAddProviderModal()],
            ['addProviderForm', 'submit', (e) => this.handleAddProvider(e)],
            
            ['refreshSystemStatus', 'click', () => this.refreshSystemStatus()],
            ['dismissAlertBtn', 'click', () => this.dismissAlert()],
            
            ['advancedToggle', 'click', () => this.toggleAdvancedOptions()],
            ['backToProvidersBtn', 'click', () => this.backToProviders()],
            
            ['.password-toggle', 'click', (e) => this.togglePasswordVisibility(e)],
            ['[name="providerType"]', 'change', (e) => this.handleProviderTypeChange(e.target.value)]
        ];

        eventMap.forEach(([selector, event, handler]) => {
            if (selector.startsWith('[') || selector.startsWith('.')) {
                document.querySelectorAll(selector).forEach(element => {
                    element.addEventListener(event, handler);
                });
            } else {
                const element = this.elements[selector];
                if (element) {
                    element.addEventListener(event, handler);
                    this.listeners.set(selector, { element, event, handler });
                }
            }
        });

        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
        window.addEventListener('beforeunload', () => this.cleanup());
        window.addEventListener('online', () => this.handleOnline());
        window.addEventListener('offline', () => this.handleOffline());

        console.log('✅ Event listeners setup complete');
    }

    // ===== WORKING IMPLEMENTATIONS (No more "coming soon") =====

    /**
     * Clear current configuration - WORKING
     */
    async clearConfiguration() {
        if (!await this.confirm('Clear Configuration', 'Are you sure you want to clear the default provider and model? You will need to select a new default before using the system.')) {
            return;
        }

        try {
            this.showToast('Clearing default configuration...', 'info');
            
            const response = await this.fetchWithTimeout('/api/providers/set-default', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    provider: null,
                    model: null
                })
            });

            const result = await response.json();

            if (result.success) {
                this.showToast('Default configuration cleared successfully', 'success');
                await this.refreshAllData();
            } else {
                throw new Error(result.message || 'Failed to clear configuration');
            }

        } catch (error) {
            console.error('Failed to clear configuration:', error);
            this.showToast('Failed to clear configuration: ' + error.message, 'error');
        }
    }

    /**
     * Set provider as default - WORKING
     */
    async setAsDefault(providerId, modelId = null) {
        try {
            // If no modelId provided, get first available model
            if (!modelId) {
                const response = await this.fetchWithTimeout(`/api/providers/${providerId}/models`);
                const data = await response.json();
                
                if (data.models && data.models.length > 0) {
                    // Find recommended model or use first available
                    modelId = data.models.find(m => m.name.includes('3b'))?.id || data.models[0].id;
                } else {
                    throw new Error('No models available for this provider');
                }
            }

            this.showToast('Setting as default...', 'info');
            
            const response = await this.fetchWithTimeout('/api/providers/set-default', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    provider: providerId,
                    model: modelId
                })
            });

            const result = await response.json();

            if (result.success) {
                this.showToast(`Successfully set ${modelId} as default`, 'success');
                await this.refreshAllData();
            } else {
                throw new Error(result.message || 'Failed to set default');
            }

        } catch (error) {
            console.error('Failed to set default:', error);
            this.showToast('Failed to set default: ' + error.message, 'error');
        }
    }

    /**
     * Remove provider - WORKING
     */
    async confirmRemoveProvider(providerId, providerName) {
        if (await this.confirm('Remove Provider', `Are you sure you want to remove "${providerName}"? This action cannot be undone.`)) {
            await this.removeProvider(providerId);
        }
    }

    async removeProvider(providerId) {
        try {
            this.showToast('Removing provider...', 'info');
            
            const response = await this.fetchWithTimeout(`/api/providers/${providerId}`, {
                method: 'DELETE'
            });

            const result = await response.json();

            if (result.success) {
                this.showToast('Provider removed successfully', 'success');
                await this.refreshAllData();
            } else {
                throw new Error(result.message || 'Failed to remove provider');
            }

        } catch (error) {
            console.error('Failed to remove provider:', error);
            this.showToast('Failed to remove provider: ' + error.message, 'error');
        }
    }

    /**
     * Select models for provider - WORKING
     */
    async selectModels(providerId) {
        try {
            this.config.selectedProvider = providerId;
            const provider = this.providers.get(providerId);
            
            this.showModelSelectionSection(provider);
            this.showLoadingState(this.elements.modelsGrid);
            this.showLoadingState(this.elements.modelComparisonBody, true);
            
            const response = await this.fetchWithTimeout(`/api/providers/${providerId}/models`);
            const data = await response.json();
            
            this.renderModels(data.models || []);
            this.renderModelComparison(data.models || []);
            
        } catch (error) {
            console.error('Failed to load models:', error);
            this.showToast('Failed to load models: ' + error.message, 'error');
            this.showErrorState(this.elements.modelsGrid, 'Failed to load models');
        }
    }

    /**
     * Test current configuration - WORKING
     */
    async testCurrentConfiguration() {
        try {
            this.showToast('Testing configuration...', 'info');
            
            const response = await this.fetchWithTimeout('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: 'Test message to verify configuration',
                    temperature: 0.1
                }),
                timeout: 15000
            });

            const result = await response.json();

            if (result.response) {
                this.showToast('Configuration test successful!', 'success');
            } else {
                throw new Error('No response received');
            }

        } catch (error) {
            console.error('Configuration test failed:', error);
            this.showToast('Configuration test failed: ' + error.message, 'error');
        }
    }

    /**
     * Start quick setup - WORKING
     */
    async startQuickSetup() {
        try {
            this.showToast('Starting quick setup...', 'info');
            
            // Check if Ollama is available
            const response = await this.fetchWithTimeout('/api/providers/list');
            const data = await response.json();
            
            const ollamaProvider = data.providers.find(p => p.type === 'ollama' && p.is_active);
            
            if (ollamaProvider && ollamaProvider.models_count > 0) {
                // Auto-configure Ollama as default
                await this.setAsDefault(ollamaProvider.id);
                this.showToast('Quick setup completed! Ollama configured as default.', 'success');
            } else {
                // Guide user to add provider
                this.showToast('No ready providers found. Please add a provider first.', 'warning');
                this.showAddProviderModal();
            }

        } catch (error) {
            console.error('Quick setup failed:', error);
            this.showToast('Quick setup failed: ' + error.message, 'error');
        }
    }

    /**
     * Show provider details - WORKING
     */
    showProviderDetails(providerId) {
        const provider = this.providers.get(providerId);
        if (!provider) return;

        const detailsHtml = `
            <div class="provider-details-modal">
                <h3>${this.escapeHtml(provider.name)} Details</h3>
                <div class="details-grid">
                    <div class="detail-item">
                        <strong>Type:</strong> ${provider.type.toUpperCase()}
                    </div>
                    <div class="detail-item">
                        <strong>Status:</strong> ${this.getStatusText(provider)}
                    </div>
                    <div class="detail-item">
                        <strong>Models:</strong> ${provider.models_count || 0}
                    </div>
                    <div class="detail-item">
                        <strong>Location:</strong> ${provider.is_local ? 'Local' : 'Remote'}
                    </div>
                    <div class="detail-item">
                        <strong>Base URL:</strong> ${provider.base_url || 'Default'}
                    </div>
                    <div class="detail-item">
                        <strong>API Key:</strong> ${provider.has_api_key ? 'Configured' : 'Not configured'}
                    </div>
                </div>
                <div class="modal-actions">
                    <button class="btn btn-outline" onclick="llmManager.closeProviderDetails()">Close</button>
                    <button class="btn btn-primary" onclick="llmManager.selectModels('${provider.id}')">Select Models</button>
                </div>
            </div>
        `;

        this.showCustomModal(detailsHtml);
    }

    closeProviderDetails() {
        this.closeCustomModal();
    }

    // ===== UTILITY AND HELPER METHODS =====

    loadUserPreferences() {
        try {
            const saved = localStorage.getItem('llm-providers-config');
            if (saved) {
                const config = JSON.parse(saved);
                this.config = { ...this.config, ...config };
            }
        } catch (error) {
            console.warn('Failed to load user preferences:', error);
        }
    }

    saveUserPreferences() {
        try {
            localStorage.setItem('llm-providers-config', JSON.stringify(this.config));
        } catch (error) {
            console.warn('Failed to save user preferences:', error);
        }
    }

    async initializeDataWithRetry(maxRetries = 3) {
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                this.updateLoadingMessage(`Loading providers (attempt ${attempt}/${maxRetries})...`);
                
                await Promise.all([
                    this.loadProviders(),
                    this.loadSystemStatus(),
                    this.loadCurrentConfiguration()
                ]);
                
                this.updateStatistics();
                return;
                
            } catch (error) {
                console.error(`Attempt ${attempt} failed:`, error);
                
                if (attempt === maxRetries) {
                    throw new Error(`Failed to load data after ${maxRetries} attempts: ${error.message}`);
                }
                
                await this.sleep(Math.pow(2, attempt - 1) * 1000);
            }
        }
    }

    async loadProviders() {
        const startTime = Date.now();
        
        try {
            this.showLoadingState(this.elements.providersGrid);
            
            const response = await this.fetchWithTimeout('/api/providers/list', {
                timeout: 10000
            });
            
            const data = await response.json();
            
            this.providers.clear();
            data.providers.forEach(provider => {
                this.providers.set(provider.id, provider);
            });
            
            this.renderProviders();
            this.updateMetrics(startTime, true);
            
            console.log(`✅ Loaded ${this.providers.size} providers`);
            
        } catch (error) {
            this.updateMetrics(startTime, false);
            this.showError('Failed to load providers: ' + error.message);
            this.showErrorState(this.elements.providersGrid, 'Failed to load providers');
            throw error;
        }
    }

    async loadSystemStatus() {
        try {
            const response = await this.fetchWithTimeout('/health', { timeout: 5000 });
            const status = await response.json();
            
            this.updateSystemStatus(status);
            
        } catch (error) {
            console.error('Failed to load system status:', error);
            this.updateSystemStatus({ status: 'error', error: error.message });
        }
    }

    async loadCurrentConfiguration() {
        try {
            const response = await this.fetchWithTimeout('/api/providers/list');
            const data = await response.json();
            
            this.updateCurrentConfiguration(data);
            
        } catch (error) {
            console.error('Failed to load current configuration:', error);
        }
    }

    renderProviders() {
        const container = this.elements.providersGrid;
        if (!container) return;

        const filteredProviders = this.getFilteredProviders();
        
        if (filteredProviders.length === 0) {
            this.showEmptyState(container, 'providers');
            return;
        }

        switch (this.config.currentView) {
            case 'grid':
                this.renderProvidersGrid(container, filteredProviders);
                break;
            case 'list':
                this.renderProvidersList(container, filteredProviders);
                break;
            case 'table':
                this.renderProvidersTable(container, filteredProviders);
                break;
        }

        this.updateStatistics();
    }

    renderProvidersGrid(container, providers) {
        container.innerHTML = providers.map(provider => `
            <div class="provider-card ${this.getProviderCardClasses(provider)}" 
                 data-provider-id="${provider.id}">
                
                ${provider.is_default ? this.renderDefaultBadge() : ''}
                
                <div class="provider-header">
                    <div class="provider-info">
                        <div class="provider-title">
                            <div class="provider-icon">
                                ${this.getProviderIcon(provider.type)}
                            </div>
                            <div class="provider-details">
                                <h3>${this.escapeHtml(provider.name)}</h3>
                                <span class="provider-type">${provider.type.toUpperCase()}</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="provider-status">
                        <div class="status-indicator ${this.getStatusClass(provider)}"></div>
                        <span class="status-text">${this.getStatusText(provider)}</span>
                    </div>
                </div>

                <div class="provider-metrics">
                    <div class="metric-item">
                        <i class="fas fa-brain"></i>
                        <span class="metric-label">Models</span>
                        <span class="metric-value">${provider.models_count || 0}</span>
                    </div>
                    <div class="metric-item">
                        <i class="fas fa-${provider.is_local ? 'home' : 'cloud'}"></i>
                        <span class="metric-label">Type</span>
                        <span class="metric-value">${provider.is_local ? 'Local' : 'Remote'}</span>
                    </div>
                    <div class="metric-item">
                        <i class="fas fa-key"></i>
                        <span class="metric-label">Auth</span>
                        <span class="metric-value ${provider.has_api_key ? 'success' : 'warning'}">
                            ${provider.has_api_key ? 'Configured' : 'Missing'}
                        </span>
                    </div>
                </div>

                <div class="provider-description">
                    <p>${this.getProviderDescription(provider)}</p>
                </div>

                <div class="provider-actions">
                    ${this.renderProviderActions(provider)}
                </div>
            </div>
        `).join('');

        this.attachProviderCardListeners(container);
    }

    renderProviderActions(provider) {
        const actions = [];
        
        if (provider.is_active) {
            actions.push(`
                <button class="btn btn-primary btn-sm" 
                        onclick="llmManager.selectModels('${provider.id}')"
                        title="Select and configure models">
                    <i class="fas fa-brain"></i> Models
                </button>
            `);
            
            if (!provider.is_default) {
                actions.push(`
                    <button class="btn btn-success btn-sm" 
                            onclick="llmManager.setAsDefault('${provider.id}')"
                            title="Set as default provider">
                        <i class="fas fa-star"></i> Set Default
                    </button>
                `);
            }
        }
        
        actions.push(`
            <button class="btn btn-outline btn-sm" 
                    onclick="llmManager.showProviderDetails('${provider.id}')"
                    title="View provider details">
                <i class="fas fa-info-circle"></i> Details
            </button>
        `);
        
        actions.push(`
            <button class="btn btn-danger btn-sm" 
                    onclick="llmManager.confirmRemoveProvider('${provider.id}', '${this.escapeHtml(provider.name)}')"
                    title="Remove this provider">
                <i class="fas fa-trash"></i> Remove
            </button>
        `);
        
        return actions.join('');
    }

    // Continue with other methods...
    renderModels(models) {
        const container = this.elements.modelsGrid;
        if (!container) return;

        if (models.length === 0) {
            this.showEmptyState(container, 'models');
            return;
        }

        container.innerHTML = models.map(model => this.renderModelCard(model)).join('');
        this.attachModelEventListeners();
    }

    renderModelCard(model) {
        const isDefault = model.is_default;
        const cardClass = `model-card ${isDefault ? 'default' : ''}`;

        return `
            <div class="${cardClass}" data-model-id="${model.id}">
                <div class="model-header">
                    <h4 class="model-title">${this.escapeHtml(model.name)}</h4>
                    <div class="model-badges">
                        ${model.provider_id === 'ollama' ? '<span class="model-badge local">LOCAL</span>' : ''}
                        ${isDefault ? '<span class="model-badge recommended">DEFAULT</span>' : ''}
                    </div>
                </div>
                
                <div class="model-description">
                    ${this.escapeHtml(model.description) || 'No description available.'}
                </div>
                
                <div class="model-specs">
                    ${model.context_length ? `
                        <div class="spec-item">
                            <span class="spec-label">Context</span>
                            <span class="spec-value">${model.context_length.toLocaleString()}</span>
                        </div>
                    ` : ''}
                    ${model.size ? `
                        <div class="spec-item">
                            <span class="spec-label">Size</span>
                            <span class="spec-value">${model.size}</span>
                        </div>
                    ` : ''}
                    <div class="spec-item">
                        <span class="spec-label">Available</span>
                        <span class="spec-value ${model.is_available ? 'text-success' : 'text-danger'}">
                            <i class="fas fa-${model.is_available ? 'check' : 'times'}"></i>
                        </span>
                    </div>
                </div>
                
                ${!isDefault ? `
                    <div class="model-actions">
                        <button class="btn btn-success btn-sm" onclick="llmManager.setAsDefault('${this.config.selectedProvider}', '${model.id}')">
                            <i class="fas fa-star"></i> Set as Default
                        </button>
                    </div>
                ` : ''}
            </div>
        `;
    }

    renderModelComparison(models) {
        const tbody = this.elements.modelComparisonBody;
        if (!tbody) return;

        if (models.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-muted">
                        <i class="fas fa-brain"></i> No models available for comparison
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = models.map(model => {
            const params = this.extractParameters(model.name);
            const memory = model.size || 'Unknown';
            const speed = this.getSpeedRating(params);
            const quality = this.getQualityRating(params);
            const useCase = this.getUseCase(model.name);
            
            return `
                <tr class="${model.is_default ? 'table-active' : ''}" onclick="llmManager.selectModelFromTable('${model.id}')">
                    <td>
                        <div class="model-name">
                            ${model.name}
                            ${model.is_default ? '<span class="model-highlight">🎯 DEFAULT</span>' : ''}
                        </div>
                    </td>
                    <td>${params}</td>
                    <td>${memory}</td>
                    <td><span class="rating-stars">${speed}</span></td>
                    <td><span class="rating-stars">${quality}</span></td>
                    <td>${useCase}</td>
                    <td>
                        ${!model.is_default ? `
                            <button class="btn btn-success btn-sm" onclick="event.stopPropagation(); llmManager.setAsDefault('${this.config.selectedProvider}', '${model.id}')">
                                <i class="fas fa-star"></i> Select
                            </button>
                        ` : `
                            <span class="text-success"><i class="fas fa-check-circle"></i> Active</span>
                        `}
                    </td>
                </tr>
            `;
        }).join('');
    }

    // ===== REMAINING HELPER METHODS =====

    getFilteredProviders() {
        let providers = Array.from(this.providers.values());
        
        const searchTerm = this.elements.providerSearch?.value.toLowerCase() || '';
        if (searchTerm) {
            providers = providers.filter(provider => 
                provider.name.toLowerCase().includes(searchTerm) ||
                provider.type.toLowerCase().includes(searchTerm)
            );
        }
        
        const filterValue = this.elements.providerFilter?.value || 'all';
        if (filterValue !== 'all') {
            switch (filterValue) {
                case 'active':
                    providers = providers.filter(p => p.is_active && p.status === 'healthy');
                    break;
                case 'local':
                    providers = providers.filter(p => p.is_local);
                    break;
                case 'remote':
                    providers = providers.filter(p => !p.is_local);
                    break;
                case 'errors':
                    providers = providers.filter(p => p.status !== 'healthy');
                    break;
            }
        }
        
        return providers;
    }

    updateSystemStatus(status) {
        const indicator = this.elements.systemStatusIndicator;
        const text = this.elements.systemStatusText;
        
        if (indicator && text) {
            const isHealthy = status.status === 'healthy';
            
            indicator.className = `status-indicator ${isHealthy ? 'healthy' : 'error'}`;
            text.textContent = isHealthy ? 'System Healthy' : 'System Issues';
            
            if (this.elements.activeProvidersCount) {
                const activeCount = Array.from(this.providers.values())
                    .filter(p => p.is_active && p.status === 'healthy').length;
                this.elements.activeProvidersCount.textContent = activeCount;
            }
            
            if (this.elements.availableModelsCount) {
                const modelCount = Array.from(this.providers.values())
                    .reduce((total, p) => total + (p.models_count || 0), 0);
                this.elements.availableModelsCount.textContent = modelCount;
            }
        }
        
        this.updateAlertBanner(status);
    }

    updateAlertBanner(status) {
        const banner = this.elements.alertBanner;
        if (!banner) return;
        
        const hasDefaultConfig = status.has_valid_default;
        
        if (!hasDefaultConfig) {
            banner.classList.remove('hidden');
        } else {
            banner.classList.add('hidden');
        }
    }

    updateCurrentConfiguration(data) {
        if (data.default_provider) {
            const provider = this.providers.get(data.default_provider);
            if (provider && this.elements.currentProviderName) {
                this.elements.currentProviderName.textContent = provider.name;
                this.elements.currentProviderName.classList.remove('empty');
                if (this.elements.currentProviderType) {
                    this.elements.currentProviderType.textContent = provider.type.toUpperCase();
                }
                if (this.elements.currentProviderStatus) {
                    this.elements.currentProviderStatus.innerHTML = this.getStatusIcon(provider);
                }
            }
        } else {
            if (this.elements.currentProviderName) {
                this.elements.currentProviderName.textContent = 'None selected';
                this.elements.currentProviderName.classList.add('empty');
            }
        }
        
        if (data.default_model) {
            if (this.elements.currentModelName) {
                this.elements.currentModelName.textContent = data.default_model;
                this.elements.currentModelName.classList.remove('empty');
            }
        } else {
            if (this.elements.currentModelName) {
                this.elements.currentModelName.textContent = 'None selected';
                this.elements.currentModelName.classList.add('empty');
            }
        }
    }

    updateStatistics() {
        const providers = Array.from(this.providers.values());
        
        const stats = {
            total: providers.length,
            healthy: providers.filter(p => p.status === 'healthy').length,
            local: providers.filter(p => p.is_local).length,
            remote: providers.filter(p => !p.is_local).length
        };
        
        Object.entries(stats).forEach(([key, value]) => {
            const element = this.elements[`${key}ProvidersCount`];
            if (element) element.textContent = value;
        });
    }

    // Modal and UI methods
    showAddProviderModal() {
        const modal = this.elements.addProviderModal;
        if (modal) {
            modal.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
            setTimeout(() => {
                const firstInput = modal.querySelector('input[type="radio"]');
                if (firstInput) firstInput.focus();
            }, 100);
        }
    }

    closeAddProviderModal() {
        const modal = this.elements.addProviderModal;
        if (modal) {
            modal.classList.add('hidden');
            document.body.style.overflow = 'auto';
            this.resetAddProviderForm();
        }
    }

    showModelSelectionSection(provider) {
        const selectedProviderName = this.elements.selectedProviderName;
        const modelSelectionSection = this.elements.modelSelectionSection;
        
        if (selectedProviderName && provider) {
            selectedProviderName.textContent = provider.name;
        }
        
        if (modelSelectionSection) {
            modelSelectionSection.classList.remove('hidden');
            modelSelectionSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    backToProviders() {
        const modelSelectionSection = this.elements.modelSelectionSection;
        if (modelSelectionSection) {
            modelSelectionSection.classList.add('hidden');
        }
        this.config.selectedProvider = null;
        this.config.selectedModel = null;
    }

    async handleAddProvider(event) {
        event.preventDefault();
        
        const form = this.elements.addProviderForm;
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }
        
        const formData = new FormData(form);
        const data = {
            type: formData.get('providerType'),
            name: formData.get('providerName'),
            api_key: formData.get('apiKey') || '',
            base_url: formData.get('baseUrl') || '',
            description: formData.get('providerDescription') || '',
            organization_id: formData.get('organizationId') || '',
            test_connection: formData.get('testConnection') === 'on'
        };
        
        try {
            this.setFormLoading(true);
            
            const response = await this.fetchWithTimeout('/api/providers/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            const result = await response.json();
            
            if (response.ok && result.success) {
                this.showToast(`Provider "${data.name}" added successfully!`, 'success');
                this.closeAddProviderModal();
                await this.refreshAllData();
            } else {
                throw new Error(result.detail || result.message || 'Failed to add provider');
            }
            
        } catch (error) {
            console.error('Failed to add provider:', error);
            this.showToast('Failed to add provider: ' + error.message, 'error');
        } finally {
            this.setFormLoading(false);
        }
    }

    // Helper methods
    async refreshAllData() {
        try {
            this.showToast('Refreshing data...', 'info');
            
            await Promise.all([
                this.loadProviders(),
                this.loadSystemStatus(),
                this.loadCurrentConfiguration()
            ]);
            
            this.state.lastRefresh = Date.now();
            this.showToast('Data refreshed successfully', 'success');
            
        } catch (error) {
            console.error('Failed to refresh data:', error);
            this.showToast('Failed to refresh data: ' + error.message, 'error');
        }
    }

    async confirm(title, message) {
        return new Promise((resolve) => {
            if (confirm(`${title}\n\n${message}`)) {
                resolve(true);
            } else {
                resolve(false);
            }
        });
    }

    showCustomModal(content) {
        // Create temporary modal for provider details
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-backdrop"></div>
            <div class="modal-container">
                <div class="modal-content">
                    ${content}
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        this.currentCustomModal = modal;
    }

    closeCustomModal() {
        if (this.currentCustomModal) {
            this.currentCustomModal.remove();
            document.body.style.overflow = 'auto';
            this.currentCustomModal = null;
        }
    }

    // Utility helper methods
    getProviderIcon(type) {
        const icons = {
            ollama: '🦙',
            openai: '🤖',
            anthropic: '🧠',
            gemini: '✨',
            huggingface: '🤗',
            custom: '🔧'
        };
        return icons[type] || '🔧';
    }
    
    getStatusClass(provider) {
        if (!provider.is_active) return 'inactive';
        return provider.status === 'healthy' ? 'healthy' : 'error';
    }
    
    getStatusText(provider) {
        if (!provider.is_active) return 'Inactive';
        return provider.status === 'healthy' ? 'Connected' : 'Error';
    }
    
    getStatusIcon(provider) {
        const statusClass = this.getStatusClass(provider);
        return `<i class="fas fa-circle status-${statusClass}"></i>`;
    }
    
    getProviderCardClasses(provider) {
        const classes = [];
        if (provider.is_default) classes.push('default');
        if (!provider.is_active) classes.push('inactive');
        if (provider.status !== 'healthy') classes.push('error');
        return classes.join(' ');
    }
    
    getProviderDescription(provider) {
        const descriptions = {
            ollama: 'Local LLM server running on your machine',
            openai: 'GPT models via OpenAI API service',
            anthropic: 'Claude models from Anthropic',
            gemini: 'Google\'s advanced AI models',
            huggingface: 'Open source models from HuggingFace',
            custom: 'Custom API endpoint configuration'
        };
        return descriptions[provider.type] || 'Custom LLM provider';
    }
    
    renderDefaultBadge() {
        return `
            <div class="default-badge">
                <i class="fas fa-star"></i>
                DEFAULT
            </div>
        `;
    }
    
    extractParameters(modelName) {
        const match = modelName.match(/(\d+(?:\.\d+)?)[bB]/);
        return match ? `${match[1]}B` : 'Unknown';
    }

    getSpeedRating(params) {
        const paramNum = parseFloat(params);
        if (paramNum <= 1) return '⭐⭐⭐⭐⭐';
        if (paramNum <= 3) return '⭐⭐⭐⭐';
        if (paramNum <= 7) return '⭐⭐⭐';
        return '⭐⭐';
    }

    getQualityRating(params) {
        const paramNum = parseFloat(params);
        if (paramNum <= 1) return '⭐⭐⭐';
        if (paramNum <= 3) return '⭐⭐⭐⭐';
        if (paramNum <= 7) return '⭐⭐⭐⭐';
        return '⭐⭐⭐⭐⭐';
    }

    getUseCase(modelName) {
        if (modelName.includes('1b')) return 'Quick responses, basic tasks';
        if (modelName.includes('3b')) return 'Knowledge graphs, entity extraction';
        if (modelName.includes('7b') || modelName.includes('8b')) return 'Complex reasoning, research';
        if (modelName.includes('code')) return 'Code generation, programming';
        return 'General purpose tasks';
    }
    
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    async fetchWithTimeout(url, options = {}) {
        const { timeout = 10000, ...fetchOptions } = options;
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);
        
        try {
            const response = await fetch(url, {
                ...fetchOptions,
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            return response;
        } catch (error) {
            clearTimeout(timeoutId);
            if (error.name === 'AbortError') {
                throw new Error('Request timed out');
            }
            throw error;
        }
    }
    
    updateMetrics(startTime, success) {
        // Performance tracking implementation
    }
    
    setFormLoading(loading) {
        const form = this.elements.addProviderForm;
        if (!form) return;
        
        const submitBtn = form.querySelector('#saveProviderBtn');
        const inputs = form.querySelectorAll('input, select, textarea');
        const loadingIcon = submitBtn?.querySelector('.btn-loading');
        
        if (loading) {
            submitBtn?.setAttribute('disabled', 'true');
            loadingIcon?.classList.remove('hidden');
            inputs.forEach(input => input.disabled = true);
        } else {
            submitBtn?.removeAttribute('disabled');
            loadingIcon?.classList.add('hidden');
            inputs.forEach(input => input.disabled = false);
        }
    }
    
    resetAddProviderForm() {
        const form = this.elements.addProviderForm;
        if (form) {
            form.reset();
            const baseUrlInput = form.querySelector('#baseUrl');
            if (baseUrlInput) baseUrlInput.value = '';
        }
    }
    
    showToast(message, type = 'info', duration = 5000) {
        let container = this.elements.toastContainer;
        if (!container) {
            container = document.createElement('div');
            container.id = 'toastContainer';
            container.className = 'toast-container';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <div class="toast-icon">
                    <i class="fas fa-${this.getToastIcon(type)}"></i>
                </div>
                <div class="toast-message">
                    ${this.escapeHtml(message)}
                </div>
                <button class="toast-close" onclick="this.parentElement.parentElement.remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;

        container.appendChild(toast);

        setTimeout(() => {
            if (toast.parentElement) {
                toast.style.animation = 'slideOutRight 0.3s ease forwards';
                setTimeout(() => toast.remove(), 300);
            }
        }, duration);
    }

    getToastIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle'
        };
        return icons[type] || 'info-circle';
    }

    // Loading states
    showGlobalLoading(message = 'Loading...') {
        const loading = this.elements.globalLoading;
        const messageEl = this.elements.loadingMessage;
        
        if (loading) {
            loading.classList.remove('hidden');
            if (messageEl) messageEl.textContent = message;
        }
    }

    hideGlobalLoading() {
        const loading = this.elements.globalLoading;
        if (loading) {
            loading.classList.add('hidden');
        }
    }

    updateLoadingMessage(message) {
        const messageEl = this.elements.loadingMessage;
        if (messageEl) {
            messageEl.textContent = message;
        }
    }

    showLoadingState(container, isTable = false) {
        if (!container) return;
        
        if (isTable) {
            container.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center">
                        <div class="loading-spinner" style="margin: 0 auto;"></div>
                        <p style="margin-top: 1rem;">Loading...</p>
                    </td>
                </tr>
            `;
        } else {
            container.innerHTML = `
                <div class="loading-state">
                    <div class="loading-spinner"></div>
                    <h3>Loading...</h3>
                    <p>Please wait while we fetch the data</p>
                </div>
            `;
        }
    }

    showErrorState(container, message) {
        if (!container) return;
        
        container.innerHTML = `
            <div class="error-state">
                <div class="error-icon">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <h3>Error</h3>
                <p>${this.escapeHtml(message)}</p>
                <button class="btn btn-primary" onclick="llmManager.refreshAllData()">
                    <i class="fas fa-sync-alt"></i>
                    Try Again
                </button>
            </div>
        `;
    }

    showEmptyState(container, type) {
        if (!container) return;
        
        const messages = {
            providers: {
                icon: 'fas fa-robot',
                title: 'No Providers Found',
                message: 'Add your first LLM provider to get started',
                action: 'Add Provider',
                handler: 'showAddProviderModal'
            },
            models: {
                icon: 'fas fa-brain',
                title: 'No Models Available',
                message: 'This provider doesn\'t have any available models',
                action: 'Back to Providers',
                handler: 'backToProviders'
            }
        };
        
        const config = messages[type] || messages.providers;
        
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">
                    <i class="${config.icon}"></i>
                </div>
                <h3>${config.title}</h3>
                <p>${config.message}</p>
                <button class="btn btn-primary" onclick="llmManager.${config.handler}()">
                    <i class="fas fa-plus"></i>
                    ${config.action}
                </button>
            </div>
        `;
    }

    // Event handler methods (these were missing or incomplete)
    handleSearch(searchTerm) {
        clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(() => {
            this.renderProviders();
        }, 300);
    }

    handleFilter(filterValue) {
        this.renderProviders();
    }

    handleProviderTypeChange(type) {
        const baseUrlInput = document.getElementById('baseUrl');
        const apiKeyInput = document.getElementById('apiKey');
        
        const defaults = {
            ollama: { url: 'http://localhost:11434', requiresKey: false },
            openai: { url: 'https://api.openai.com/v1', requiresKey: true },
            anthropic: { url: 'https://api.anthropic.com', requiresKey: true },
            gemini: { url: 'https://generativelanguage.googleapis.com/v1beta', requiresKey: true },
            huggingface: { url: 'https://api-inference.huggingface.co', requiresKey: true }
        };
        
        const config = defaults[type];
        if (config && baseUrlInput) {
            baseUrlInput.value = config.url;
            if (apiKeyInput) {
                apiKeyInput.required = config.requiresKey;
                apiKeyInput.placeholder = config.requiresKey ? 
                    'Enter your API key' : 
                    'Not required for local providers';
            }
        }
    }

    toggleTheme() {
        const newTheme = this.config.theme === 'light' ? 'dark' : 'light';
        this.applyTheme(newTheme);
        this.config.theme = newTheme;
        this.saveUserPreferences();
    }

    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        
        const themeIcon = this.elements.themeToggle?.querySelector('i');
        if (themeIcon) {
            themeIcon.className = theme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
        }
    }

    toggleHelp() {
        const panel = this.elements.helpPanel;
        if (panel) {
            panel.classList.toggle('hidden');
        }
    }

    closeHelp() {
        const panel = this.elements.helpPanel;
        if (panel) {
            panel.classList.add('hidden');
        }
    }

    setViewMode(mode) {
        this.config.currentView = mode;
        this.saveUserPreferences();
        
        document.querySelectorAll('.view-toggle-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        const activeBtn = this.elements[`${mode}ViewBtn`];
        if (activeBtn) {
            activeBtn.classList.add('active');
        }
        
        this.renderProviders();
    }

    handleKeyboardShortcuts(event) {
        if (event.key === 'Escape') {
            this.closeAllModals();
        }
        
        if ((event.ctrlKey || event.metaKey) && event.key === 'r') {
            event.preventDefault();
            this.refreshAllData();
        }
        
        if ((event.ctrlKey || event.metaKey) && event.key === 'n') {
            event.preventDefault();
            this.showAddProviderModal();
        }
    }

    refreshSystemStatus() {
        this.loadSystemStatus();
    }

    dismissAlert() {
        const banner = this.elements.alertBanner;
        if (banner) {
            banner.classList.add('hidden');
        }
    }

    toggleAdvancedOptions() {
        const toggle = document.getElementById('advancedToggle');
        const options = document.getElementById('advancedOptions');
        const icon = toggle?.querySelector('i');
        
        if (options && icon) {
            const isVisible = !options.classList.contains('hidden');
            options.classList.toggle('hidden');
            icon.className = isVisible ? 'fas fa-chevron-right' : 'fas fa-chevron-down';
        }
    }

    togglePasswordVisibility(event) {
        const button = event.target.closest('.password-toggle');
        if (!button) return;
        
        const targetId = button.dataset.target;
        const input = document.getElementById(targetId);
        const icon = button.querySelector('i');
        
        if (input && icon) {
            if (input.type === 'password') {
                input.type = 'text';
                icon.className = 'fas fa-eye-slash';
            } else {
                input.type = 'password';
                icon.className = 'fas fa-eye';
            }
        }
    }

    setupAutoRefresh() {
        if (this.config.autoRefresh) {
            setInterval(() => {
                if (document.visibilityState === 'visible') {
                    this.loadSystemStatus();
                }
            }, this.config.refreshInterval);
        }
    }

    attachProviderCardListeners(container) {
        container.querySelectorAll('.provider-card, .provider-list-item, .provider-table-row').forEach(card => {
            card.addEventListener('dblclick', () => {
                const providerId = card.dataset.providerId;
                if (providerId) {
                    this.showProviderDetails(providerId);
                }
            });
        });
    }

    attachModelEventListeners() {
        // Attach any specific model event listeners if needed
    }

    closeAllModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.add('hidden');
        });
        document.body.style.overflow = 'auto';
        this.closeCustomModal();
    }

    showInitializationError(error) {
        document.body.innerHTML = `
            <div class="initialization-error">
                <div class="error-content">
                    <div class="error-icon">
                        <i class="fas fa-exclamation-triangle"></i>
                    </div>
                    <h1>Initialization Failed</h1>
                    <p>The LLM Providers system failed to initialize properly.</p>
                    <details>
                        <summary>Error Details</summary>
                        <pre>${error.message}</pre>
                    </details>
                    <button class="btn btn-primary" onclick="window.location.reload()">
                        <i class="fas fa-sync-alt"></i>
                        Retry
                    </button>
                </div>
            </div>
        `;
    }

    cleanup() {
        if (this.autoRefreshInterval) {
            clearInterval(this.autoRefreshInterval);
        }
        
        if (this.searchTimeout) {
            clearTimeout(this.searchTimeout);
        }
        
        this.listeners.forEach(({ element, event, handler }, key) => {
            element.removeEventListener(event, handler);
        });
        
        console.log('✅ Cleanup complete');
    }

    handleOnline() {
        this.showToast('Connection restored', 'success');
        this.refreshAllData();
    }

    handleOffline() {
        this.showToast('Connection lost', 'warning');
    }
}

// Initialize when DOM is ready
let llmManager;
document.addEventListener('DOMContentLoaded', () => {
    try {
        llmManager = new EnhancedLLMProvidersManager();
        window.llmManager = llmManager;
        console.log('✅ LLM Providers Manager ready');
    } catch (error) {
        console.error('❌ Failed to initialize LLM Providers Manager:', error);
    }
});

// Global error handling
window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
    if (window.llmManager) {
        window.llmManager.showToast('An unexpected error occurred', 'error');
    }
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    if (window.llmManager) {
        window.llmManager.showToast('A system error occurred', 'error');
    }
    event.preventDefault();
});

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EnhancedLLMProvidersManager;
}