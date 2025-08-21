// Integrated Frontend Application connecting to FastAPI backend
// Real API integration with WebSocket support and 3D knowledge graph

class KnowledgeGraphApp {
  constructor() {
    // Backend API configuration
    this.apiBaseUrl = window.location.protocol + '//' + window.location.host;
    this.websocket = null;

    // 3D Scene setup
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;

    // Graph data
    this.nodes = new Map();
    this.edges = new Map();
    this.nodeObjects = new Map();
    this.edgeObjects = new Map();

    // UI state
    this.selectedNode = null;
    this.isProcessing = false;
    this.providers = {
      llm: {},
      embedding: {},
      current: { llm: 'openai', embedding: 'sentence_transformers' }
    };

    // Chat state
    this.chatHistory = [];

    this.init();
  }

  async init() {
    try {
      // Initialize 3D scene
      this.init3DScene();

      // Check backend health
      await this.checkBackendHealth();

      // Load provider status
      await this.loadProviderStatus();

      // Setup WebSocket connection
      this.setupWebSocket();

      // Setup UI event handlers
      this.setupEventHandlers();

      // Load existing graph data
      await this.loadGraphData();

      // Setup theme
      this.setupTheme();

      console.log('✅ Knowledge Graph App initialized successfully');

    } catch (error) {
      console.error('❌ Failed to initialize app:', error);
      this.showError('Failed to connect to backend. Please check if the server is running.');
    }
  }

  async checkBackendHealth() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/health`);
      if (!response.ok) throw new Error('Backend health check failed');

      const health = await response.json();
      console.log('🏥 Backend health:', health);

      if (!health.services?.llm) {
        this.showWarning('No LLM providers available. Please configure API keys.');
      }

      return health;
    } catch (error) {
      throw new Error(`Backend connection failed: ${error.message}`);
    }
  }

  async loadProviderStatus() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/providers/status`);
      const status = await response.json();

      this.providers.llm = status.llm_providers;
      this.providers.embedding = status.embedding_providers;
      this.providers.current.llm = status.current_llm;
      this.providers.current.embedding = status.current_embedding;

      this.updateProviderUI();

    } catch (error) {
      console.error('Failed to load provider status:', error);
    }
  }

  updateProviderUI() {
    // Update LLM provider dropdown
    const llmSelect = document.getElementById('llmProviderSelect');
    if (llmSelect) {
      llmSelect.innerHTML = '';
      Object.entries(this.providers.llm).forEach(([name, available]) => {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name.charAt(0).toUpperCase() + name.slice(1);
        option.disabled = !available;
        if (name === this.providers.current.llm) option.selected = true;
        llmSelect.appendChild(option);
      });
    }

    // Update provider status indicators
    const statusContainer = document.getElementById('providerStatus');
    if (statusContainer) {
      statusContainer.innerHTML = Object.entries(this.providers.llm)
        .map(([name, available]) => 
          `<span class="provider-status ${available ? 'available' : 'unavailable'}">${name}</span>`
        ).join('');
    }
  }

  setupWebSocket() {
    const wsUrl = `ws://${window.location.host}/ws`;

    try {
      this.websocket = new WebSocket(wsUrl);

      this.websocket.onopen = () => {
        console.log('🔌 WebSocket connected');
        this.showSuccess('Real-time connection established');

        // Send ping to keep connection alive
        setInterval(() => {
          if (this.websocket.readyState === WebSocket.OPEN) {
            this.websocket.send(JSON.stringify({ type: 'ping' }));
          }
        }, 30000);
      };

      this.websocket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleWebSocketMessage(data);
        } catch (error) {
          console.error('WebSocket message parse error:', error);
        }
      };

      this.websocket.onclose = () => {
        console.log('🔌 WebSocket disconnected');
        this.showWarning('Real-time connection lost. Attempting to reconnect...');

        // Attempt to reconnect after 5 seconds
        setTimeout(() => this.setupWebSocket(), 5000);
      };

      this.websocket.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

    } catch (error) {
      console.error('Failed to setup WebSocket:', error);
    }
  }

  handleWebSocketMessage(data) {
    switch (data.type) {
      case 'graph_update':
        this.handleGraphUpdate(data);
        break;
      case 'document_processed':
        this.handleDocumentProcessed(data);
        break;
      case 'graph_cleared':
        this.handleGraphCleared();
        break;
      case 'pong':
        // Keep-alive response
        break;
      default:
        console.log('Unknown WebSocket message:', data);
    }
  }

  handleGraphUpdate(data) {
    // Add new entities
    if (data.entities) {
      data.entities.forEach(entity => {
        this.addNodeToScene(entity, true); // true = animate
      });
    }

    // Add new relationships
    if (data.relationships) {
      data.relationships.forEach(relationship => {
        this.addEdgeToScene(relationship, true); // true = animate
      });
    }

    this.updateGraphStats();
    this.showSuccess(`Graph updated: +${data.entities?.length || 0} entities, +${data.relationships?.length || 0} relationships`);
  }

  setupEventHandlers() {
    // Chat functionality
    const chatInput = document.getElementById('chatInput');
    const sendButton = document.getElementById('sendChatBtn');
    const clearChatButton = document.getElementById('clearChatBtn');

    if (chatInput && sendButton) {
      const handleSend = () => this.sendChatMessage();
      sendButton.addEventListener('click', handleSend);
      chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          handleSend();
        }
      });
    }

    if (clearChatButton) {
      clearChatButton.addEventListener('click', () => this.clearChat());
    }

    // Document upload
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');

    if (uploadArea && fileInput) {
      uploadArea.addEventListener('click', () => fileInput.click());
      uploadArea.addEventListener('dragover', this.handleDragOver.bind(this));
      uploadArea.addEventListener('drop', this.handleDrop.bind(this));
      fileInput.addEventListener('change', this.handleFileSelect.bind(this));
    }

    // Provider selection
    const llmSelect = document.getElementById('llmProviderSelect');
    if (llmSelect) {
      llmSelect.addEventListener('change', (e) => this.switchLLMProvider(e.target.value));
    }

    // Graph controls
    document.getElementById('zoomInBtn')?.addEventListener('click', () => this.zoomCamera(0.8));
    document.getElementById('zoomOutBtn')?.addEventListener('click', () => this.zoomCamera(1.2));
    document.getElementById('resetViewBtn')?.addEventListener('click', () => this.resetCamera());
    document.getElementById('exportGraphBtn')?.addEventListener('click', () => this.exportGraph());
    document.getElementById('clearGraphBtn')?.addEventListener('click', () => this.clearGraph());

    // Search functionality
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      let searchTimeout;
      searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => this.searchGraph(e.target.value), 300);
      });
    }

    // Theme toggle
    document.getElementById('themeToggle')?.addEventListener('click', this.toggleTheme.bind(this));
  }

  async sendChatMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();

    if (!message || this.isProcessing) return;

    this.isProcessing = true;
    input.value = '';

    // Add user message to chat
    this.addChatMessage('user', message);

    // Show processing indicator
    const typingIndicator = document.getElementById('typingIndicator');
    if (typingIndicator) {
      typingIndicator.classList.remove('hidden');
    }

    try {
      const response = await fetch(`${this.apiBaseUrl}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: message,
          chat_history: this.chatHistory,
          llm_provider: this.providers.current.llm,
          extract_entities: true
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      // Add assistant response to chat
      this.addChatMessage('assistant', data.response);

      // Update chat history
      this.chatHistory.push(
        { role: 'user', content: message },
        { role: 'assistant', content: data.response }
      );

      // Graph updates are handled via WebSocket

    } catch (error) {
      console.error('Chat error:', error);
      this.addChatMessage('system', `Error: ${error.message}`);
      this.showError('Failed to process message');
    } finally {
      this.isProcessing = false;
      if (typingIndicator) {
        typingIndicator.classList.add('hidden');
      }
    }
  }

  addChatMessage(role, content) {
    const messagesContainer = document.getElementById('chatMessages');
    if (!messagesContainer) return;

    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message chat-message--${role}`;

    const roleSpan = document.createElement('span');
    roleSpan.className = 'chat-message__role';
    roleSpan.textContent = role === 'user' ? 'You' : role === 'assistant' ? 'AI' : 'System';

    const contentDiv = document.createElement('div');
    contentDiv.className = 'chat-message__content';
    contentDiv.textContent = content;

    messageDiv.appendChild(roleSpan);
    messageDiv.appendChild(contentDiv);
    messagesContainer.appendChild(messageDiv);

    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  clearChat() {
    const messagesContainer = document.getElementById('chatMessages');
    if (messagesContainer) {
      messagesContainer.innerHTML = '';
    }
    this.chatHistory = [];
  }

  async handleFileSelect(event) {
    const files = event.target.files;
    if (files.length > 0) {
      await this.uploadDocument(files[0]);
    }
  }

  handleDragOver(event) {
    event.preventDefault();
    event.currentTarget.classList.add('dragover');
  }

  async handleDrop(event) {
    event.preventDefault();
    event.currentTarget.classList.remove('dragover');

    const files = event.dataTransfer.files;
    if (files.length > 0) {
      await this.uploadDocument(files[0]);
    }
  }

  async uploadDocument(file) {
    if (this.isProcessing) return;

    // Validate file
    const maxSize = 50 * 1024 * 1024; // 50MB
    const supportedTypes = ['.pdf', '.docx', '.txt', '.md'];
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();

    if (file.size > maxSize) {
      this.showError('File size exceeds 50MB limit');
      return;
    }

    if (!supportedTypes.includes(fileExtension)) {
      this.showError('Unsupported file type. Please upload PDF, DOCX, TXT, or MD files.');
      return;
    }

    this.isProcessing = true;
    this.updateUploadStatus(`Uploading ${file.name}...`, 'processing');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${this.apiBaseUrl}/documents/upload`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `Upload failed: ${response.status}`);
      }

      const result = await response.json();

      this.updateUploadStatus(
        `✅ Processed ${file.name}: ${result.entities_extracted} entities, ${result.relationships_extracted} relationships`, 
        'success'
      );

      // Update document list
      this.addDocumentToList({
        filename: result.filename,
        fileSize: result.file_size,
        entitiesExtracted: result.entities_extracted,
        relationshipsExtracted: result.relationships_extracted,
        processingTime: result.processing_time
      });

    } catch (error) {
      console.error('Upload error:', error);
      this.updateUploadStatus(`❌ Failed to process ${file.name}: ${error.message}`, 'error');
      this.showError(error.message);
    } finally {
      this.isProcessing = false;
    }
  }

  updateUploadStatus(message, type) {
    const statusEl = document.getElementById('uploadStatus');
    if (statusEl) {
      statusEl.textContent = message;
      statusEl.className = `upload-status upload-status--${type}`;

      if (type === 'success' || type === 'error') {
        setTimeout(() => {
          statusEl.textContent = '';
          statusEl.className = 'upload-status';
        }, 5000);
      }
    }
  }

  addDocumentToList(doc) {
    const listContainer = document.getElementById('documentList');
    if (!listContainer) return;

    const docItem = document.createElement('div');
    docItem.className = 'document-item';
    docItem.innerHTML = `
      <div class="document-item__info">
        <div class="document-item__name">${doc.filename}</div>
        <div class="document-item__stats">
          ${doc.entitiesExtracted} entities • ${doc.relationshipsExtracted} relationships
        </div>
      </div>
      <button class="btn btn--sm btn--outline document-item__remove" onclick="this.parentElement.remove()">×</button>
    `;

    listContainer.appendChild(docItem);
  }

  async switchLLMProvider(providerName) {
    try {
      const response = await fetch(`${this.apiBaseUrl}/providers/llm/set/${providerName}`, {
        method: 'POST'
      });

      if (response.ok) {
        this.providers.current.llm = providerName;
        this.showSuccess(`Switched to ${providerName} LLM provider`);
      } else {
        throw new Error('Failed to switch provider');
      }
    } catch (error) {
      this.showError(`Failed to switch LLM provider: ${error.message}`);
    }
  }

  async searchGraph(query) {
    if (!query.trim()) {
      this.clearHighlights();
      return;
    }

    try {
      const response = await fetch(`${this.apiBaseUrl}/graph/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: query,
          max_results: 10,
          similarity_threshold: 0.5
        })
      });

      const data = await response.json();
      this.highlightSearchResults(data.results);

    } catch (error) {
      console.error('Search error:', error);
    }
  }

  highlightSearchResults(results) {
    // Clear previous highlights
    this.clearHighlights();

    // Highlight matching nodes
    results.forEach(result => {
      // This is a simplified version - in reality you'd match results to nodes
      // based on metadata and highlight accordingly
      console.log('Search result:', result);
    });
  }

  clearHighlights() {
    // Reset all node colors
    this.nodeObjects.forEach((obj, nodeId) => {
      const node = this.nodes.get(nodeId);
      if (node && obj.material) {
        obj.material.color.setHex(parseInt(node.color.replace('#', '0x')));
      }
    });
  }

  async loadGraphData() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/graph/data`);
      if (!response.ok) return;

      const graphData = await response.json();

      // Clear existing graph
      this.clearScene();

      // Add nodes
      graphData.nodes?.forEach(node => {
        this.addNodeToScene(node, false);
      });

      // Add edges
      graphData.edges?.forEach(edge => {
        this.addEdgeToScene(edge, false);
      });

      // Update stats
      this.updateGraphStats();

      console.log(`Loaded graph: ${graphData.nodes?.length || 0} nodes, ${graphData.edges?.length || 0} edges`);

    } catch (error) {
      console.error('Failed to load graph data:', error);
    }
  }

  async exportGraph() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/graph/export`);
      const data = await response.json();

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      a.download = 'knowledge_graph.json';
      a.click();

      URL.revokeObjectURL(url);
      this.showSuccess('Graph exported successfully');

    } catch (error) {
      this.showError('Failed to export graph');
    }
  }

  async clearGraph() {
    if (!confirm('Are you sure you want to clear all graph data? This cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch(`${this.apiBaseUrl}/graph/clear`, { method: 'DELETE' });
      if (response.ok) {
        this.clearScene();
        this.updateGraphStats();
        this.showSuccess('Graph cleared successfully');
      }
    } catch (error) {
      this.showError('Failed to clear graph');
    }
  }

  // 3D Scene Management
  init3DScene() {
    const container = document.getElementById('graphContainer');
    if (!container) return;

    // Scene setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a1a1a);

    // Camera setup
    this.camera = new THREE.PerspectiveCamera(
      75,
      container.clientWidth / container.clientHeight,
      0.1,
      10000
    );
    this.camera.position.set(0, 0, 100);

    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(this.renderer.domElement);

    // Controls setup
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
      mouse.x = (event.clientX / container.clientWidth) * 2 - 1;
      mouse.y = -(event.clientY / container.clientHeight) * 2 + 1;

      raycaster.setFromCamera(mouse, this.camera);
      const intersects = raycaster.intersectObjects(Array.from(this.nodeObjects.values()));

      if (intersects.length > 0) {
        const nodeObject = intersects[0].object;
        const nodeId = nodeObject.userData.nodeId;
        this.selectNode(nodeId);
      }
    });

    // Window resize handling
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

  addNodeToScene(nodeData, animate = false) {
    if (this.nodes.has(nodeData.id)) return;

    this.nodes.set(nodeData.id, nodeData);

    // Create node geometry
    const geometry = new THREE.SphereGeometry(nodeData.size || 2, 16, 16);
    const material = new THREE.MeshLambertMaterial({ 
      color: nodeData.color || '#3498db',
      transparent: true,
      opacity: nodeData.opacity || 1.0
    });

    const nodeObject = new THREE.Mesh(geometry, material);
    nodeObject.position.set(nodeData.x || 0, nodeData.y || 0, nodeData.z || 0);
    nodeObject.userData = { nodeId: nodeData.id, nodeData: nodeData };

    // Add text label
    const labelDiv = document.createElement('div');
    labelDiv.className = 'node-label';
    labelDiv.textContent = nodeData.name;
    labelDiv.style.display = 'none';

    this.scene.add(nodeObject);
    this.nodeObjects.set(nodeData.id, nodeObject);

    // Animation
    if (animate) {
      const originalScale = nodeObject.scale.clone();
      nodeObject.scale.set(0, 0, 0);

      new TWEEN.Tween(nodeObject.scale)
        .to(originalScale, 500)
        .easing(TWEEN.Easing.Elastic.Out)
        .start();
    }
  }

  addEdgeToScene(edgeData, animate = false) {
    if (this.edges.has(edgeData.id)) return;
    if (!this.nodes.has(edgeData.source) || !this.nodes.has(edgeData.target)) return;

    this.edges.set(edgeData.id, edgeData);

    const sourceNode = this.nodes.get(edgeData.source);
    const targetNode = this.nodes.get(edgeData.target);

    // Create edge geometry
    const points = [
      new THREE.Vector3(sourceNode.x, sourceNode.y, sourceNode.z),
      new THREE.Vector3(targetNode.x, targetNode.y, targetNode.z)
    ];

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ 
      color: edgeData.color || '#95a5a6',
      transparent: true,
      opacity: edgeData.opacity || 0.7
    });

    const edgeObject = new THREE.Line(geometry, material);
    edgeObject.userData = { edgeId: edgeData.id, edgeData: edgeData };

    this.scene.add(edgeObject);
    this.edgeObjects.set(edgeData.id, edgeObject);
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

    if (nodeObject) {
      // Highlight selected node
      nodeObject.scale.set(1.5, 1.5, 1.5);

      // Show node details
      this.showNodeDetails(nodeData);
    }
  }

  showNodeDetails(nodeData) {
    const detailsPanel = document.getElementById('nodeDetails');
    if (!detailsPanel || !nodeData) return;

    detailsPanel.innerHTML = `
      <div class="node-details">
        <h3>${nodeData.name}</h3>
        <p><strong>Type:</strong> ${nodeData.type}</p>
        ${nodeData.description ? `<p><strong>Description:</strong> ${nodeData.description}</p>` : ''}
        <p><strong>Source:</strong> ${nodeData.source || 'Unknown'}</p>
        <p><strong>Confidence:</strong> ${(nodeData.confidence * 100).toFixed(1)}%</p>
        <div class="node-actions">
          <button class="btn btn--sm btn--outline" onclick="app.focusOnNode('${nodeData.id}')">Focus</button>
          <button class="btn btn--sm btn--outline" onclick="app.showNodeNeighborhood('${nodeData.id}')">Neighborhood</button>
        </div>
      </div>
    `;
  }

  focusOnNode(nodeId) {
    const nodeData = this.nodes.get(nodeId);
    if (!nodeData) return;

    // Animate camera to node position
    const targetPosition = new THREE.Vector3(nodeData.x, nodeData.y, nodeData.z + 50);

    new TWEEN.Tween(this.camera.position)
      .to(targetPosition, 1000)
      .easing(TWEEN.Easing.Quadratic.Out)
      .start();
  }

  clearScene() {
    // Remove all node and edge objects
    this.nodeObjects.forEach(obj => this.scene.remove(obj));
    this.edgeObjects.forEach(obj => this.scene.remove(obj));

    this.nodes.clear();
    this.edges.clear();
    this.nodeObjects.clear();
    this.edgeObjects.clear();

    this.selectedNode = null;

    // Clear node details
    const detailsPanel = document.getElementById('nodeDetails');
    if (detailsPanel) {
      detailsPanel.innerHTML = '<p>Select a node to view details</p>';
    }
  }

  updateGraphStats() {
    const statsEl = document.getElementById('graphStats');
    if (statsEl) {
      statsEl.innerHTML = `
        <span>Nodes: ${this.nodes.size}</span>
        <span>Edges: ${this.edges.size}</span>
      `;
    }
  }

  zoomCamera(factor) {
    this.camera.position.multiplyScalar(factor);
  }

  resetCamera() {
    this.camera.position.set(0, 0, 100);
    this.controls.reset();
  }

  setupTheme() {
    const theme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', theme);
  }

  toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const newTheme = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);

    // Update 3D scene background
    if (this.scene) {
      this.scene.background = new THREE.Color(newTheme === 'dark' ? 0x1a1a1a : 0xf0f0f0);
    }
  }

  // Utility methods
  showSuccess(message) {
    this.showNotification(message, 'success');
  }

  showError(message) {
    this.showNotification(message, 'error');
  }

  showWarning(message) {
    this.showNotification(message, 'warning');
  }

  showNotification(message, type) {
    // Simple notification system
    const notification = document.createElement('div');
    notification.className = `notification notification--${type}`;
    notification.textContent = message;

    document.body.appendChild(notification);

    setTimeout(() => {
      notification.classList.add('notification--show');
    }, 100);

    setTimeout(() => {
      notification.classList.remove('notification--show');
      setTimeout(() => notification.remove(), 300);
    }, 4000);
  }
}

// Initialize app when DOM is loaded
let app;
document.addEventListener('DOMContentLoaded', () => {
  app = new KnowledgeGraphApp();
});

// TWEEN.js integration for animations
const TWEEN = {
  update: function() {
    requestAnimationFrame(TWEEN.update);
  },
  Tween: function(object) {
    return {
      to: function(target, duration) {
        return {
          easing: function(easing) {
            return {
              start: function() {
                // Simplified tween implementation
                const start = Date.now();
                const startValues = { ...object };

                const animate = () => {
                  const now = Date.now();
                  const elapsed = now - start;
                  const progress = Math.min(elapsed / duration, 1);

                  Object.keys(target).forEach(key => {
                    if (typeof startValues[key] === 'number') {
                      object[key] = startValues[key] + (target[key] - startValues[key]) * progress;
                    }
                  });

                  if (progress < 1) {
                    requestAnimationFrame(animate);
                  }
                };
                animate();
              }
            };
          }
        };
      }
    };
  },
  Easing: {
    Quadratic: {
      Out: t => t * (2 - t)
    },
    Elastic: {
      Out: t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t) * Math.sin((t - 0.1) * 5 * Math.PI)
    }
  }
};

// Start TWEEN update loop
TWEEN.update();
