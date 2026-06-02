/**
 * Live Demo Manager - Complete Implementation
 * Handles 3D visualization, text processing, and LLM integration
 * @version 2.0.0
 */

class LiveDemoManager {
    constructor() {
        // Core properties
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.graph = {
            nodes: new Map(),
            edges: new Map(),
            clusters: new Map()
        };
        
        // Processing state
        this.processing = {
            active: false,
            stage: 0,
            startTime: null,
            cancelRequested: false
        };
        
        // UI elements cache
        this.elements = {};
        
        // Configuration
        this.config = {
            temperature: 0.7,
            maxTokens: 2048,
            entityThreshold: 0.8,
            maxEntities: 50,
            layout: 'force',
            enableParticles: true,
            enableGlow: true,
            enableAnimation: true
        };
        
        // Statistics
        this.stats = {
            entitiesExtracted: 0,
            relationshipsFound: 0,
            graphsGenerated: 0,
            processingTime: 0
        };
        
        this.init();
    }

    async init() {
        try {
            console.log('🚀 Initializing Live Demo Manager...');
            
            this.showGlobalLoading('Initializing components...');
            this.cacheElements();
            this.setupEventListeners();
            this.initializeThreeJS();
            await this.loadConfiguration();
            this.setupFileHandling();
            this.startHeroAnimation();
            
            console.log('✅ Live Demo Manager initialized');
            this.hideGlobalLoading();
            this.showToast('Demo ready! Enter text to begin analysis.', 'success');
            
        } catch (error) {
            console.error('❌ Initialization failed:', error);
            this.hideGlobalLoading();
            this.showError('Failed to initialize demo: ' + error.message);
        }
    }

    cacheElements() {
        const selectors = {
            // Main containers
            globalLoading: '#globalLoading',
            loadingMessage: '#loadingMessage',
            loadingProgress: '#loadingProgress',
            loadingPercent: '#loadingPercent',
            
            // Hero section
            entitiesExtracted: '#entitiesExtracted',
            relationshipsFound: '#relationshipsFound',
            graphsGenerated: '#graphsGenerated',
            heroGraphPreview: '#heroGraphPreview',
            
            // Navigation
            modelSelector: '#modelSelector',
            themeToggle: '#themeToggle',
            helpToggle: '#helpToggle',
            helpPanel: '#helpPanel',
            
            // Configuration
            configPanel: '#configPanel',
            configContent: '#configContent',
            toggleConfigPanel: '#toggleConfigPanel',
            currentProvider: '#currentProvider',
            currentModel: '#currentModel',
            modelStatusIndicator: '#modelStatusIndicator',
            statusText: '#statusText',
            
            // Settings
            temperatureSlider: '#temperatureSlider',
            temperatureValue: '#temperatureValue',
            maxTokensInput: '#maxTokensInput',
            entityThreshold: '#entityThreshold',
            thresholdValue: '#thresholdValue',
            maxEntities: '#maxEntities',
            
            // Input section
            textInput: '#textInput',
            characterCount: '#characterCount',
            wordCount: '#wordCount',
            estimatedTokens: '#estimatedTokens',
            uploadArea: '#uploadArea',
            fileInput: '#fileInput',
            uploadedFiles: '#uploadedFiles',
            
            // Buttons
            startDemoBtn: '#startDemoBtn',
            uploadTextBtn: '#uploadTextBtn',
            clearTextBtn: '#clearTextBtn',
            sampleTextBtn: '#sampleTextBtn',
            pasteBtn: '#pasteBtn',
            browseFilesBtn: '#browseFilesBtn',
            analyzeBtn: '#analyzeBtn',
            streamBtn: '#streamBtn',
            testModelBtn: '#testModelBtn',
            configureModelBtn: '#configureModelBtn',
            
            // Processing
            processingSection: '#processingSection',
            cancelProcessingBtn: '#cancelProcessingBtn',
            processingTime: '#processingTime',
            entitiesFound: '#entitiesFound',
            
            // Visualization
            visualizationSection: '#visualizationSection',
            graphCanvas: '#graphCanvas',
            layersList: '#layersList',
            filtersContainer: '#filtersContainer',
            nodeInfo: '#nodeInfo',
            nodeCount: '#nodeCount',
            edgeCount: '#edgeCount',
            clusterCount: '#clusterCount',
            fpsCounter: '#fpsCounter',
            renderTime: '#renderTime',
            
            // Results
            resultsSection: '#resultsSection',
            entityTypes: '#entityTypes',
            relationshipTypes: '#relationshipTypes',
            insightsList: '#insightsList',
            statsBreakdown: '#statsBreakdown',
            entitiesTable: '#entitiesTable',
            relationshipsTable: '#relationshipsTable',
            
            // Controls
            resetViewBtn: '#resetViewBtn',
            fullscreenBtn: '#fullscreenBtn',
            exportBtn: '#exportBtn',
            shareBtn: '#shareBtn',
            
            // Modals
            uploadModal: '#uploadModal',
            shareModal: '#shareModal',
            toastContainer: '#toastContainer'
        };

        for (const [key, selector] of Object.entries(selectors)) {
            this.elements[key] = document.querySelector(selector);
        }

        console.log('✅ Elements cached');
    }

    setupEventListeners() {
        // Hero actions
        this.elements.startDemoBtn?.addEventListener('click', () => this.startDemo());
        this.elements.uploadTextBtn?.addEventListener('click', () => this.showUploadModal());
        
        // Configuration panel
        this.elements.toggleConfigPanel?.addEventListener('click', () => this.toggleConfigPanel());
        this.elements.testModelBtn?.addEventListener('click', () => this.testModel());
        this.elements.configureModelBtn?.addEventListener('click', () => this.configureModel());
        
        // Text input
        this.elements.textInput?.addEventListener('input', (e) => this.updateTextStats(e.target.value));
        this.elements.clearTextBtn?.addEventListener('click', () => this.clearText());
        this.elements.sampleTextBtn?.addEventListener('click', () => this.loadSampleText());
        this.elements.pasteBtn?.addEventListener('click', () => this.pasteText());
        
        // File handling
        this.elements.browseFilesBtn?.addEventListener('click', () => this.elements.fileInput?.click());
        this.elements.fileInput?.addEventListener('change', (e) => this.handleFileSelect(e));
        
        // Processing
        this.elements.analyzeBtn?.addEventListener('click', () => this.analyzeText());
        this.elements.streamBtn?.addEventListener('click', () => this.streamAnalysis());
        this.elements.cancelProcessingBtn?.addEventListener('click', () => this.cancelProcessing());
        
        // Settings sliders
        this.elements.temperatureSlider?.addEventListener('input', (e) => {
            this.config.temperature = parseFloat(e.target.value);
            if (this.elements.temperatureValue) {
                this.elements.temperatureValue.textContent = e.target.value;
            }
        });
        
        this.elements.entityThreshold?.addEventListener('input', (e) => {
            this.config.entityThreshold = parseFloat(e.target.value);
            if (this.elements.thresholdValue) {
                this.elements.thresholdValue.textContent = e.target.value;
            }
        });
        
        this.elements.maxTokensInput?.addEventListener('change', (e) => {
            this.config.maxTokens = parseInt(e.target.value);
        });
        
        this.elements.maxEntities?.addEventListener('change', (e) => {
            this.config.maxEntities = parseInt(e.target.value);
        });
        
        // Layout options
        document.querySelectorAll('input[name="layout"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                if (e.target.checked) {
                    this.config.layout = e.target.value;
                    this.updateGraphLayout();
                }
            });
        });
        
        // Visual effects
        document.getElementById('enableParticles')?.addEventListener('change', (e) => {
            this.config.enableParticles = e.target.checked;
            this.updateVisualEffects();
        });
        
        document.getElementById('enableGlow')?.addEventListener('change', (e) => {
            this.config.enableGlow = e.target.checked;
            this.updateVisualEffects();
        });
        
        document.getElementById('enableAnimation')?.addEventListener('change', (e) => {
            this.config.enableAnimation = e.target.checked;
            this.updateVisualEffects();
        });
        
        // Visualization controls
        this.elements.resetViewBtn?.addEventListener('click', () => this.resetView());
        this.elements.fullscreenBtn?.addEventListener('click', () => this.toggleFullscreen());
        this.elements.exportBtn?.addEventListener('click', () => this.exportGraph());
        this.elements.shareBtn?.addEventListener('click', () => this.shareGraph());
        
        // Theme and help
        this.elements.themeToggle?.addEventListener('click', () => this.toggleTheme());
        this.elements.helpToggle?.addEventListener('click', () => this.toggleHelp());
        
        // Tab navigation
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });
        
        // Model selector
        this.elements.modelSelector?.addEventListener('change', (e) => this.switchModel(e.target.value));
        
        // Drag and drop
        this.setupDragAndDrop();
        
        // Window events
        window.addEventListener('resize', () => this.handleResize());
        window.addEventListener('beforeunload', () => this.cleanup());
        
        // Shared config updates
        window.sharedConfig?.subscribe((config) => this.updateSharedConfig(config));
        
        console.log('✅ Event listeners setup');
    }

    initializeThreeJS() {
        try {
            // Create scene
            this.scene = new THREE.Scene();
            this.scene.background = new THREE.Color(0x0a0a0a);
            
            // Create camera
            this.camera = new THREE.PerspectiveCamera(
                75,
                window.innerWidth / window.innerHeight,
                0.1,
                1000
            );
            this.camera.position.set(0, 0, 10);
            
            // Create renderer
            this.renderer = new THREE.WebGLRenderer({
                antialias: true,
                alpha: true
            });
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            this.renderer.shadowMap.enabled = true;
            this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            
            // Add to hero preview
            if (this.elements.heroGraphPreview) {
                this.elements.heroGraphPreview.appendChild(this.renderer.domElement);
            }
            
            // Add lighting
            this.setupLighting();
            
            // Add controls (if available)
            this.setupControls();
            
            // Start render loop
            this.animate();
            
            console.log('✅ Three.js initialized');
            
        } catch (error) {
            console.error('❌ Three.js initialization failed:', error);
            throw error;
        }
    }

    setupLighting() {
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);
        
        // Directional light
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(5, 5, 5);
        directionalLight.castShadow = true;
        this.scene.add(directionalLight);
        
        // Point lights for effect
        const pointLight1 = new THREE.PointLight(0x00ff88, 0.5, 10);
        pointLight1.position.set(-3, 3, -3);
        this.scene.add(pointLight1);
        
        const pointLight2 = new THREE.PointLight(0xff0088, 0.5, 10);
        pointLight2.position.set(3, -3, 3);
        this.scene.add(pointLight2);
    }

    setupControls() {
        // OrbitControls would be added here if available
        // For now, basic mouse interaction
        let mouseX = 0;
        let mouseY = 0;
        
        document.addEventListener('mousemove', (event) => {
            mouseX = (event.clientX / window.innerWidth) * 2 - 1;
            mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
        });
        
        this.mouseX = mouseX;
        this.mouseY = mouseY;
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        
        if (this.renderer && this.scene && this.camera) {
            // Update camera based on mouse
            if (this.config.enableAnimation) {
                this.camera.position.x += (this.mouseX * 2 - this.camera.position.x) * 0.02;
                this.camera.position.y += (this.mouseY * 2 - this.camera.position.y) * 0.02;
                this.camera.lookAt(this.scene.position);
            }
            
            // Render
            const startTime = performance.now();
            this.renderer.render(this.scene, this.camera);
            const renderTime = performance.now() - startTime;
            
            // Update performance stats
            if (this.elements.renderTime) {
                this.elements.renderTime.textContent = `${renderTime.toFixed(1)}ms`;
            }
        }
    }

    async loadConfiguration() {
        try {
            const config = window.sharedConfig?.getDefaultModel();
            if (config && config.provider && config.model) {
                this.updateModelStatus(config.provider, config.model, 'healthy');
                await this.loadAvailableModels();
            } else {
                this.updateModelStatus('Not configured', 'Not selected', 'error');
            }
        } catch (error) {
            console.error('Failed to load configuration:', error);
            this.updateModelStatus('Error', 'Error', 'error');
        }
    }

    async loadAvailableModels() {
        try {
            const response = await fetch('/api/providers/list');
            const data = await response.json();
            
            if (this.elements.modelSelector) {
                this.elements.modelSelector.innerHTML = '<option value="">Select Model...</option>';
                
                data.providers.forEach(provider => {
                    if (provider.is_active && provider.models_count > 0) {
                        const option = document.createElement('option');
                        option.value = `${provider.id}`;
                        option.textContent = `${provider.name} (${provider.models_count} models)`;
                        if (provider.is_default) {
                            option.selected = true;
                        }
                        this.elements.modelSelector.appendChild(option);
                    }
                });
            }
        } catch (error) {
            console.error('Failed to load available models:', error);
        }
    }

    updateModelStatus(provider, model, status) {
        if (this.elements.currentProvider) {
            this.elements.currentProvider.textContent = provider;
        }
        if (this.elements.currentModel) {
            this.elements.currentModel.textContent = model;
        }
        if (this.elements.modelStatusIndicator) {
            this.elements.modelStatusIndicator.className = `status-indicator ${status}`;
        }
        if (this.elements.statusText) {
            const statusTexts = {
                healthy: 'Connected',
                error: 'Error',
                warning: 'Warning'
            };
            this.elements.statusText.textContent = statusTexts[status] || 'Unknown';
        }
    }

    setupFileHandling() {
        // Enable text input based on content
        const updateButtons = () => {
            const hasText = this.elements.textInput?.value.trim().length > 0;
            const hasValidModel = window.sharedConfig?.hasValidDefault();
            
            if (this.elements.analyzeBtn) {
                this.elements.analyzeBtn.disabled = !hasText || !hasValidModel;
            }
            if (this.elements.streamBtn) {
                this.elements.streamBtn.disabled = !hasText || !hasValidModel;
            }
        };
        
        this.elements.textInput?.addEventListener('input', updateButtons);
        updateButtons();
    }

    setupDragAndDrop() {
        const uploadArea = this.elements.uploadArea;
        if (!uploadArea) return;
        
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            uploadArea.addEventListener(eventName, this.preventDefaults, false);
        });
        
        ['dragenter', 'dragover'].forEach(eventName => {
            uploadArea.addEventListener(eventName, () => {
                uploadArea.classList.add('drag-over');
            }, false);
        });
        
        ['dragleave', 'drop'].forEach(eventName => {
            uploadArea.addEventListener(eventName, () => {
                uploadArea.classList.remove('drag-over');
            }, false);
        });
        
        uploadArea.addEventListener('drop', (e) => {
            const files = e.dataTransfer.files;
            this.handleFiles(files);
        }, false);
    }

    preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    startHeroAnimation() {
        // Create animated preview graph
        this.createPreviewGraph();
        
        // Animate statistics
        this.animateStats();
    }

    createPreviewGraph() {
        if (!this.scene) return;
        
        // Create sample nodes
        const nodeGeometry = new THREE.SphereGeometry(0.1, 16, 16);
        const materials = [
            new THREE.MeshLambertMaterial({ color: 0x00ff88 }),
            new THREE.MeshLambertMaterial({ color: 0xff0088 }),
            new THREE.MeshLambertMaterial({ color: 0x0088ff })
        ];
        
        const nodes = [];
        for (let i = 0; i < 10; i++) {
            const node = new THREE.Mesh(
                nodeGeometry,
                materials[i % materials.length]
            );
            
            // Random position
            node.position.set(
                (Math.random() - 0.5) * 8,
                (Math.random() - 0.5) * 8,
                (Math.random() - 0.5) * 8
            );
            
            this.scene.add(node);
            nodes.push(node);
        }
        
        // Create connections
        const lineGeometry = new THREE.BufferGeometry();
        const lineMaterial = new THREE.LineBasicMaterial({ color: 0x555555, transparent: true, opacity: 0.6 });
        
        const positions = [];
        for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
                if (Math.random() > 0.7) {
                    positions.push(nodes[i].position.x, nodes[i].position.y, nodes[i].position.z);
                    positions.push(nodes[j].position.x, nodes[j].position.y, nodes[j].position.z);
                }
            }
        }
        
        lineGeometry.setAttribute('position', new THREE.Float32Array(positions), 3);
        const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
        this.scene.add(lines);
        
        // Animate nodes
        const animateNodes = () => {
            nodes.forEach((node, index) => {
                node.rotation.x += 0.01;
                node.rotation.y += 0.01;
                
                // Gentle floating motion
                const time = Date.now() * 0.001;
                node.position.y += Math.sin(time + index * 0.5) * 0.002;
            });
            
            requestAnimationFrame(animateNodes);
        };
        
        animateNodes();
    }

    animateStats() {
        const targetStats = {
            entitiesExtracted: 1247,
            relationshipsFound: 2891,
            graphsGenerated: 342
        };
        
        Object.entries(targetStats).forEach(([key, target]) => {
            const element = this.elements[key];
            if (!element) return;
            
            let current = 0;
            const increment = target / 100;
            
            const animate = () => {
                current += increment;
                if (current >= target) {
                    current = target;
                } else {
                    requestAnimationFrame(animate);
                }
                element.textContent = Math.floor(current).toLocaleString();
            };
            
            // Start animation after a delay
            setTimeout(animate, Math.random() * 2000);
        });
    }

    // Text processing methods
    updateTextStats(text) {
        const chars = text.length;
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        const tokens = Math.ceil(words * 1.3); // Rough token estimation
        
        if (this.elements.characterCount) {
            this.elements.characterCount.textContent = chars.toLocaleString();
        }
        if (this.elements.wordCount) {
            this.elements.wordCount.textContent = words.toLocaleString();
        }
        if (this.elements.estimatedTokens) {
            this.elements.estimatedTokens.textContent = `~${tokens.toLocaleString()}`;
        }
    }

    clearText() {
        if (this.elements.textInput) {
            this.elements.textInput.value = '';
            this.updateTextStats('');
        }
    }

    loadSampleText() {
        const sampleTexts = [
            "Artificial Intelligence (AI) represents a revolutionary paradigm in computer science that aims to create intelligent machines capable of performing tasks that typically require human intelligence. Machine Learning, a subset of AI, enables systems to automatically learn and improve from experience without being explicitly programmed. Deep Learning, utilizing artificial neural networks with multiple layers, has achieved remarkable breakthroughs in areas such as computer vision, natural language processing, and speech recognition. Companies like Google, Microsoft, and OpenAI have developed sophisticated AI models that can understand context, generate human-like text, and solve complex problems. The implications of AI extend across various industries including healthcare, finance, transportation, and education, promising to transform how we work, communicate, and live.",
            
            "Climate change poses one of the most significant challenges of our time, with rising global temperatures causing widespread environmental impacts. The Intergovernmental Panel on Climate Change (IPCC) has documented substantial evidence linking human activities, particularly the emission of greenhouse gases like carbon dioxide and methane, to global warming. Renewable energy sources such as solar power, wind energy, and hydroelectric systems offer sustainable alternatives to fossil fuels. Organizations like the United Nations and the Paris Climate Agreement have established frameworks for international cooperation in addressing climate change. Scientists, policymakers, and environmental activists continue to advocate for urgent action to mitigate the effects of climate change and transition to a more sustainable future.",
            
            "The Renaissance period, spanning roughly from the 14th to the 17th century, marked a profound cultural transformation in European history. This era witnessed remarkable achievements in art, science, literature, and philosophy. Leonardo da Vinci exemplified the Renaissance ideal of the 'universal genius,' excelling as both an artist and inventor. Michelangelo's sculptures and paintings, including the Sistine Chapel ceiling, represent pinnacles of artistic achievement. Scientific revolutionaries like Galileo Galilei and Nicolaus Copernicus challenged established astronomical theories, while literary figures such as William Shakespeare and Dante Alighieri created timeless works that continue to influence culture today. The invention of the printing press by Johannes Gutenberg revolutionized the dissemination of knowledge, contributing to the spread of Renaissance ideals throughout Europe."
        ];
        
        const randomText = sampleTexts[Math.floor(Math.random() * sampleTexts.length)];
        
        if (this.elements.textInput) {
            this.elements.textInput.value = randomText;
            this.updateTextStats(randomText);
        }
        
        this.showToast('Sample text loaded', 'success');
    }

    async pasteText() {
        try {
            const text = await navigator.clipboard.readText();
            if (this.elements.textInput) {
                this.elements.textInput.value = text;
                this.updateTextStats(text);
            }
            this.showToast('Text pasted from clipboard', 'success');
        } catch (error) {
            this.showToast('Failed to paste text from clipboard', 'error');
        }
    }

    handleFileSelect(event) {
        const files = event.target.files;
        this.handleFiles(files);
    }

    handleFiles(files) {
        Array.from(files).forEach(file => {
            this.processFile(file);
        });
    }

    async processFile(file) {
        try {
            const text = await this.readFileAsText(file);
            
            if (this.elements.textInput) {
                this.elements.textInput.value = text;
                this.updateTextStats(text);
            }
            
            // Add to uploaded files list
            this.addToUploadedFiles(file, text.length);
            
            this.showToast(`File "${file.name}" processed successfully`, 'success');
            
        } catch (error) {
            this.showToast(`Failed to process file "${file.name}": ${error.message}`, 'error');
        }
    }

    readFileAsText(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                resolve(e.target.result);
            };
            
            reader.onerror = () => {
                reject(new Error('Failed to read file'));
            };
            
            if (file.type === 'application/pdf') {
                // PDF handling would require additional library
                reject(new Error('PDF files require additional processing'));
            } else {
                reader.readAsText(file);
            }
        });
    }

    addToUploadedFiles(file, textLength) {
        if (!this.elements.uploadedFiles) return;
        
        const fileItem = document.createElement('div');
        fileItem.className = 'uploaded-file-item';
        fileItem.innerHTML = `
            <div class="file-info">
                <i class="fas fa-file-alt"></i>
                <div class="file-details">
                    <span class="file-name">${file.name}</span>
                    <span class="file-size">${this.formatFileSize(file.size)} • ${textLength.toLocaleString()} characters</span>
                </div>
            </div>
            <button class="remove-file-btn" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        this.elements.uploadedFiles.appendChild(fileItem);
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    // Analysis methods
    async analyzeText() {
        const text = this.elements.textInput?.value.trim();
        if (!text) {
            this.showToast('Please enter text to analyze', 'warning');
            return;
        }
        
        if (!window.sharedConfig?.hasValidDefault()) {
            this.showToast('Please configure a default model first', 'warning');
            return;
        }
        
        this.startProcessing();
        
        try {
            const result = await this.performAnalysis(text);
            this.displayResults(result);
            this.createVisualization(result);
            
        } catch (error) {
            console.error('Analysis failed:', error);
            this.showToast('Analysis failed: ' + error.message, 'error');
        } finally {
            this.stopProcessing();
        }
    }

    async streamAnalysis() {
        const text = this.elements.textInput?.value.trim();
        if (!text) {
            this.showToast('Please enter text to analyze', 'warning');
            return;
        }
        
        this.startProcessing();
        
        try {
            await this.performStreamingAnalysis(text);
        } catch (error) {
            console.error('Streaming analysis failed:', error);
            this.showToast('Streaming analysis failed: ' + error.message, 'error');
        } finally {
            this.stopProcessing();
        }
    }

    async performAnalysis(text) {
        // Stage 1: Preprocessing
        this.updateProcessingStage(1, 'Preprocessing text...');
        await this.simulateProgress('preprocessProgress', 2000);
        
        // Stage 2: LLM Analysis
        this.updateProcessingStage(2, 'Analyzing with AI...');
        const analysisResult = await this.callLLMAnalysis(text);
        await this.simulateProgress('llmProgress', 3000);
        
        // Stage 3: Graph Construction
        this.updateProcessingStage(3, 'Building knowledge graph...');
        const graphData = await this.buildGraph(analysisResult);
        await this.simulateProgress('graphProgress', 2000);
        
        // Stage 4: Visualization
        this.updateProcessingStage(4, 'Creating 3D visualization...');
        await this.simulateProgress('renderProgress', 1500);
        
        return graphData;
    }

    async callLLMAnalysis(text) {
        try {
            const response = await window.sharedConfig.makeApiCall('/demo/interactive-chat', {
                method: 'POST',
                body: {
                    message: `Extract entities and relationships from this text: ${text}`,
                    temperature: this.config.temperature,
                    max_tokens: this.config.maxTokens
                }
            });
            
            return {
                entities: response.entities || [],
                relationships: response.relationships || [],
                response: response.response
            };
            
        } catch (error) {
            console.error('LLM analysis failed:', error);
            throw error;
        }
    }

    async buildGraph(analysisData) {
        // Process entities
        const nodes = analysisData.entities.map(entity => ({
            id: entity.id,
            name: entity.name,
            type: entity.type,
            confidence: entity.confidence,
            x: (Math.random() - 0.5) * 10,
            y: (Math.random() - 0.5) * 10,
            z: (Math.random() - 0.5) * 10,
            color: this.getEntityColor(entity.type)
        }));
        
        // Process relationships
        const edges = analysisData.relationships.map(rel => ({
            id: rel.id,
            source: rel.source,
            target: rel.target,
            type: rel.relationship_type,
            confidence: rel.confidence
        }));
        
        // Update statistics
        this.stats.entitiesExtracted += nodes.length;
        this.stats.relationshipsFound += edges.length;
        this.stats.graphsGenerated += 1;
        
        // Update processing display
        if (this.elements.entitiesFound) {
            this.elements.entitiesFound.textContent = nodes.length;
        }
        if (this.elements.relationshipsFound) {
            this.elements.relationshipsFound.textContent = edges.length;
        }
        
        return {
            nodes,
            edges,
            metadata: {
                totalNodes: nodes.length,
                totalEdges: edges.length,
                entityTypes: [...new Set(nodes.map(n => n.type))],
                relationshipTypes: [...new Set(edges.map(e => e.type))]
            }
        };
    }

    getEntityColor(type) {
        const colors = {
            'Person': 0x00ff88,
            'Organization': 0xff0088,
            'Location': 0x0088ff,
            'Concept': 0xffaa00,
            'Technology': 0xaa00ff,
            'Event': 0xff8800,
            'Date': 0x88ff00
        };
        return colors[type] || 0x888888;
    }

    createVisualization(graphData) {
        // Clear existing graph
        this.clearScene();
        
        // Create nodes
        graphData.nodes.forEach(nodeData => {
            const node = this.createNode(nodeData);
            this.scene.add(node);
            this.graph.nodes.set(nodeData.id, { mesh: node, data: nodeData });
        });
        
        // Create edges
        graphData.edges.forEach(edgeData => {
            const edge = this.createEdge(edgeData, graphData.nodes);
            if (edge) {
                this.scene.add(edge);
                this.graph.edges.set(edgeData.id, { mesh: edge, data: edgeData });
            }
        });
        
        // Update layout
        this.updateGraphLayout();
        
        // Show visualization section
        if (this.elements.visualizationSection) {
            this.elements.visualizationSection.style.display = 'block';
            this.elements.visualizationSection.scrollIntoView({ behavior: 'smooth' });
        }
        
        // Update stats
        this.updateVisualizationStats(graphData);
    }

    createNode(nodeData) {
        const geometry = new THREE.SphereGeometry(0.2, 16, 16);
        const material = new THREE.MeshLambertMaterial({
            color: nodeData.color,
            transparent: true,
            opacity: 0.8
        });
        
        const node = new THREE.Mesh(geometry, material);
        node.position.set(nodeData.x, nodeData.y, nodeData.z);
        node.userData = nodeData;
        
        // Add glow effect if enabled
        if (this.config.enableGlow) {
            const glowGeometry = new THREE.SphereGeometry(0.25, 16, 16);
            const glowMaterial = new THREE.MeshBasicMaterial({
                color: nodeData.color,
                transparent: true,
                opacity: 0.3
            });
            const glow = new THREE.Mesh(glowGeometry, glowMaterial);
            node.add(glow);
        }
        
        return node;
    }

    createEdge(edgeData, nodes) {
        const sourceNode = nodes.find(n => n.id === edgeData.source);
        const targetNode = nodes.find(n => n.id === edgeData.target);
        
        if (!sourceNode || !targetNode) return null;
        
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array([
            sourceNode.x, sourceNode.y, sourceNode.z,
            targetNode.x, targetNode.y, targetNode.z
        ]);
        
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        
        const material = new THREE.LineBasicMaterial({
            color: 0x555555,
            transparent: true,
            opacity: 0.6
        });
        
        const line = new THREE.Line(geometry, material);
        line.userData = edgeData;
        
        return line;
    }

    clearScene() {
        // Remove existing graph objects
        this.graph.nodes.forEach(({ mesh }) => {
            this.scene.remove(mesh);
        });
        this.graph.edges.forEach(({ mesh }) => {
            this.scene.remove(mesh);
        });
        
        this.graph.nodes.clear();
        this.graph.edges.clear();
    }

    updateGraphLayout() {
        if (this.graph.nodes.size === 0) return;
        
        const nodes = Array.from(this.graph.nodes.values());
        
        switch (this.config.layout) {
            case 'force':
                this.applyForceLayout(nodes);
                break;
            case 'hierarchy':
                this.applyHierarchicalLayout(nodes);
                break;
            case 'circular':
                this.applyCircularLayout(nodes);
                break;
        }
    }

    applyForceLayout(nodes) {
        // Simple force-directed layout simulation
        const iterations = 100;
        const repulsion = 2;
        const attraction = 0.1;
        
        for (let i = 0; i < iterations; i++) {
            nodes.forEach(node => {
                let fx = 0, fy = 0, fz = 0;
                
                // Repulsion from other nodes
                nodes.forEach(other => {
                    if (node === other) return;
                    
                    const dx = node.mesh.position.x - other.mesh.position.x;
                    const dy = node.mesh.position.y - other.mesh.position.y;
                    const dz = node.mesh.position.z - other.mesh.position.z;
                    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.01;
                    
                    const force = repulsion / (dist * dist);
                    fx += (dx / dist) * force;
                    fy += (dy / dist) * force;
                    fz += (dz / dist) * force;
                });
                
                // Apply forces
                node.mesh.position.x += fx * 0.01;
                node.mesh.position.y += fy * 0.01;
                node.mesh.position.z += fz * 0.01;
            });
        }
    }

    applyHierarchicalLayout(nodes) {
        const levels = {};
        const processed = new Set();
        
        // Simple hierarchical positioning
        nodes.forEach((node, index) => {
            const level = Math.floor(index / 5);
            if (!levels[level]) levels[level] = [];
            levels[level].push(node);
        });
        
        Object.entries(levels).forEach(([level, levelNodes]) => {
            levelNodes.forEach((node, index) => {
                node.mesh.position.x = (index - levelNodes.length / 2) * 2;
                node.mesh.position.y = parseInt(level) * 3;
                node.mesh.position.z = 0;
            });
        });
    }

    applyCircularLayout(nodes) {
        const radius = Math.max(3, nodes.length * 0.3);
        
        nodes.forEach((node, index) => {
            const angle = (index / nodes.length) * Math.PI * 2;
            node.mesh.position.x = Math.cos(angle) * radius;
            node.mesh.position.z = Math.sin(angle) * radius;
            node.mesh.position.y = (Math.random() - 0.5) * 2;
        });
    }

    updateVisualizationStats(graphData) {
        if (this.elements.nodeCount) {
            this.elements.nodeCount.textContent = graphData.nodes.length;
        }
        if (this.elements.edgeCount) {
            this.elements.edgeCount.textContent = graphData.edges.length;
        }
        if (this.elements.clusterCount) {
            this.elements.clusterCount.textContent = graphData.metadata.entityTypes.length;
        }
    }

    displayResults(graphData) {
        // Show results section
        if (this.elements.resultsSection) {
            this.elements.resultsSection.style.display = 'block';
        }
        
        // Update entity types
        this.displayEntityTypes(graphData.metadata.entityTypes, graphData.nodes);
        
        // Update relationship types
        this.displayRelationshipTypes(graphData.metadata.relationshipTypes, graphData.edges);
        
        // Generate insights
        this.generateInsights(graphData);
        
        // Update statistics
        this.updateStatistics(graphData);
        
        // Populate tables
        this.populateEntitiesTable(graphData.nodes);
        this.populateRelationshipsTable(graphData.edges);
    }

    displayEntityTypes(types, nodes) {
        if (!this.elements.entityTypes) return;
        
        const typeCounts = {};
        nodes.forEach(node => {
            typeCounts[node.type] = (typeCounts[node.type] || 0) + 1;
        });
        
        const html = types.map(type => `
            <div class="type-item">
                <div class="type-color" style="background-color: #${this.getEntityColor(type).toString(16).padStart(6, '0')}"></div>
                <div class="type-info">
                    <span class="type-name">${type}</span>
                    <span class="type-count">${typeCounts[type] || 0}</span>
                </div>
            </div>
        `).join('');
        
        this.elements.entityTypes.innerHTML = html;
    }

    displayRelationshipTypes(types, edges) {
        if (!this.elements.relationshipTypes) return;
        
        const typeCounts = {};
        edges.forEach(edge => {
            typeCounts[edge.type] = (typeCounts[edge.type] || 0) + 1;
        });
        
        const html = types.map(type => `
            <div class="relationship-type-item">
                <span class="relationship-name">${type}</span>
                <span class="relationship-count">${typeCounts[type] || 0}</span>
            </div>
        `).join('');
        
        this.elements.relationshipTypes.innerHTML = html;
    }

    generateInsights(graphData) {
        if (!this.elements.insightsList) return;
        
        const insights = [
            `Identified ${graphData.nodes.length} unique entities across ${graphData.metadata.entityTypes.length} categories`,
            `Found ${graphData.edges.length} relationships connecting the entities`,
            `Most common entity type: ${this.getMostCommonType(graphData.nodes)}`,
            `Average connections per entity: ${(graphData.edges.length * 2 / graphData.nodes.length).toFixed(1)}`,
            `Graph density: ${this.calculateGraphDensity(graphData)}%`
        ];
        
        const html = insights.map(insight => `
            <div class="insight-item">
                <i class="fas fa-lightbulb"></i>
                <span>${insight}</span>
            </div>
        `).join('');
        
        this.elements.insightsList.innerHTML = html;
    }

    getMostCommonType(nodes) {
        const typeCounts = {};
        nodes.forEach(node => {
            typeCounts[node.type] = (typeCounts[node.type] || 0) + 1;
        });
        
        return Object.entries(typeCounts).reduce((a, b) => typeCounts[a] > typeCounts[b] ? a : b)[0];
    }

    calculateGraphDensity(graphData) {
        const n = graphData.nodes.length;
        const maxEdges = n * (n - 1) / 2;
        const density = (graphData.edges.length / maxEdges) * 100;
        return density.toFixed(1);
    }

    updateStatistics(graphData) {
        if (!this.elements.statsBreakdown) return;
        
        const stats = [
            { label: 'Total Nodes', value: graphData.nodes.length },
            { label: 'Total Edges', value: graphData.edges.length },
            { label: 'Entity Types', value: graphData.metadata.entityTypes.length },
            { label: 'Relationship Types', value: graphData.metadata.relationshipTypes.length },
            { label: 'Average Confidence', value: this.calculateAverageConfidence(graphData.nodes) },
            { label: 'Processing Time', value: `${this.stats.processingTime}s` }
        ];
        
        const html = stats.map(stat => `
            <div class="stat-row">
                <span class="stat-label">${stat.label}:</span>
                <span class="stat-value">${stat.value}</span>
            </div>
        `).join('');
        
        this.elements.statsBreakdown.innerHTML = html;
    }

    calculateAverageConfidence(nodes) {
        const total = nodes.reduce((sum, node) => sum + (node.confidence || 0), 0);
        return (total / nodes.length).toFixed(2);
    }

    populateEntitiesTable(nodes) {
        const table = this.elements.entitiesTable;
        if (!table) return;
        
        const tbody = table.querySelector('tbody');
        if (!tbody) return;
        
        tbody.innerHTML = nodes.map(node => `
            <tr onclick="demoManager.selectNode('${node.id}')">
                <td class="entity-name">${node.name}</td>
                <td>
                    <span class="entity-type-badge" style="background-color: #${node.color.toString(16).padStart(6, '0')}">
                        ${node.type}
                    </span>
                </td>
                <td>
                    <div class="confidence-bar">
                        <div class="confidence-fill" style="width: ${(node.confidence * 100)}%"></div>
                        <span>${(node.confidence * 100).toFixed(1)}%</span>
                    </div>
                </td>
                <td class="connections-count">${this.getNodeConnections(node.id)}</td>
                <td>
                    <button class="btn btn-sm btn-outline" onclick="event.stopPropagation(); demoManager.focusNode('${node.id}')">
                        <i class="fas fa-search"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    populateRelationshipsTable(edges) {
        const table = this.elements.relationshipsTable;
        if (!table) return;
        
        const tbody = table.querySelector('tbody');
        if (!tbody) return;
        
        tbody.innerHTML = edges.map(edge => `
            <tr onclick="demoManager.selectEdge('${edge.id}')">
                <td class="source-entity">${this.getNodeName(edge.source)}</td>
                <td class="relationship-type">${edge.type}</td>
                <td class="target-entity">${this.getNodeName(edge.target)}</td>
                <td>
                    <div class="confidence-bar">
                        <div class="confidence-fill" style="width: ${(edge.confidence * 100)}%"></div>
                        <span>${(edge.confidence * 100).toFixed(1)}%</span>
                    </div>
                </td>
                <td class="relationship-context">Related entities</td>
            </tr>
        `).join('');
    }

    getNodeName(nodeId) {
        const node = this.graph.nodes.get(nodeId);
        return node ? node.data.name : nodeId;
    }

    getNodeConnections(nodeId) {
        let count = 0;
        this.graph.edges.forEach(({ data }) => {
            if (data.source === nodeId || data.target === nodeId) {
                count++;
            }
        });
        return count;
    }

    // Processing stage management
    startProcessing() {
        this.processing.active = true;
        this.processing.stage = 0;
        this.processing.startTime = Date.now();
        this.processing.cancelRequested = false;
        
        if (this.elements.processingSection) {
            this.elements.processingSection.classList.remove('hidden');
            this.elements.processingSection.scrollIntoView({ behavior: 'smooth' });
        }
        
        // Start timer
        this.startProcessingTimer();
    }

    stopProcessing() {
        this.processing.active = false;
        this.stats.processingTime = ((Date.now() - this.processing.startTime) / 1000).toFixed(1);
        
        if (this.elements.processingSection) {
            this.elements.processingSection.classList.add('hidden');
        }
    }

    startProcessingTimer() {
        const updateTimer = () => {
            if (!this.processing.active) return;
            
            const elapsed = ((Date.now() - this.processing.startTime) / 1000).toFixed(0);
            const minutes = Math.floor(elapsed / 60);
            const seconds = elapsed % 60;
            const timeString = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            
            if (this.elements.processingTime) {
                this.elements.processingTime.textContent = timeString;
            }
            
            setTimeout(updateTimer, 1000);
        };
        
        updateTimer();
    }

    updateProcessingStage(stage, message) {
        this.processing.stage = stage;
        
        // Update stage indicators
        document.querySelectorAll('.stage').forEach((stageEl, index) => {
            if (index + 1 <= stage) {
                stageEl.classList.add('active');
            } else {
                stageEl.classList.remove('active');
            }
        });
        
        // Update stage text
        const stageElement = document.getElementById(`stage${stage}`);
        if (stageElement) {
            const text = stageElement.querySelector('p');
            if (text) text.textContent = message;
        }
    }

    async simulateProgress(progressId, duration) {
        const progressElement = document.getElementById(progressId);
        if (!progressElement) return;
        
        const steps = 50;
        const stepDuration = duration / steps;
        
        for (let i = 0; i <= steps; i++) {
            if (this.processing.cancelRequested) break;
            
            const progress = (i / steps) * 100;
            progressElement.style.width = `${progress}%`;
            
            await new Promise(resolve => setTimeout(resolve, stepDuration));
        }
    }

    cancelProcessing() {
        this.processing.cancelRequested = true;
        this.stopProcessing();
        this.showToast('Processing cancelled', 'info');
    }

    // UI interaction methods
    startDemo() {
        this.elements.textInput?.focus();
        this.elements.textInput?.scrollIntoView({ behavior: 'smooth' });
    }

    toggleConfigPanel() {
        const content = this.elements.configContent;
        const toggle = this.elements.toggleConfigPanel;
        
        if (content && toggle) {
            const isExpanded = !content.classList.contains('collapsed');
            
            if (isExpanded) {
                content.classList.add('collapsed');
                toggle.querySelector('i').className = 'fas fa-chevron-down';
            } else {
                content.classList.remove('collapsed');
                toggle.querySelector('i').className = 'fas fa-chevron-up';
            }
        }
    }

    async testModel() {
        if (!window.sharedConfig?.hasValidDefault()) {
            this.showToast('No model configured for testing', 'warning');
            return;
        }
        
        try {
            this.showToast('Testing model configuration...', 'info');
            
            const isWorking = await window.sharedConfig.testConfiguration();
            
            if (isWorking) {
                this.showToast('Model test successful!', 'success');
                this.updateModelStatus(
                    window.sharedConfig.config.defaultProvider,
                    window.sharedConfig.config.defaultModel,
                    'healthy'
                );
            } else {
                throw new Error('Model test failed');
            }
            
        } catch (error) {
            this.showToast('Model test failed: ' + error.message, 'error');
            this.updateModelStatus('Error', 'Error', 'error');
        }
    }

    configureModel() {
        window.location.href = '/static/llm-providers.html';
    }

    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`)?.classList.add('active');
        
        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tabName}Tab`)?.classList.add('active');
    }

    switchModel(modelValue) {
        if (!modelValue) return;
        
        // This would typically trigger model switching
        this.showToast(`Switching to ${modelValue}...`, 'info');
    }

    updateSharedConfig(config) {
        if (config.defaultProvider && config.defaultModel) {
            this.updateModelStatus(config.defaultProvider, config.defaultModel, 'healthy');
        }
        
        // Update model selector
        this.loadAvailableModels();
    }

    selectNode(nodeId) {
        const node = this.graph.nodes.get(nodeId);
        if (!node) return;
        
        // Update node info panel
        if (this.elements.nodeInfo) {
            this.elements.nodeInfo.innerHTML = `
                <h4>${node.data.name}</h4>
                <p><strong>Type:</strong> ${node.data.type}</p>
                <p><strong>Confidence:</strong> ${(node.data.confidence * 100).toFixed(1)}%</p>
                <p><strong>Connections:</strong> ${this.getNodeConnections(nodeId)}</p>
            `;
        }
        
        // Highlight node in 3D scene
        this.highlightNode(nodeId);
    }

    selectEdge(edgeId) {
        const edge = this.graph.edges.get(edgeId);
        if (!edge) return;
        
        // Update info panel
        if (this.elements.nodeInfo) {
            this.elements.nodeInfo.innerHTML = `
                <h4>Relationship</h4>
                <p><strong>Type:</strong> ${edge.data.type}</p>
                <p><strong>Source:</strong> ${this.getNodeName(edge.data.source)}</p>
                <p><strong>Target:</strong> ${this.getNodeName(edge.data.target)}</p>
                <p><strong>Confidence:</strong> ${(edge.data.confidence * 100).toFixed(1)}%</p>
            `;
        }
        
        // Highlight edge in 3D scene
        this.highlightEdge(edgeId);
    }

    highlightNode(nodeId) {
        // Reset previous highlights
        this.graph.nodes.forEach(({ mesh }) => {
            mesh.material.opacity = 0.8;
        });
        
        // Highlight selected node
        const node = this.graph.nodes.get(nodeId);
        if (node) {
            node.mesh.material.opacity = 1.0;
        }
    }

    highlightEdge(edgeId) {
        // Reset previous highlights
        this.graph.edges.forEach(({ mesh }) => {
            mesh.material.opacity = 0.6;
        });
        
        // Highlight selected edge
        const edge = this.graph.edges.get(edgeId);
        if (edge) {
            edge.mesh.material.opacity = 1.0;
        }
    }

    focusNode(nodeId) {
        const node = this.graph.nodes.get(nodeId);
        if (!node) return;
        
        // Animate camera to focus on node
        const targetPosition = node.mesh.position.clone();
        targetPosition.z += 5;
        
        // Simple camera animation (would use proper tweening in production)
        const animate = () => {
            this.camera.position.lerp(targetPosition, 0.05);
            this.camera.lookAt(node.mesh.position);
            
            if (this.camera.position.distanceTo(targetPosition) > 0.1) {
                requestAnimationFrame(animate);
            }
        };
        
        animate();
    }

    resetView() {
        if (this.camera) {
            this.camera.position.set(0, 0, 10);
            this.camera.lookAt(0, 0, 0);
        }
    }

    toggleFullscreen() {
        const canvas = this.elements.graphCanvas;
        if (!canvas) return;
        
        if (!document.fullscreenElement) {
            canvas.requestFullscreen().catch(err => {
                this.showToast('Failed to enter fullscreen', 'error');
            });
        } else {
            document.exitFullscreen();
        }
    }

    async exportGraph() {
        try {
            const graphData = {
                nodes: Array.from(this.graph.nodes.values()).map(({ data }) => data),
                edges: Array.from(this.graph.edges.values()).map(({ data }) => data),
                metadata: {
                    exported: new Date().toISOString(),
                    version: '2.0.0'
                }
            };
            
            const blob = new Blob([JSON.stringify(graphData, null, 2)], {
                type: 'application/json'
            });
            
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `knowledge-graph-${Date.now()}.json`;
            a.click();
            
            URL.revokeObjectURL(url);
            this.showToast('Graph exported successfully', 'success');
            
        } catch (error) {
            this.showToast('Failed to export graph', 'error');
        }
    }

    shareGraph() {
        // This would implement sharing functionality
        this.showToast('Share functionality coming soon', 'info');
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        
        const icon = this.elements.themeToggle?.querySelector('i');
        if (icon) {
            icon.className = newTheme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
        }
        
        // Update shared config
        window.sharedConfig?.updateConfig({ theme: newTheme });
    }

    toggleHelp() {
        if (this.elements.helpPanel) {
            this.elements.helpPanel.classList.toggle('hidden');
        }
    }

    closeHelp() {
        if (this.elements.helpPanel) {
            this.elements.helpPanel.classList.add('hidden');
        }
    }

    showUploadModal() {
        if (this.elements.uploadModal) {
            this.elements.uploadModal.classList.remove('hidden');
        }
    }

    closeUploadModal() {
        if (this.elements.uploadModal) {
            this.elements.uploadModal.classList.add('hidden');
        }
    }

    showShareModal() {
        if (this.elements.shareModal) {
            this.elements.shareModal.classList.remove('hidden');
        }
    }

    closeShareModal() {
        if (this.elements.shareModal) {
            this.elements.shareModal.classList.add('hidden');
        }
    }

    updateVisualEffects() {
        // Update particle effects, glow, animation based on config
        this.graph.nodes.forEach(({ mesh }) => {
            if (this.config.enableGlow) {
                mesh.children.forEach(child => {
                    if (child.material && child.material.transparent) {
                        child.visible = true;
                    }
                });
            } else {
                mesh.children.forEach(child => {
                    if (child.material && child.material.transparent) {
                        child.visible = false;
                    }
                });
            }
        });
    }

    handleResize() {
        if (this.camera && this.renderer) {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        }
    }

    // Utility methods
    showGlobalLoading(message) {
        if (this.elements.globalLoading) {
            this.elements.globalLoading.classList.remove('hidden');
            if (this.elements.loadingMessage) {
                this.elements.loadingMessage.textContent = message;
            }
        }
    }

    hideGlobalLoading() {
        if (this.elements.globalLoading) {
            this.elements.globalLoading.classList.add('hidden');
        }
    }

    showToast(message, type = 'info') {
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
                <i class="fas fa-${this.getToastIcon(type)}"></i>
                <span>${message}</span>
                <button onclick="this.parentElement.parentElement.remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;

        container.appendChild(toast);

        setTimeout(() => toast.remove(), 5000);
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

    showError(message) {
        this.showToast(message, 'error');
        console.error(message);
    }

    cleanup() {
        // Cleanup Three.js resources
        if (this.renderer) {
            this.renderer.dispose();
        }
        
        if (this.scene) {
            this.scene.clear();
        }
        
        console.log('✅ Demo cleanup complete');
    }
}

// Initialize when DOM loads
let demoManager;
document.addEventListener('DOMContentLoaded', () => {
    try {
        demoManager = new LiveDemoManager();
        window.demoManager = demoManager;
        console.log('✅ Live Demo Manager ready');
    } catch (error) {
        console.error('❌ Failed to initialize Live Demo Manager:', error);
    }
});

// Global error handling
window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
    if (window.demoManager) {
        window.demoManager.showError('An unexpected error occurred');
    }
});

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = LiveDemoManager;
}