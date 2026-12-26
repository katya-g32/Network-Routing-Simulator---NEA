// element references

const canvas = document.getElementById('networkCanvas');
const ctx = canvas.getContext('2d');

const addNodeBtn = document.getElementById('addNodeBtn');
const addCableBtn = document.getElementById('addCableBtn');
const clearCanvasBtn = document.getElementById('clearCanvasBtn');
const solveBtn = document.getElementById('routecontrol_solveBtn');
const saveBtn = document.getElementById('saveBtn');
const loadBtn = document.getElementById('loadBtn');

const algorithmSelect = document.getElementById('algorithmSelect');
const dijkstraTooltip = document.getElementById('dijkstraTooltip');
const bfsTooltip = document.getElementById('bfsTooltip');
const dfsTooltip = document.getElementById('dfsTooltip');
const astarTooltip = document.getElementById('astarTooltip');
const startNodeSelect = document.getElementById('startNodeSelect');
const endNodeSelect = document.getElementById('endNodeSelect');



const filenameInput = document.getElementById('filenameInput');
const overwriteCheckbox = document.getElementById('overwriteCheckbox');
const messageBox = document.getElementById('messageBox');

const cableInputModal = document.getElementById('cableInputModal');
const cableWeightInput = document.getElementById('cableWeight');
const isDirectedCheckbox = document.getElementById('isDirected');
const saveCableBtn = document.getElementById('saveCableBtn');
const cancelCableBtn = document.getElementById('cancelCableBtn');

const nodeNameModal = document.getElementById('nodeNameModal');
const nodeNameInput = document.getElementById('nodeNameInput');
const saveNodeNameBtn = document.getElementById('saveNodeNameBtn');
const cancelNodeNameBtn = document.getElementById('cancelNodeNameBtn');


let nodes = []; // [{id: 'A', x: 100, y: 100, name: 'A'}]
let edges = []; // [{from: 'A', to: 'B', weight: 5, directed: false}]
let nodeCounter = 0;
let mode = 'none'; // 'addNode', 'addCable', 'none'
let selectedNode = null; // For cable creation
let draggedNode = null; // For dragging nodes
let currentPath = []; // Stores the path returned by the algorithm
let currentDistance = null;

// --- Canvas Setup ---
function resizeCanvas() {
    const parentWidth = canvas.parentElement.clientWidth;
    canvas.width = Math.min(parentWidth - 32, 900); // Max width 900px, with padding
    canvas.height = 600; // Fixed height for consistency
    drawGraph();
}

window.addEventListener('load', resizeCanvas);
window.addEventListener('resize', resizeCanvas);

// --- Drawing Functions ---
function drawGraph() {
    ctx.clearRect(0, 0, canvas.width, canvas.height); // Clear canvas

    // Draw edges first (lighter color)
    edges.forEach(edge => {
        const fromNode = nodes.find(n => n.id === edge.from);
        const toNode = nodes.find(n => n.id === edge.to);
        if (fromNode && toNode) {
            ctx.beginPath();
            ctx.moveTo(fromNode.x, fromNode.y);
            ctx.lineTo(toNode.x, toNode.y);
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#cbd5e0';
            ctx.stroke();

            // Draw arrow if directed
            if (edge.directed) {
                drawArrow(fromNode.x, fromNode.y, toNode.x, toNode.y, ctx, '#cbd5e0');
            }

            // Draw weight
            const midX = (fromNode.x + toNode.x) / 2;
            const midY = (fromNode.y + toNode.y) / 2;
            ctx.fillStyle = '#4a5568'; // Darker text for weights
            ctx.font = '12px Inter';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(edge.weight, midX, midY - 10);
        }
    });

    // Draw nodes
    nodes.forEach(node => {
        ctx.beginPath();
        ctx.arc(node.x, node.y, 15, 0, Math.PI * 2);
        ctx.fillStyle = selectedNode === node.id ? '#6366f1' : '#4299e1'; // Highlight selected node
        ctx.fill();
        ctx.strokeStyle = '#2b6cb0';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw node name/ID
        ctx.fillStyle = '#ffffff'; // White text for node ID
        ctx.font = '14px Inter';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(node.name, node.x, node.y);
    });

    // Draw current path (darker color)
    if (currentPath.length > 1) {
        for (let i = 0; i < currentPath.length - 1; i++) {
            const fromNode = nodes.find(n => n.id === currentPath[i]);
            const toNode = nodes.find(n => n.id === currentPath[i + 1]);
            if (fromNode && toNode) {
                ctx.beginPath();
                ctx.moveTo(fromNode.x, fromNode.y);
                ctx.lineTo(toNode.x, toNode.y);
                ctx.lineWidth = 4; // Thicker line for path
                ctx.strokeStyle = '#8b5cf6'; // Darker purple for path
                ctx.stroke();

                // Draw arrow for path (always directed for path visualization)
                drawArrow(fromNode.x, fromNode.y, toNode.x, toNode.y, ctx, '#8b5cf6', 8); // Slightly larger arrow
            }
        }
        // Display total distance
        if (currentDistance !== null && currentDistance !== Infinity) {
            showMessage(`Optimal path distance: ${currentDistance}`, 'success');
        }
    }
}

function drawArrow(fromX, fromY, toX, toY, context, color, arrowSize = 6) {
    const angle = Math.atan2(toY - fromY, toX - fromX);
    context.save();
    context.beginPath();
    context.strokeStyle = color;
    context.fillStyle = color; // Fill the arrow head
    context.lineWidth = 2;

    // Translate to the 'to' node and rotate
    context.translate(toX, toY);
    context.rotate(angle);

    // Draw arrow head (a triangle)
    context.moveTo(0, 0); // Tip of the arrow
    context.lineTo(-arrowSize, -arrowSize / 2);
    context.lineTo(-arrowSize, arrowSize / 2);
    context.closePath();
    context.fill();

    context.restore();
}

// --- Event Handlers ---
addNodeBtn.addEventListener('click', () => {
    mode = 'addNode';
    selectedNode = null; // Clear any selected node
    showMessage('Click on the canvas to add a new node.', 'info');
    drawGraph();
});

addCableBtn.addEventListener('click', () => {
    mode = 'addCable';
    selectedNode = null; // Clear any selected node
    showMessage('Click on the first node, then the second node to create a cable.', 'info');
    drawGraph();
});

clearCanvasBtn.addEventListener('click', () => {
    nodes = [];
    edges = [];
    nodeCounter = 0;
    mode = 'none';
    selectedNode = null;
    draggedNode = null;
    currentPath = [];
    currentDistance = null;
    populateNodeSelects();
    drawGraph();
    showMessage('Canvas cleared.', 'info');
});

canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (mode === 'addNode') {
        const newNodeId = String.fromCharCode(65 + nodeCounter); // A, B, C...
        nodeCounter++;
        nodes.push({ id: newNodeId, x: x, y: y, name: newNodeId });
        populateNodeSelects();
        drawGraph();
        showMessage(`Node ${newNodeId} added.`, 'success');
        // Open modal to allow user to name the node
        openNodeNameModal(newNodeId);
        mode = 'none'; // Reset mode after adding node
    } else if (mode === 'addCable') {
        const clickedNode = nodes.find(node => {
            const dist = Math.sqrt((x - node.x) ** 2 + (y - node.y) ** 2);
            return dist < 15; // Within node radius
        });

        if (clickedNode) {
            if (!selectedNode) {
                selectedNode = clickedNode.id;
                showMessage(`Selected ${selectedNode}. Now click on the second node.`, 'info');
            } else if (selectedNode === clickedNode.id) {
                showMessage('Cannot connect a node to itself. Select a different node.', 'warning');
                selectedNode = null; // Deselect
            } else {
                // Check if edge already exists (considering both directions for undirected)
                const existingEdge = edges.find(edge =>
                    (edge.from === selectedNode && edge.to === clickedNode.id) ||
                    (!edge.directed && edge.from === clickedNode.id && edge.to === selectedNode)
                );

                if (existingEdge) {
                    showMessage('Cable already exists between these two nodes.', 'warning');
                    selectedNode = null;
                } else {
                    // Open modal for cable properties
                    openCableInputModal(selectedNode, clickedNode.id);
                }
                mode = 'none'; // Reset mode after attempting to add cable
            }
        } else {
            showMessage('No node clicked. Please click on a node to start or end a cable.', 'warning');
            selectedNode = null; // Deselect if click outside node
        }
    }
    drawGraph(); // Redraw to reflect selection or new nodes
});

// --- Node Naming on Double Click ---
canvas.addEventListener('dblclick', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const clickedNode = nodes.find(node => {
        const dist = Math.hypot(x - node.x, y - node.y);
        return dist < 15;
    });

    if (clickedNode) {
        openNodeNameModal(clickedNode.id);
    }
});

// --- Edge Click Detection ---
function getClickedEdge(x, y) {
    const tolerance = 6;

    for (const edge of edges) {
        const from = nodes.find(n => n.id === edge.from);
        const to = nodes.find(n => n.id === edge.to);
        if (!from || !to) continue;

        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const length = Math.hypot(dx, dy);

        const t = ((x - from.x) * dx + (y - from.y) * dy) / (length ** 2);
        if (t < 0 || t > 1) continue;

        const px = from.x + t * dx;
        const py = from.y + t * dy;

        if (Math.hypot(px - x, py - y) < tolerance) {
            return edge;
        }
    }
    return null;
}

// --- Edge Editing on Right Click ---
canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const edge = getClickedEdge(x, y);
    if (!edge) return;

    openCableEditModal(edge);
});

// --- Cable Edit Modal ---
function openCableEditModal(edge) {
    cableInputModal.style.display = 'flex';
    cableInputModal.dataset.editing = 'true';
    cableInputModal.dataset.edgeIndex = edges.indexOf(edge);

    cableWeightInput.value = edge.weight;
    isDirectedCheckbox.checked = edge.directed;

    showMessage(
        `Editing cable ${edge.from} → ${edge.to}`,
        'info'
    );
}

// --- Node Dragging ---
canvas.addEventListener('mousedown', (e) => {
    if (mode === 'none' || mode === 'addCable') { // Allow dragging when not explicitly adding nodes
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        draggedNode = nodes.find(node => {
            const dist = Math.sqrt((x - node.x) ** 2 + (y - node.y) ** 2);
            return dist < 15; // Within node radius
        });

        if (draggedNode) {
            canvas.style.cursor = 'grabbing';
        }
    }
});

canvas.addEventListener('mousemove', (e) => {
    if (draggedNode) {
        const rect = canvas.getBoundingClientRect();
        draggedNode.x = e.clientX - rect.left;
        draggedNode.y = e.clientY - rect.top;
        drawGraph();
    } else {
        // Change cursor if hovering over a node
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const hoveredNode = nodes.find(node => {
            const dist = Math.sqrt((x - node.x) ** 2 + (y - node.y) ** 2);
            return dist < 15;
        });
        canvas.style.cursor = hoveredNode ? 'grab' : 'default';
    }
});

canvas.addEventListener('mouseup', () => {
    draggedNode = null;
    canvas.style.cursor = 'default';
});

// --- Modals ---
function openCableInputModal(fromId, toId) {
    cableInputModal.style.display = 'flex';
    cableInputModal.dataset.fromNode = fromId;
    cableInputModal.dataset.toNode = toId;
    cableWeightInput.value = 1; // Default weight
    isDirectedCheckbox.checked = false; // Default to undirected
}

saveCableBtn.addEventListener('click', () => {
    const weight = parseInt(cableWeightInput.value);
    const directed = isDirectedCheckbox.checked;

    if (isNaN(weight) || weight <= 0) {
        showMessage('Weight must be a positive number.', 'error');
        return;
    }

    if (cableInputModal.dataset.editing === 'true') {
        const index = parseInt(cableInputModal.dataset.edgeIndex);
        edges[index].weight = weight;
        edges[index].directed = directed;

        showMessage('Cable updated successfully.', 'success');
    } else {
        const fromId = cableInputModal.dataset.fromNode;
        const toId = cableInputModal.dataset.toNode;
        edges.push({ from: fromId, to: toId, weight, directed });
        showMessage('Cable added successfully.', 'success');
    }

    cableInputModal.dataset.editing = 'false';
    cableInputModal.style.display = 'none';
    selectedNode = null;
    drawGraph();
});

cancelCableBtn.addEventListener('click', () => {
    cableInputModal.style.display = 'none';
    selectedNode = null; // Reset selection
    showMessage('Cable creation cancelled.', 'info');
    drawGraph();
});

function openNodeNameModal(nodeId) {
    nodeNameModal.style.display = 'flex';
    nodeNameModal.dataset.nodeId = nodeId;
    const node = nodes.find(n => n.id === nodeId);
    nodeNameInput.value = node ? node.name : nodeId; // Pre-fill with current name/ID
}

saveNodeNameBtn.addEventListener('click', () => {
    const nodeId = nodeNameModal.dataset.nodeId;
    const newName = nodeNameInput.value.trim();

    if (!newName) {
        showMessage('Node name cannot be empty.', 'error');
        return;
    }

    const node = nodes.find(n => n.id === nodeId);
    if (node) {
        node.name = newName;
        populateNodeSelects(); // Update select options with new name
        drawGraph();
        showMessage(`Node ${nodeId} renamed to '${newName}'.`, 'success');
    }
    nodeNameModal.style.display = 'none';
});

cancelNodeNameBtn.addEventListener('click', () => {
    nodeNameModal.style.display = 'none';
    showMessage('Node naming cancelled.', 'info');
});


// --- Algorithm Tooltip ---
algorithmSelect.addEventListener('mouseover', (e) => {
    const selectedAlgorithm = e.target.value;
    if (selectedAlgorithm === 'dijkstra') {
        dijkstraTooltip.classList.add('show');
        dijkstraTooltip.style.left = `${e.clientX + 10}px`;
        dijkstraTooltip.style.top = `${e.clientY + 10}px`;
    }
});

algorithmSelect.addEventListener('mouseout', () => {
    dijkstraTooltip.classList.remove('show');
});


// --- Populate Node Selects ---
function populateNodeSelects() {
    startNodeSelect.innerHTML = '<option value="">Select Start Node</option>';
    endNodeSelect.innerHTML = '<option value="">Select End Node</option>';
    nodes.forEach(node => {
        const option1 = document.createElement('option');
        option1.value = node.id;
        option1.textContent = node.name;
        startNodeSelect.appendChild(option1);

        const option2 = document.createElement('option');
        option2.value = node.id;
        option2.textContent = node.name;
        endNodeSelect.appendChild(option2);
    });
}

// --- Message Box ---
function showMessage(message, type = 'info') {
    messageBox.textContent = message;
    messageBox.className = 'text-center py-2 px-4 rounded-lg mb-4'; // Reset classes
    if (type === 'success') {
        messageBox.classList.add('bg-green-100', 'text-green-800');
    } else if (type === 'error') {
        messageBox.classList.add('bg-red-100', 'text-red-800');
    } else { // info or warning
        messageBox.classList.add('bg-blue-100', 'text-blue-800');
    }
    messageBox.classList.remove('hidden');
    setTimeout(() => {
        messageBox.classList.add('hidden');
    }, 5000); // Hide after 5 seconds
}

// --- Backend Communication ---
solveBtn.addEventListener('click', async () => {
    const startNode = startNodeSelect.value;
    const endNode = endNodeSelect.value;
    const algorithm = algorithmSelect.value;

    if (!startNode || !endNode) {
        showMessage('Please select both start and end nodes.', 'error');
        return;
    }
    if (startNode === endNode) {
        showMessage('Start and end nodes cannot be the same.', 'error');
        return;
    }

    const graphData = {
        nodes: nodes.map(n => ({
            id: n.id,
            x: n.x,
            y: n.y,
            name: n.name
        })),
        edges: edges.map(e => ({
            from: e.from,
            to: e.to,
            weight: e.weight,
            directed: e.directed
        }))
    };


    try {
        const response = await fetch('/solve', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                graph: graphData,
                startNode: startNode,
                endNode: endNode,
                algorithm: algorithm
            }),
        });
        const result = await response.json();

        if (result.success) {
            currentPath = result.path;
            currentDistance = result.distance;
            drawGraph(); // Redraw to show the path
            showMessage(result.message, 'success');
        } else {
            currentPath = []; // Clear path on error
            currentDistance = null;
            drawGraph();
            showMessage(result.message, 'error');
        }
    } catch (error) {
        console.error('Error solving network:', error);
        showMessage('An error occurred while solving the network.', 'error');
    }
});

saveBtn.addEventListener('click', async () => {
    const filename = filenameInput.value.trim();
    const overwrite = overwriteCheckbox.checked;

    if (!filename) {
        showMessage('Please enter a filename to save the network.', 'error');
        return;
    }

    const graphData = {
        nodes: nodes.map(n => ({ id: n.id, x: n.x, y: n.y, name: n.name })),
        edges: edges.map(e => ({ from: e.from, to: e.to, weight: e.weight, directed: e.directed }))
    };

    try {
        const response = await fetch('/save_network', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                filename: filename,
                graph: graphData,
                overwrite: overwrite
            }),
        });
        const result = await response.json();
        if (result.success) {
            showMessage(result.message, 'success');
        } else {
            showMessage(result.message, 'error');
        }
    } catch (error) {
        console.error('Error saving network:', error);
        showMessage('An error occurred while saving the network.', 'error');
    }
});

loadBtn.addEventListener('click', async () => {
    const filename = filenameInput.value.trim();
    if (!filename) {
        showMessage('Please enter a filename to load the network.', 'error');
        return;
    }

    try {
        const response = await fetch('/load_network', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ filename: filename }),
        });
        const result = await response.json();

        if (result.success) {
            nodes = [];
            edges = [];
            currentPath = [];
            currentDistance = null;
            nodeCounter = 0;

            const loadedNodes = result.graph.nodes;
            const loadedEdges = result.graph.edges;

            // ---- LOAD NODES (ARRAY) ----
            loadedNodes.forEach(node => {
                nodes.push({
                    id: node.id,
                    x: node.x,
                    y: node.y,
                    name: node.name || node.id
                });

                if (
                    node.id.length === 1 &&
                    node.id.charCodeAt(0) >= 65 &&
                    node.id.charCodeAt(0) <= 90
                ) {
                    nodeCounter = Math.max(nodeCounter, node.id.charCodeAt(0) - 65 + 1);
                }
            });

            // ---- LOAD EDGES (ARRAY) ----
            loadedEdges.forEach(edge => {
                edges.push({
                    from: edge.from,
                    to: edge.to,
                    weight: edge.weight,
                    directed: edge.directed
                });
            });

            populateNodeSelects();
            drawGraph();
            showMessage(result.message, 'success');
        }


    } catch (error) {
        console.error('Error loading network:', error);
        showMessage('An error occurred while loading the network.', 'error');
    }
});

// Initial draw when the page loads
window.onload = () => {
    resizeCanvas(); // Set initial canvas size and draw
    populateNodeSelects(); // Populate dropdowns initially
};

