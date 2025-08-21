// Live Demo JavaScript with full functionality
class LiveDemo {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.nodes = new Map();
        this.edges = new Map();
        this.nodeObjects = new Map();
        this.edgeObjects = new Map();
        this.selectedNode = null;
        this.entityCount = 0;
        this.relationshipCount = 0;

        this.init();
    }

    async init() {
        try {
            await this.checkStatus();
            this.setupEventListeners();
            this.init3DScene();
            this.loadSampleData();

            console.log('✅ Live Demo initialized successfully');
        } catch (error) {
            console.error('❌ Demo initialization failed:', error);
            this.showError('Failed to initialize demo');
        }
    }

    async checkStatus() {
        try {
            const response = await fetch('/health');
            const health = await response.json();

            const statusEl = document.getElementById('statusText');
            const statusIndicator = document.querySelector('.status-indicator');

            if (health.status === 'healthy') {
                statusEl.textContent = 'System Ready';
                statusIndicator.style.background = '#00ff88';
            } else {
                statusEl.textContent = 'System Issues Detected';
                statusIndicator.style.background = '#ff4444';
            }
        } catch (error) {
            document.getElementById('statusText').textContent = 'Connection Failed';
            document.querySelector('.status-indicator').style.background = '#ff4444';
        }
    }

    setupEventListeners() {
        // Chat functionality
        const chatInput = document.getElementById('chatInput');
        const sendBtn = document.getElementById('sendBtn');

        sendBtn.addEventListener('click', () => this.sendChatMessage());
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendChatMessage();
            }
        });

        // Suggestion buttons
        document.querySelectorAll('.suggestion-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                chatInput.value = btn.dataset.text;
                this.sendChatMessage();
            });
        });

        // Graph controls
        document.getElementById('loadSampleBtn').addEventListener('click', () => this.loadSampleData());
        document.getElementById('resetGraphBtn').addEventListener('click', () => this.resetGraphView());
        document.getElementById('clearGraphBtn').addEventListener('click', () => this.clearGraph());
        document.getElementById('layoutSelect').addEventListener('change', (e) => this.applyLayout(e.target.value));
    }

    async sendChatMessage() {
        const chatInput = document.getElementById('chatInput');
        const message = chatInput.value.trim();

        if (!message) return;

        // Show user message
        this.addChatMessage('user', message);
        chatInput.value = '';

        // Show loading
        this.setLoading(true);

        const startTime = Date.now();

        try {
            const response = await fetch('/api/demo/interactive-chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message })
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const data = await response.json();
            const responseTime = Date.now() - startTime;

            // Show assistant response
            this.addChatMessage('assistant', data.response);

            // Update entities and relationships
            if (data.entities && data.entities.length > 0) {
                this.updateExtractedEntities(data.entities);
                this.addEntitiesToGraph(data.entities);
            }

            if (data.relationships && data.relationships.length > 0) {
                this.updateExtractedRelationships(data.relationships);
                this.addRelationshipsToGraph(data.relationships);
            }

            // Update performance metrics
            this.updatePerformanceMetrics({
                modelUsed: data.model_used || 'llama3.2:3b',
                responseTime: responseTime,
                entitiesExtracted: data.entities ? data.entities.length : 0
            });

        } catch (error) {
            console.error('Chat error:', error);
            this.addChatMessage('system', `Error: ${error.message}`);
        } finally {
            this.setLoading(false);
        }
    }

    addChatMessage(role, content) {
        const messagesContainer = document.getElementById('chatMessages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `demo-message ${role}`;

        const avatarDiv = document.createElement('div');
        avatarDiv.className = 'message-avatar';
        avatarDiv.textContent = role === 'user' ? '👤' : role === 'assistant' ? '🤖' : '⚠️';

        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';

        if (role !== 'user') {
            const roleLabel = document.createElement('strong');
            roleLabel.textContent = role === 'assistant' ? 'Llama 3.2:3b' : 'System';
            contentDiv.appendChild(roleLabel);
        }

        const textDiv = document.createElement('p');
        textDiv.textContent = content;
        contentDiv.appendChild(textDiv);

        messageDiv.appendChild(avatarDiv);
        messageDiv.appendChild(contentDiv);
        messagesContainer.appendChild(messageDiv);

        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    setLoading(loading) {
        const sendBtn = document.getElementById('sendBtn');
        const sendBtnText = document.getElementById('sendBtnText');
        const loadingSpinner = document.getElementById('loadingSpinner');

        sendBtn.disabled = loading;

        if (loading) {
            sendBtnText.textContent = 'Thinking...';
            loadingSpinner.classList.remove('hidden');
        } else {
            sendBtnText.textContent = 'Send';
            loadingSpinner.classList.add('hidden');
        }
    }

    async loadSampleData() {
        try {
            const response = await fetch('/api/demo/sample-data');
            const data = await response.json();

            // Clear existing graph
            this.clearGraph();

            // Add sample entities
            if (data.entities) {
                this.addEntitiesToGraph(data.entities);
                this.updateExtractedEntities(data.entities);
            }

            // Add sample relationships
            if (data.relationships) {
                this.addRelationshipsToGraph(data.relationships);
                this.updateExtractedRelationships(data.relationships);
            }

            this.showSuccess('Sample data loaded successfully');

        } catch (error) {
            console.error('Failed to load sample data:', error);
            this.showError('Failed to load sample data');
        }
    }

    updateExtractedEntities(entities) {
        const entityList = document.getElementById('entityList');
        const placeholder = entityList.querySelector('.placeholder');

        if (placeholder) {
            placeholder.remove();
        }

        entities.forEach(entity => {
            const entityDiv = document.createElement('div');
            entityDiv.className = 'entity-item';
            entityDiv.innerHTML = `
                <div class="entity-name">${entity.name}</div>
                <div class="entity-type">${entity.type}</div>
                ${entity.description ? `<div class="entity-description">${entity.description}</div>` : ''}
            `;
            entityList.appendChild(entityDiv);
        });
    }

    updateExtractedRelationships(relationships) {
        const relationshipList = document.getElementById('relationshipList');
        const placeholder = relationshipList.querySelector('.placeholder');

        if (placeholder) {
            placeholder.remove();
        }

        relationships.forEach(rel => {
            const relDiv = document.createElement('div');
            relDiv.className = 'relationship-item';
            relDiv.innerHTML = `
                <div class="relationship-type">${rel.relationship_type || rel.relationship}</div>
                <div class="relationship-description">${rel.source} → ${rel.target}</div>
                ${rel.description ? `<div>${rel.description}</div>` : ''}
            `;
            relationshipList.appendChild(relDiv);
        });
    }

    updatePerformanceMetrics(metrics) {
        document.getElementById('modelUsed').textContent = metrics.modelUsed;
        document.getElementById('responseTime').textContent = `${metrics.responseTime}ms`;
        document.getElementById('entitiesExtracted').textContent = metrics.entitiesExtracted;
        document.getElementById('accuracyScore').textContent = '95%'; // Mock accuracy
    }

    // 3D Graph Implementation
    init3DScene() {
        const container = document.getElementById('graphCanvas');
        if (!container) return;

        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x1a1a1a);

        // Camera
        this.camera = new THREE.PerspectiveCamera(
            75,
            container.clientWidth / container.clientHeight,
            0.1,
            1000
        );
        this.camera.position.set(0, 0, 50);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(container.clientWidth, container.clientHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        container.appendChild(this.renderer.domElement);

        // Controls
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;

        // Lighting
        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(50, 50, 50);
        this.scene.add(directionalLight);

        // Mouse interaction
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();

        this.renderer.domElement.addEventListener('click', (event) => {
            const rect = container.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

            raycaster.setFromCamera(mouse, this.camera);
            const intersects = raycaster.intersectObjects(Array.from(this.nodeObjects.values()));

            if (intersects.length > 0) {
                const nodeObject = intersects[0].object;
                const nodeId = nodeObject.userData.nodeId;
                this.selectNode(nodeId);
            }
        });

        // Window resize
        window.addEventListener('resize', () => {
            this.camera.aspect = container.clientWidth / container.clientHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(container.clientWidth, container.clientHeight);
        });

        // Animation loop
        this.animate();
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        if (this.controls) this.controls.update();
        if (this.renderer && this.scene && this.camera) {
            this.renderer.render(this.scene, this.camera);
        }
    }

    addEntitiesToGraph(entities) {
        entities.forEach(entity => {
            if (this.nodes.has(entity.id)) return;

            this.nodes.set(entity.id, entity);

            // Create 3D node
            const geometry = new THREE.SphereGeometry(2, 16, 16);
            const material = new THREE.MeshLambertMaterial({ 
                color: entity.color || this.getTypeColor(entity.type)
            });

            const nodeObject = new THREE.Mesh(geometry, material);
            nodeObject.position.set(
                entity.x || (Math.random() - 0.5) * 100,
                entity.y || (Math.random() - 0.5) * 100,
                entity.z || (Math.random() - 0.5) * 50
            );
            nodeObject.userData = { nodeId: entity.id, nodeData: entity };

            this.scene.add(nodeObject);
            this.nodeObjects.set(entity.id, nodeObject);

            this.entityCount++;
        });

        this.updateGraphStats();
    }

    addRelationshipsToGraph(relationships) {
        relationships.forEach(rel => {
            if (this.edges.has(rel.id) || !this.nodes.has(rel.source) || !this.nodes.has(rel.target)) {
                return;
            }

            this.edges.set(rel.id, rel);

            const sourceNode = this.nodeObjects.get(rel.source);
            const targetNode = this.nodeObjects.get(rel.target);

            if (sourceNode && targetNode) {
                const points = [
                    sourceNode.position.clone(),
                    targetNode.position.clone()
                ];

                const geometry = new THREE.BufferGeometry().setFromPoints(points);
                const material = new THREE.LineBasicMaterial({ color: 0x999999, opacity: 0.7, transparent: true });
                const line = new THREE.Line(geometry, material);

                this.scene.add(line);
                this.edgeObjects.set(rel.id, line);

                this.relationshipCount++;
            }
        });

        this.updateGraphStats();
    }

    getTypeColor(type) {
        const colors = {
            'Technology': 0x3498db,
            'Concept': 0xe74c3c,
            'Method': 0x2ecc71,
            'Model': 0x9b59b6,
            'Person': 0xf39c12,
            'Organization': 0x1abc9c
        };
        return colors[type] || 0x95a5a6;
    }

    selectNode(nodeId) {
        // Clear previous selection
        if (this.selectedNode) {
            const prevObject = this.nodeObjects.get(this.selectedNode);
            if (prevObject) {
                prevObject.scale.set(1, 1, 1);
            }
        }

        this.selectedNode = nodeId;
        const nodeObject = this.nodeObjects.get(nodeId);
        const nodeData = this.nodes.get(nodeId);

        if (nodeObject && nodeData) {
            nodeObject.scale.set(1.5, 1.5, 1.5);
            this.showNodeDetails(nodeData);
        }
    }

    showNodeDetails(nodeData) {
        const selectedNodeInfo = document.getElementById('selectedNodeInfo');
        selectedNodeInfo.innerHTML = `
            <h4>${nodeData.name}</h4>
            <p><strong>Type:</strong> ${nodeData.type}</p>
            ${nodeData.description ? `<p><strong>Description:</strong> ${nodeData.description}</p>` : ''}
            <p><strong>Confidence:</strong> ${(nodeData.confidence * 100).toFixed(1)}%</p>
        `;
    }

    updateGraphStats() {
        document.getElementById('entityCount').textContent = this.entityCount;
        document.getElementById('relationshipCount').textContent = this.relationshipCount;
    }

    resetGraphView() {
        this.camera.position.set(0, 0, 50);
        this.controls.reset();
    }

    clearGraph() {
        // Remove all objects from scene
        this.nodeObjects.forEach(obj => this.scene.remove(obj));
        this.edgeObjects.forEach(obj => this.scene.remove(obj));

        // Clear maps
        this.nodes.clear();
        this.edges.clear();
        this.nodeObjects.clear();
        this.edgeObjects.clear();

        // Reset counters
        this.entityCount = 0;
        this.relationshipCount = 0;
        this.selectedNode = null;

        // Clear UI
        document.getElementById('entityList').innerHTML = '<p class="placeholder">Entities will appear here as you chat...</p>';
        document.getElementById('relationshipList').innerHTML = '<p class="placeholder">Relationships will appear here as you chat...</p>';
        document.getElementById('selectedNodeInfo').innerHTML = '<h4>Selected Entity</h4><p>Click on a node to see details</p>';

        this.updateGraphStats();
    }

    applyLayout(layoutType) {
        // Simplified layout application
        const positions = Array.from(this.nodeObjects.values());

        if (layoutType === 'circular') {
            const radius = 30;
            positions.forEach((obj, index) => {
                const angle = (index / positions.length) * Math.PI * 2;
                obj.position.x = Math.cos(angle) * radius;
                obj.position.y = Math.sin(angle) * radius;
                obj.position.z = 0;
            });
        } else if (layoutType === 'random') {
            positions.forEach(obj => {
                obj.position.x = (Math.random() - 0.5) * 100;
                obj.position.y = (Math.random() - 0.5) * 100;
                obj.position.z = (Math.random() - 0.5) * 50;
            });
        }

        // Update edge positions
        this.edges.forEach((rel, id) => {
            const line = this.edgeObjects.get(id);
            const sourceNode = this.nodeObjects.get(rel.source);
            const targetNode = this.nodeObjects.get(rel.target);

            if (line && sourceNode && targetNode) {
                const points = [sourceNode.position.clone(), targetNode.position.clone()];
                line.geometry.setFromPoints(points);
            }
        });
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
        }, 3000);
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new LiveDemo();
});