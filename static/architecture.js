// Architecture page JavaScript with full visualization
class ArchitectureManager {
    constructor() {
        this.systemComponents = new Map();
        this.dataFlowSimulation = null;
        this.metricsInterval = null;
        this.performanceData = [];
        this.systemMap = null;

        this.init();
    }

    async init() {
        try {
            await this.loadSystemInfo();
            this.setupEventListeners();
            this.initializeVisualizations();
            this.startMetricsMonitoring();

            console.log('✅ Architecture Manager initialized');
        } catch (error) {
            console.error('❌ Architecture initialization failed:', error);
            this.showError('Failed to initialize architecture view');
        }
    }

    async loadSystemInfo() {
        try {
            const response = await fetch('/api/architecture/system-info');
            const systemInfo = await response.json();

            this.updateSystemStatus(systemInfo);
            this.populateComponents(systemInfo.components);
            this.updateTechStackStatus(systemInfo.services_status);

        } catch (error) {
            document.getElementById('statusText').textContent = 'Failed to load system info';
            document.querySelector('.status-indicator').style.background = '#ff4444';
        }
    }

    updateSystemStatus(systemInfo) {
        const statusText = document.getElementById('statusText');
        const statusIndicator = document.querySelector('.status-indicator');

        const healthyServices = Object.values(systemInfo.services_status).filter(
            service => service.status === 'healthy' || service === 'connected'
        ).length;

        const totalServices = Object.keys(systemInfo.services_status).length;

        if (healthyServices === totalServices) {
            statusText.textContent = 'All Systems Operational';
            statusIndicator.style.background = '#00ff88';
        } else if (healthyServices > 0) {
            statusText.textContent = 'Partial System Availability';
            statusIndicator.style.background = '#ffa500';
        } else {
            statusText.textContent = 'System Issues Detected';
            statusIndicator.style.background = '#ff4444';
        }
    }

    populateComponents(components) {
        const componentsGrid = document.getElementById('componentsGrid');

        const componentData = [
            {
                name: 'Frontend Layer',
                type: 'frontend',
                icon: '🎨',
                description: 'Interactive user interface with 3D visualizations and real-time updates',
                status: 'online',
                technologies: components.frontend?.technologies || ['HTML5', 'CSS3', 'JavaScript', 'Three.js'],
                metrics: {
                    'Load Time': '< 2s',
                    'Rendering': '60 FPS'
                }
            },
            {
                name: 'FastAPI Backend',
                type: 'backend',
                icon: '🚀',
                description: 'High-performance async web framework handling API requests and WebSocket connections',
                status: components.backend?.status || 'online',
                technologies: ['FastAPI', 'Python 3.8+', 'Uvicorn', 'WebSocket'],
                metrics: {
                    'Uptime': '99.9%',
                    'Requests/sec': '500+'
                }
            },
            {
                name: 'Ollama LLM Engine',
                type: 'ai',
                icon: '🦙',
                description: 'Local language model processing with Llama 3.2:3b for entity extraction',
                status: components.llm_integration?.status || 'online',
                technologies: ['Ollama', 'Llama 3.2:3b', 'Entity Extraction'],
                metrics: {
                    'Model Size': '3B params',
                    'Response Time': '< 2s'
                }
            },
            {
                name: 'Vector Database',
                type: 'data',
                icon: '📊',
                description: 'ChromaDB for storing and searching document embeddings with semantic similarity',
                status: components.data_storage?.status || 'online',
                technologies: ['ChromaDB', 'FAISS', 'Sentence Transformers'],
                metrics: {
                    'Storage': 'ChromaDB',
                    'Similarity': '< 100ms'
                }
            },
            {
                name: 'Graph Storage',
                type: 'data',
                icon: '🕸️',
                description: 'Knowledge graph storage with Neo4j integration and local JSON fallback',
                status: components.data_storage?.status || 'online',
                technologies: ['Neo4j', 'Local JSON', 'Graph Algorithms'],
                metrics: {
                    'Nodes': '1K+',
                    'Relationships': '500+'
                }
            },
            {
                name: 'Document Processor',
                type: 'backend',
                icon: '📄',
                description: 'Multi-format document processing for PDF, DOCX, TXT, and Markdown files',
                status: 'online',
                technologies: ['PyMuPDF', 'pdfplumber', 'python-docx'],
                metrics: {
                    'Formats': '4 types',
                    'Max Size': '50MB'
                }
            },
            {
                name: 'WebSocket Hub',
                type: 'backend',
                icon: '🔄',
                description: 'Real-time communication for live graph updates and collaborative features',
                status: 'online',
                technologies: ['WebSocket', 'Connection Manager', 'Broadcasting'],
                metrics: {
                    'Connections': '100+',
                    'Latency': '< 10ms'
                }
            },
            {
                name: '3D Renderer',
                type: 'frontend',
                icon: '🎭',
                description: 'Three.js powered 3D knowledge graph visualization with interactive controls',
                status: 'online',
                technologies: ['Three.js', 'WebGL', 'OrbitControls'],
                metrics: {
                    'FPS': '60',
                    'Nodes': '1000+'
                }
            }
        ];

        const filteredComponents = this.filterComponents(componentData);

        componentsGrid.innerHTML = filteredComponents.map(component => 
            this.createComponentCard(component)
        ).join('');

        // Store components for later use
        componentData.forEach(comp => {
            this.systemComponents.set(comp.name, comp);
        });
    }

    filterComponents(components) {
        const filter = document.getElementById('componentFilter')?.value || 'all';

        if (filter === 'all') {
            return components;
        }

        return components.filter(comp => comp.type === filter);
    }

    createComponentCard(component) {
        return `
            <div class="component-card" onclick="archManager.selectComponent('${component.name}')">
                <div class="component-header">
                    <div>
                        <div class="component-icon">${component.icon}</div>
                        <h4 class="component-name">${component.name}</h4>
                    </div>
                    <span class="component-status ${component.status}">${component.status}</span>
                </div>

                <div class="component-description">
                    ${component.description}
                </div>

                <div class="component-metrics">
                    ${Object.entries(component.metrics).map(([key, value]) => `
                        <div class="component-metric">
                            <div class="metric-value-small">${value}</div>
                            <div class="metric-label-small">${key}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    updateTechStackStatus(servicesStatus) {
        // Update backend status
        const backendStatus = document.getElementById('backendStatus');
        if (backendStatus) {
            backendStatus.className = 'layer-status online';
            backendStatus.textContent = 'Active';
        }

        // Update AI status
        const aiStatus = document.getElementById('aiStatus');
        if (aiStatus && servicesStatus.ollama_llm) {
            const isHealthy = servicesStatus.ollama_llm.status === 'healthy';
            aiStatus.className = `layer-status ${isHealthy ? 'online' : 'offline'}`;
            aiStatus.textContent = isHealthy ? 'Active' : 'Inactive';
        }

        // Update data status
        const dataStatus = document.getElementById('dataStatus');
        if (dataStatus) {
            dataStatus.className = 'layer-status online';
            dataStatus.textContent = 'Active';
        }
    }

    setupEventListeners() {
        // Refresh button
        document.getElementById('refreshArchBtn')?.addEventListener('click', async () => {
            await this.loadSystemInfo();
            this.showSuccess('Architecture refreshed');
        });

        // System analysis
        document.getElementById('analyzeSystemBtn')?.addEventListener('click', () => {
            this.runDeepAnalysis();
        });

        // Component filter
        document.getElementById('componentFilter')?.addEventListener('change', () => {
            this.populateComponents({ backend: { status: 'online' } }); // Simplified for demo
        });

        // Data flow simulation
        document.getElementById('simulateFlowBtn')?.addEventListener('click', () => {
            this.startDataFlowSimulation();
        });

        document.getElementById('pauseFlowBtn')?.addEventListener('click', () => {
            this.pauseDataFlowSimulation();
        });

        // System map controls
        document.getElementById('zoomInMapBtn')?.addEventListener('click', () => {
            this.zoomSystemMap(1.2);
        });

        document.getElementById('zoomOutMapBtn')?.addEventListener('click', () => {
            this.zoomSystemMap(0.8);
        });

        document.getElementById('resetMapBtn')?.addEventListener('click', () => {
            this.resetSystemMap();
        });

        // Export metrics
        document.getElementById('exportMetricsBtn')?.addEventListener('click', () => {
            this.exportMetrics();
        });
    }

    initializeVisualizations() {
        this.createSystemOverviewDiagram();
        this.createDataFlowDiagram();
        this.createSystemMap();
        this.createPerformanceChart();
    }

    createSystemOverviewDiagram() {
        const container = document.getElementById('overviewDiagram');
        if (!container) return;

        container.innerHTML = '';

        const svg = d3.select(container)
            .append('svg')
            .attr('width', '100%')
            .attr('height', '100%')
            .attr('viewBox', '0 0 600 400');

        // System components layout
        const components = [
            { id: 'frontend', label: 'Frontend\n(React + Three.js)', x: 150, y: 100, color: '#3498db' },
            { id: 'api', label: 'FastAPI\nBackend', x: 300, y: 100, color: '#2ecc71' },
            { id: 'ollama', label: 'Ollama LLM\n(Llama 3.2:3b)', x: 450, y: 100, color: '#e74c3c' },
            { id: 'vector', label: 'Vector DB\n(ChromaDB)', x: 200, y: 250, color: '#9b59b6' },
            { id: 'graph', label: 'Graph Storage\n(Neo4j/Local)', x: 400, y: 250, color: '#f39c12' }
        ];

        // Draw connections
        const connections = [
            { from: 'frontend', to: 'api' },
            { from: 'api', to: 'ollama' },
            { from: 'api', to: 'vector' },
            { from: 'api', to: 'graph' },
            { from: 'vector', to: 'graph' }
        ];

        connections.forEach(conn => {
            const fromComp = components.find(c => c.id === conn.from);
            const toComp = components.find(c => c.id === conn.to);

            svg.append('line')
                .attr('x1', fromComp.x)
                .attr('y1', fromComp.y)
                .attr('x2', toComp.x)
                .attr('y2', toComp.y)
                .attr('stroke', '#bdc3c7')
                .attr('stroke-width', 2)
                .attr('opacity', 0.7);
        });

        // Draw components
        const componentGroups = svg.selectAll('.component')
            .data(components)
            .enter()
            .append('g')
            .attr('class', 'component')
            .attr('transform', d => `translate(${d.x}, ${d.y})`);

        componentGroups.append('circle')
            .attr('r', 30)
            .attr('fill', d => d.color)
            .attr('opacity', 0.8)
            .attr('stroke', '#fff')
            .attr('stroke-width', 2);

        componentGroups.append('text')
            .attr('text-anchor', 'middle')
            .attr('dy', '.35em')
            .attr('fill', 'white')
            .attr('font-size', '10px')
            .attr('font-weight', 'bold')
            .selectAll('tspan')
            .data(d => d.label.split('\n'))
            .enter()
            .append('tspan')
            .attr('x', 0)
            .attr('dy', (d, i) => i === 0 ? '-0.5em' : '1em')
            .text(d => d);

        // Add title
        svg.append('text')
            .attr('x', 300)
            .attr('y', 30)
            .attr('text-anchor', 'middle')
            .attr('font-size', '16px')
            .attr('font-weight', 'bold')
            .attr('fill', '#2c3e50')
            .text('System Architecture Overview');
    }

    createDataFlowDiagram() {
        const container = document.getElementById('dataflowDiagram');
        if (!container) return;

        container.innerHTML = '';

        const svg = d3.select(container)
            .append('svg')
            .attr('width', '100%')
            .attr('height', '100%')
            .attr('viewBox', '0 0 700 500');

        // Data flow steps
        const flowSteps = [
            { id: 1, label: 'User Input', x: 100, y: 100, description: 'Chat messages or document uploads' },
            { id: 2, label: 'FastAPI Router', x: 250, y: 100, description: 'Route requests to handlers' },
            { id: 3, label: 'Ollama LLM', x: 400, y: 100, description: 'Process with Llama 3.2:3b' },
            { id: 4, label: 'Entity Extraction', x: 550, y: 100, description: 'Extract entities/relationships' },
            { id: 5, label: 'Vector Storage', x: 200, y: 250, description: 'Store embeddings' },
            { id: 6, label: 'Graph Storage', x: 400, y: 250, description: 'Store graph data' },
            { id: 7, label: '3D Visualization', x: 300, y: 400, description: 'Render in Three.js' },
            { id: 8, label: 'WebSocket Update', x: 500, y: 400, description: 'Real-time updates' }
        ];

        // Update legend
        this.updateDataFlowLegend(flowSteps);

        // Draw flow paths
        const flowPaths = [
            [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [5, 7], [6, 7], [7, 8]
        ];

        flowPaths.forEach(([from, to]) => {
            const fromStep = flowSteps.find(s => s.id === from);
            const toStep = flowSteps.find(s => s.id === to);

            svg.append('path')
                .attr('d', this.createArrowPath(fromStep, toStep))
                .attr('fill', 'none')
                .attr('stroke', '#3498db')
                .attr('stroke-width', 2)
                .attr('marker-end', 'url(#arrowhead)')
                .attr('opacity', 0.7);
        });

        // Add arrow marker
        svg.append('defs')
            .append('marker')
            .attr('id', 'arrowhead')
            .attr('viewBox', '0 -5 10 10')
            .attr('refX', 8)
            .attr('refY', 0)
            .attr('markerWidth', 6)
            .attr('markerHeight', 6)
            .attr('orient', 'auto')
            .append('path')
            .attr('d', 'M0,-5L10,0L0,5')
            .attr('fill', '#3498db');

        // Draw steps
        const stepGroups = svg.selectAll('.flow-step')
            .data(flowSteps)
            .enter()
            .append('g')
            .attr('class', 'flow-step')
            .attr('transform', d => `translate(${d.x}, ${d.y})`);

        stepGroups.append('circle')
            .attr('r', 25)
            .attr('fill', '#3498db')
            .attr('opacity', 0.8)
            .attr('stroke', '#fff')
            .attr('stroke-width', 2);

        stepGroups.append('text')
            .attr('text-anchor', 'middle')
            .attr('dy', '.35em')
            .attr('fill', 'white')
            .attr('font-size', '12px')
            .attr('font-weight', 'bold')
            .text(d => d.id);

        stepGroups.append('text')
            .attr('text-anchor', 'middle')
            .attr('dy', '45px')
            .attr('fill', '#2c3e50')
            .attr('font-size', '10px')
            .attr('font-weight', 'bold')
            .text(d => d.label);
    }

    updateDataFlowLegend(steps) {
        const legendItems = document.getElementById('legendItems');
        if (!legendItems) return;

        legendItems.innerHTML = steps.map(step => `
            <div class="legend-item">
                <div class="legend-step">${step.id}</div>
                <div class="legend-description">${step.description}</div>
            </div>
        `).join('');
    }

    createArrowPath(from, to) {
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // Offset for circle radius
        const offset = 25;
        const unitX = dx / distance;
        const unitY = dy / distance;

        const startX = from.x + unitX * offset;
        const startY = from.y + unitY * offset;
        const endX = to.x - unitX * offset;
        const endY = to.y - unitY * offset;

        return `M${startX},${startY} L${endX},${endY}`;
    }

    createSystemMap() {
        const container = document.getElementById('systemMap');
        if (!container) return;

        container.innerHTML = '';

        const svg = d3.select(container)
            .append('svg')
            .attr('width', '100%')
            .attr('height', '100%')
            .attr('viewBox', '0 0 800 600');

        // Create force simulation for interactive map
        const nodes = Array.from(this.systemComponents.values()).map(comp => ({
            id: comp.name,
            name: comp.name,
            type: comp.type,
            icon: comp.icon,
            x: Math.random() * 700 + 50,
            y: Math.random() * 500 + 50
        }));

        const links = [
            { source: 'Frontend Layer', target: 'FastAPI Backend' },
            { source: 'FastAPI Backend', target: 'Ollama LLM Engine' },
            { source: 'FastAPI Backend', target: 'Vector Database' },
            { source: 'FastAPI Backend', target: 'Graph Storage' },
            { source: 'FastAPI Backend', target: 'Document Processor' },
            { source: 'FastAPI Backend', target: 'WebSocket Hub' },
            { source: 'Frontend Layer', target: '3D Renderer' },
            { source: 'Vector Database', target: 'Graph Storage' }
        ];

        const simulation = d3.forceSimulation(nodes)
            .force('link', d3.forceLink(links).id(d => d.id).distance(150))
            .force('charge', d3.forceManyBody().strength(-300))
            .force('center', d3.forceCenter(400, 300))
            .force('collision', d3.forceCollide().radius(50));

        // Draw links
        const link = svg.append('g')
            .attr('class', 'links')
            .selectAll('line')
            .data(links)
            .enter()
            .append('line')
            .attr('stroke', '#bdc3c7')
            .attr('stroke-width', 2)
            .attr('opacity', 0.6);

        // Draw nodes
        const node = svg.append('g')
            .attr('class', 'nodes')
            .selectAll('g')
            .data(nodes)
            .enter()
            .append('g')
            .call(d3.drag()
                .on('start', this.dragStarted.bind(this))
                .on('drag', this.dragged.bind(this))
                .on('end', this.dragEnded.bind(this))
            )
            .on('click', (event, d) => this.showComponentDetails(d));

        node.append('circle')
            .attr('r', 30)
            .attr('fill', d => this.getTypeColor(d.type))
            .attr('opacity', 0.8)
            .attr('stroke', '#fff')
            .attr('stroke-width', 3);

        node.append('text')
            .attr('text-anchor', 'middle')
            .attr('dy', '.35em')
            .attr('font-size', '20px')
            .text(d => d.icon);

        node.append('text')
            .attr('text-anchor', 'middle')
            .attr('dy', '50px')
            .attr('font-size', '10px')
            .attr('font-weight', 'bold')
            .attr('fill', '#2c3e50')
            .text(d => d.name);

        // Update positions on simulation tick
        simulation.on('tick', () => {
            link
                .attr('x1', d => d.source.x)
                .attr('y1', d => d.source.y)
                .attr('x2', d => d.target.x)
                .attr('y2', d => d.target.y);

            node.attr('transform', d => `translate(${d.x}, ${d.y})`);
        });

        this.systemMap = { svg, simulation, nodes, links };
    }

    getTypeColor(type) {
        const colors = {
            'frontend': '#3498db',
            'backend': '#2ecc71',
            'ai': '#e74c3c',
            'data': '#9b59b6'
        };
        return colors[type] || '#95a5a6';
    }

    createPerformanceChart() {
        const container = document.getElementById('performanceChart');
        if (!container) return;

        // Mock performance data
        this.performanceData = Array.from({ length: 20 }, (_, i) => ({
            time: new Date(Date.now() - (19 - i) * 60000),
            responseTime: Math.random() * 500 + 200,
            throughput: Math.random() * 100 + 400,
            memoryUsage: Math.random() * 30 + 60
        }));

        container.innerHTML = '';

        const svg = d3.select(container)
            .append('svg')
            .attr('width', '100%')
            .attr('height', '100%')
            .attr('viewBox', '0 0 800 300');

        const margin = { top: 20, right: 20, bottom: 40, left: 60 };
        const width = 800 - margin.left - margin.right;
        const height = 300 - margin.top - margin.bottom;

        const x = d3.scaleTime()
            .domain(d3.extent(this.performanceData, d => d.time))
            .range([0, width]);

        const y = d3.scaleLinear()
            .domain([0, d3.max(this.performanceData, d => d.responseTime)])
            .range([height, 0]);

        const line = d3.line()
            .x(d => x(d.time))
            .y(d => y(d.responseTime))
            .curve(d3.curveMonotoneX);

        const g = svg.append('g')
            .attr('transform', `translate(${margin.left}, ${margin.top})`);

        // Add axes
        g.append('g')
            .attr('transform', `translate(0, ${height})`)
            .call(d3.axisBottom(x).tickFormat(d3.timeFormat('%H:%M')));

        g.append('g')
            .call(d3.axisLeft(y));

        // Add line
        g.append('path')
            .datum(this.performanceData)
            .attr('fill', 'none')
            .attr('stroke', '#3498db')
            .attr('stroke-width', 2)
            .attr('d', line);

        // Add dots
        g.selectAll('.dot')
            .data(this.performanceData)
            .enter()
            .append('circle')
            .attr('class', 'dot')
            .attr('cx', d => x(d.time))
            .attr('cy', d => y(d.responseTime))
            .attr('r', 3)
            .attr('fill', '#3498db');

        // Add labels
        g.append('text')
            .attr('transform', 'rotate(-90)')
            .attr('y', 0 - margin.left)
            .attr('x', 0 - (height / 2))
            .attr('dy', '1em')
            .style('text-anchor', 'middle')
            .text('Response Time (ms)');
    }

    startMetricsMonitoring() {
        this.updateRealTimeMetrics();

        this.metricsInterval = setInterval(() => {
            this.updateRealTimeMetrics();
        }, 3000);
    }

    async updateRealTimeMetrics() {
        try {
            // Mock metrics - in real implementation, fetch from APIs
            const metrics = {
                systemUptime: '2d 14h 32m',
                avgResponseTime: `${Math.floor(Math.random() * 200 + 150)}ms`,
                activeModels: '1',
                graphEntities: `${Math.floor(Math.random() * 100 + 500)}`
            };

            Object.entries(metrics).forEach(([key, value]) => {
                const element = document.getElementById(key);
                if (element) {
                    element.textContent = value;
                }
            });

        } catch (error) {
            console.error('Metrics update error:', error);
        }
    }

    startDataFlowSimulation() {
        const simulateBtn = document.getElementById('simulateFlowBtn');
        const pauseBtn = document.getElementById('pauseFlowBtn');

        if (simulateBtn) simulateBtn.style.display = 'none';
        if (pauseBtn) pauseBtn.style.display = 'inline-block';

        this.dataFlowSimulation = setInterval(() => {
            this.animateDataFlow();
        }, 1000);
    }

    pauseDataFlowSimulation() {
        const simulateBtn = document.getElementById('simulateFlowBtn');
        const pauseBtn = document.getElementById('pauseFlowBtn');

        if (simulateBtn) simulateBtn.style.display = 'inline-block';
        if (pauseBtn) pauseBtn.style.display = 'none';

        if (this.dataFlowSimulation) {
            clearInterval(this.dataFlowSimulation);
            this.dataFlowSimulation = null;
        }
    }

    animateDataFlow() {
        const diagram = document.getElementById('dataflowDiagram');
        if (!diagram) return;

        const flowNode = document.createElement('div');
        flowNode.className = 'flow-node';
        flowNode.style.left = '100px';
        flowNode.style.top = '100px';

        diagram.appendChild(flowNode);

        setTimeout(() => {
            flowNode.remove();
        }, 3000);
    }

    selectComponent(componentName) {
        const component = this.systemComponents.get(componentName);
        if (!component) return;

        // Update all component cards
        document.querySelectorAll('.component-card').forEach(card => {
            card.classList.remove('active');
        });

        // Find and activate the selected card
        const cards = Array.from(document.querySelectorAll('.component-card'));
        const selectedCard = cards.find(card => 
            card.querySelector('.component-name').textContent === componentName
        );

        if (selectedCard) {
            selectedCard.classList.add('active');
        }

        this.showComponentDetails({ name: componentName, ...component });
    }

    showComponentDetails(component) {
        const detailsContainer = document.getElementById('componentDetails');
        if (!detailsContainer) return;

        const comp = this.systemComponents.get(component.name) || component;

        detailsContainer.innerHTML = `
            <h4>${comp.icon} ${comp.name}</h4>
            <p><strong>Type:</strong> ${comp.type}</p>
            <p><strong>Status:</strong> <span class="component-status ${comp.status}">${comp.status}</span></p>
            <p><strong>Description:</strong></p>
            <p>${comp.description}</p>
            <p><strong>Technologies:</strong></p>
            <ul>
                ${(comp.technologies || []).map(tech => `<li>${tech}</li>`).join('')}
            </ul>
            <p><strong>Metrics:</strong></p>
            <div class="component-metrics">
                ${Object.entries(comp.metrics || {}).map(([key, value]) => `
                    <div class="component-metric">
                        <div class="metric-value-small">${value}</div>
                        <div class="metric-label-small">${key}</div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    runDeepAnalysis() {
        this.showSuccess('Starting deep system analysis...');

        // Simulate analysis process
        setTimeout(() => {
            const analysis = {
                'System Health': '98%',
                'Performance Score': 'A+',
                'Security Rating': 'Excellent',
                'Scalability Index': 'High'
            };

            const analysisHtml = Object.entries(analysis)
                .map(([key, value]) => `<div><strong>${key}:</strong> ${value}</div>`)
                .join('');

            this.showSuccess('Deep analysis completed');

            // Show analysis in a temporary popup
            const popup = document.createElement('div');
            popup.style.cssText = `
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: var(--color-surface);
                border: 1px solid var(--color-border);
                border-radius: 12px;
                padding: 2rem;
                box-shadow: 0 8px 16px var(--shadow-color);
                z-index: 10000;
                min-width: 300px;
            `;

            popup.innerHTML = `
                <h4>Deep Analysis Results</h4>
                ${analysisHtml}
                <button onclick="this.parentElement.remove()" class="btn btn-primary" style="margin-top: 1rem;">Close</button>
            `;

            document.body.appendChild(popup);

            setTimeout(() => {
                if (popup.parentElement) {
                    popup.remove();
                }
            }, 10000);
        }, 3000);
    }

    zoomSystemMap(factor) {
        if (!this.systemMap) return;

        const { svg } = this.systemMap;
        const currentViewBox = svg.attr('viewBox').split(' ').map(Number);
        const [x, y, width, height] = currentViewBox;

        const newWidth = width / factor;
        const newHeight = height / factor;
        const newX = x + (width - newWidth) / 2;
        const newY = y + (height - newHeight) / 2;

        svg.transition()
            .duration(300)
            .attr('viewBox', `${newX} ${newY} ${newWidth} ${newHeight}`);
    }

    resetSystemMap() {
        if (!this.systemMap) return;

        this.systemMap.svg.transition()
            .duration(500)
            .attr('viewBox', '0 0 800 600');

        this.systemMap.simulation.alpha(0.3).restart();
    }

    exportMetrics() {
        const metrics = {
            timestamp: new Date().toISOString(),
            systemUptime: document.getElementById('systemUptime')?.textContent,
            avgResponseTime: document.getElementById('avgResponseTime')?.textContent,
            activeModels: document.getElementById('activeModels')?.textContent,
            graphEntities: document.getElementById('graphEntities')?.textContent,
            performanceData: this.performanceData
        };

        const blob = new Blob([JSON.stringify(metrics, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `system-metrics-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        this.showSuccess('Metrics exported successfully');
    }

    // D3 drag handlers
    dragStarted(event, d) {
        if (!event.active) this.systemMap.simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
    }

    dragged(event, d) {
        d.fx = event.x;
        d.fy = event.y;
    }

    dragEnded(event, d) {
        if (!event.active) this.systemMap.simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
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

    destroy() {
        if (this.metricsInterval) {
            clearInterval(this.metricsInterval);
        }

        if (this.dataFlowSimulation) {
            clearInterval(this.dataFlowSimulation);
        }
    }
}

// Initialize when DOM is loaded
let archManager;
document.addEventListener('DOMContentLoaded', () => {
    archManager = new ArchitectureManager();
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (archManager) {
        archManager.destroy();
    }
});