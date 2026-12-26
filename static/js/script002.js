// 070126
// Navbar toggle menu script
const menu = document.querySelector('#mobile-menu')
const menuLinks = document.querySelector('.navbar__menu')

menu.addEventListener('click', function () {
    menu.classList.toggle('is-active')
    menuLinks.classList.toggle('active');
})

// Main script
//canvas
const canvas = document.getElementById('networkCanvas');
const ctx = canvas.getContext('2d');

//edit tools buttons
const addNodeBtn = document.getElementById('addNodeBtn');
const addCableBtn = document.getElementById('addCableBtn');
const clearCanvasBtn = document.getElementById('clearCanvasBtn');
const solveBtn = document.getElementById('routecontrol_solveBtn');
const saveBtn = document.getElementById('saveBtn');
const loadBtn = document.getElementById('loadBtn');

//traversal tools
const algorithmSelect = document.getElementById('algorithmSelect');
const dijkstraTooltip = document.getElementById('dijkstraTooltip');
const bfsTooltip = document.getElementById('bfsTooltip');
const dfsTooltip = document.getElementById('dfsTooltip');
const astarTooltip = document.getElementById('astarTooltip');
const startNodeSelect = document.getElementById('startNodeSelect');
const endNodeSelect = document.getElementById('endNodeSelect');

//file tools
const filenameInput = document.getElementById('filenameInput');
const overwriteCheckbox = document.getElementById('overwriteCheckbox');
const messageBox = document.getElementById('messageBox');

//cable modals
const cableInputModal = document.getElementById('cableInputModal');
const cableWeightInput = document.getElementById('cableWeight');
const isDirectedCheckbox = document.getElementById('isDirected');
const saveCableBtn = document.getElementById('saveCableBtn');
const cancelCableBtn = document.getElementById('cancelCableBtn');

//node modals
const nodeNameModal = document.getElementById('nodeNameModal');
const nodeNameInput = document.getElementById('nodeNameInput');
const saveNodeNameBtn = document.getElementById('saveNodeNameBtn');
const cancelNodeNameBtn = document.getElementById('cancelNodeNameBtn');

//initialise variables
let nodes = []; // format of [{id: 'A', x: 100, y: 100, name: 'A'}]
let edges = []; // format of [{from: 'A', to: 'B', weight: 5, directed: false}]
let nodeCounter = 0;
let mode = 'none'; // 'addNode', 'addCable', 'none'
let selectedNode = null; // cable creation
let draggedNode = null;
let currentPath = []; // Stores the path returned by Flask
let currentDistance = null;

// canvas setup
function resizeCanvas() {
    const parentWidth = canvas.parentElement.clientWidth;
    canvas.width = Math.min(parentWidth - 32, 900);
    canvas.height = 600; 
    drawGraph();
}

window.addEventListener('load', resizeCanvas);
window.addEventListener('resize', resizeCanvas);

// drawing functions
function drawGraph() {
    ctx.clearRect(0, 0, canvas.width, canvas.height); // a clear canvas

    // draw edges
    for (let i = 0; i < edges.length; i++) {
        let edge = edges[i];
        let fromNode = null;
        let toNode = null;

        //find start node
        for (let j = 0; j < nodes.length; j++) {
            if (nodes[j].id === edge.from) {
                fromNode = nodes[j];
                break;
            }
        }

        //find end node
        for (let j = 0; j < nodes.length; j++) {
            if (nodes[j].id === edge.to) {
                toNode = nodes[j];
                break;
            }
        }

        if (fromNode && toNode) {
            ctx.beginPath();
            ctx.moveTo(fromNode.x, fromNode.y);
            ctx.lineTo(toNode.x, toNode.y);
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#cbd5e0';
            ctx.stroke();

            if (edge.directed) {
                drawArrow(fromNode.x, fromNode.y, toNode.x, toNode.y, ctx, '#cbd5e0');
            }

            let midX = (fromNode.x + toNode.x) / 2;
            let midY = (fromNode.y + toNode.y) / 2;
            ctx.fillStyle = '#4a5568';
            ctx.font = '12px Inter';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(edge.weight, midX, midY - 10);
        }
    }

    // draw nodes
    for (let i = 0; i < nodes.length; i++) {
        let node = nodes[i];

        ctx.beginPath();
        ctx.arc(node.x, node.y, 15, 0, Math.PI * 2);

        if (selectedNode === node.id) {
            ctx.fillStyle = '#6366f1';
        } else {
            ctx.fillStyle = '#4299e1';
        }
        ctx.fill();

        ctx.strokeStyle = '#2b6cb0';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '14px Inter';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(node.name, node.x, node.y);
    }

    // Draw current path 
    if (currentPath.length > 1) {

        // Loop through each path pair
        for (let i = 0; i < currentPath.length - 1; i++) {
            let fromNode = nodes.find(function (n) {
                return n.id === currentPath[i];
            });
            let toNode = nodes.find(function (n) {
                return n.id === currentPath[i + 1];
            });

            if (fromNode && toNode) {
                ctx.beginPath();
                ctx.moveTo(fromNode.x, fromNode.y);
                ctx.lineTo(toNode.x, toNode.y);
                ctx.lineWidth = 4;
                ctx.strokeStyle = '#8b5cf6';
                ctx.stroke();
                drawArrow(fromNode.x, fromNode.y, toNode.x, toNode.y, ctx, '#8b5cf6', 8);
            }
        }

        // Display the total distance if valid
        if (currentDistance !== null && currentDistance !== Infinity) {
            showMessage(`Optimal path distance: ${currentDistance}`, 'success');
        }
    }
}

function drawArrow(fromX, fromY, toX, toY, context, color, arrowSize = 6) {
    let angle = Math.atan2(toY - fromY, toX - fromX);
    context.save();
    context.strokeStyle = color;
    context.fillStyle = color;
    context.lineWidth = 2;
    context.translate(toX, toY);
    context.rotate(angle);

    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(-arrowSize, -arrowSize / 2);
    context.lineTo(-arrowSize, arrowSize / 2);
    context.closePath();
    context.fill();

    // Restore canvas to original state
    context.restore();
}


// event handlers
addNodeBtn.addEventListener('click', function() {
    mode = 'addNode';
    selectedNode = null; // clear any selected node
    showMessage('Click on the canvas to add a new node:', 'info');
    drawGraph();
});

addCableBtn.addEventListener('click', function() {
    mode = 'addCable';
    selectedNode = null;
    showMessage('Click on the first node, then the second node to create a cable.', 'info');
    drawGraph();
});

clearCanvasBtn.addEventListener('click', function() {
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

canvas.addEventListener('click', function(event) {
    let rect = canvas.getBoundingClientRect();
    let x = event.clientX - rect.left;
    let y = event.clientY - rect.top;

    if (mode === 'addNode') {
        let newNodeId = String.fromCharCode(65 + nodeCounter); 
        nodeCounter++;

        nodes.push({
            id: newNodeId,
            x: x,
            y: y,
            name: newNodeId
        });

        populateNodeSelects();
        drawGraph();
        showMessage(`Node ${newNodeId} added.`, 'success');
        openNodeNameModal(newNodeId);
        mode = 'none'; 

    } else if (mode === 'addCable') {
        let clickedNode = nodes.find(function(node) {
            let dist = Math.sqrt((x - node.x) ** 2 + (y - node.y) ** 2);
            return dist < 15; // within node radius
        });

        if (clickedNode) {
            if (!selectedNode) {
                selectedNode = clickedNode.id;
                showMessage(`Selected ${selectedNode}. Click on the second node.`, 'info');

            } else if (selectedNode === clickedNode.id) {
                showMessage('Cannot connect a node to itself. Select a different node.', 'warning');
                selectedNode = null; 

            } else {
                // Check if edge already exists
                let existingEdge = edges.find(function (edge) {
                    return (edge.from === selectedNode && edge.to === clickedNode.id) ||
                        (!edge.directed && edge.from === clickedNode.id && edge.to === selectedNode)
                });

                if (existingEdge) {
                    showMessage('Cable already exists between these two nodes.', 'warning');
                    selectedNode = null;
                } else {
                    openCableInputModal(selectedNode, clickedNode.id);
                }
                mode = 'none'; 
            }
        } else {
            showMessage('No node clicked. Please click on a node to start or end a cable.', 'warning');
            selectedNode = null; //deselect if click outside radius
        }
    }
    drawGraph(); 
});

// node name
canvas.addEventListener('dblclick', function (event) {
    let rect = canvas.getBoundingClientRect();
    let x = event.clientX - rect.left;
    let y = event.clientY - rect.top;

    let clickedNode = null;
    for (let i = 0; i < nodes.length; i++) {
        let node = nodes[i];
        let dist = Math.hypot(x - node.x, y - node.y);

        if (dist < 15) {
            clickedNode = node;
            break;
        }
    }
})


// edge click detection
function getClickedEdge(x, y) {
    let tolerance = 6;

    for (let i = 0; i < edges.length; i++) {
        let edge = edges[i];

        let fromNode = null;
        for (let j = 0; j < nodes.length; j++) {
            if (nodes[j].id === edge.from) {
                fromNode = nodes[j];
                break;
            }
        }

        let toNode = null;
        for (let j = 0; j < nodes.length; j++) {
            if (nodes[j].id === edge.to) {
                toNode = nodes[j];
                break;
            }
        }

        if (!fromNode || !toNode) continue; // skip if nodes not found

        let dx = toNode.x - fromNode.x;
        let dy = toNode.y - fromNode.y;
        let length = Math.hypot(dx, dy);

        let t = ((x - fromNode.x) * dx + (y - fromNode.y) * dy) / (length ** 2);
        if (t < 0 || t > 1) continue;

        let px = fromNode.x + t * dx;
        let py = fromNode.y + t * dy;

        if (Math.hypot(px - x, py - y) < tolerance) {
            return edge;
        }
    }

    return null;
}

// edge edit
canvas.addEventListener('contextmenu', function(event) {
    event.preventDefault();

    let rect = canvas.getBoundingClientRect();
    let x = event.clientX - rect.left;
    let y = event.clientY - rect.top;

    let edge = getClickedEdge(x, y);
    if (!edge) return;

    openCableEditModal(edge);
});

// cable edit modal
function openCableEditModal(edge) {
    cableInputModal.style.display = 'flex';
    cableInputModal.dataset.editing = 'true';
    cableInputModal.dataset.edgeIndex = edges.indexOf(edge);

    cableWeightInput.value = edge.weight;
    isDirectedCheckbox.checked = edge.directed;

    showMessage(`Editing cable ${edge.from} → ${edge.to}`,'info');
}

// node dragging
canvas.addEventListener('mousedown', function(e) {
    if (mode === 'none' || mode === 'addCable') {
        let rect = canvas.getBoundingClientRect();
        let x = e.clientX - rect.left;
        let y = e.clientY - rect.top;

        draggedNode = nodes.find(function(node) {
            let dist = Math.sqrt((x - node.x) ** 2 + (y - node.y) ** 2);
            return dist < 15;
        });

        if (draggedNode) {
            canvas.style.cursor = 'grabbing';
        }
    }
});

canvas.addEventListener('mousemove', function(e) {
    if (draggedNode) {
        let rect = canvas.getBoundingClientRect();
        draggedNode.x = e.clientX - rect.left;
        draggedNode.y = e.clientY - rect.top;
        drawGraph();

    } else {
        // Change cursor if hovering over a node
        let rect = canvas.getBoundingClientRect();
        let x = e.clientX - rect.left;
        let y = e.clientY - rect.top;

        let hoveredNode = nodes.find(function(node) {
            let dist = Math.sqrt((x - node.x) ** 2 + (y - node.y) ** 2);
            return dist < 15;
        });

        canvas.style.cursor = hoveredNode ? 'grab' : 'default';
    }
});

canvas.addEventListener('mouseup', function() {
    draggedNode = null;
    canvas.style.cursor = 'default';
});

// modals
function openCableInputModal(fromId, toId) {
    cableInputModal.style.display = 'flex';
    cableInputModal.dataset.fromNode = fromId;
    cableInputModal.dataset.toNode = toId;
    cableWeightInput.value = 1; // Default weight
    isDirectedCheckbox.checked = false; // Default to undirected
}

saveCableBtn.addEventListener('click', function() {
    let weight = parseInt(cableWeightInput.value);
    let directed = isDirectedCheckbox.checked;

    if (isNaN(weight) || weight <= 0) {
        showMessage('Weight must be a positive number.', 'error');
        return;
    }

    if (cableInputModal.dataset.editing === 'true') {
        let index = parseInt(cableInputModal.dataset.edgeIndex);
        edges[index].weight = weight;
        edges[index].directed = directed;

        showMessage('Cable updated successfully.', 'success');
    } else {
        let fromId = cableInputModal.dataset.fromNode;
        let toId = cableInputModal.dataset.toNode;

        edges.push({
            from: fromId,
            to: toId,
            weight: weight,
            directed: directed
        });

        showMessage('Cable added successfully.', 'success');
    }

    cableInputModal.dataset.editing = 'false';
    cableInputModal.style.display = 'none';
    selectedNode = null;
    drawGraph();
});

cancelCableBtn.addEventListener('click', function() {
    cableInputModal.style.display = 'none';
    selectedNode = null; // Reset selection
    showMessage('Cable creation cancelled.', 'info');
    drawGraph();
});

function openNodeNameModal(nodeId) {
    nodeNameModal.style.display = 'flex';
    nodeNameModal.dataset.nodeId = nodeId;
    const node = nodes.find(function (n) {
        return n.id === nodeId;
    });

    nodeNameInput.value = node ? node.name : nodeId; // Pre-fill with current name/ID
}

saveNodeNameBtn.addEventListener('click', function() {
    let nodeId = nodeNameModal.dataset.nodeId;
    let newName = nodeNameInput.value.trim();

    if (!newName) {
        showMessage('Node name cannot be empty.', 'error');
        return;
    }

    let node = nodes.find(function(n) {
        return n.id === nodeId;
    });

    if (node) {
        node.name = newName;
        populateNodeSelects(); // Update select options with new name
        drawGraph();
        showMessage(`Node ${nodeId} renamed to '${newName}'.`, 'success');
    }
    nodeNameModal.style.display = 'none';
});

cancelNodeNameBtn.addEventListener('click', function() {
    nodeNameModal.style.display = 'none';
    showMessage('Node naming cancelled.', 'info');
});


// algorithm tooltips
algorithmSelect.addEventListener('mouseover', function(event) {
    let selectedAlgorithm = event.target.value;
    if (selectedAlgorithm === 'dijkstra') {
        dijkstraTooltip.classList.add('show');
        dijkstraTooltip.style.left = `${event.clientX + 10}px`;
        dijkstraTooltip.style.top = `${event.clientY + 10}px`;
    }
});

algorithmSelect.addEventListener('mouseout', () => {
    dijkstraTooltip.classList.remove('show');
});


// populate node selects
function populateNodeSelects() {
    startNodeSelect.innerHTML = '<option value="">Select Start Node</option>';
    endNodeSelect.innerHTML = '<option value="">Select End Node</option>';
    nodes.forEach(function(node) {
        let option1 = document.createElement('option');
        option1.value = node.id;
        option1.textContent = node.name;
        startNodeSelect.appendChild(option1);

        let option2 = document.createElement('option');
        option2.value = node.id;
        option2.textContent = node.name;
        endNodeSelect.appendChild(option2);
    });
}

// message box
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

// backend communication
solveBtn.addEventListener('click', async () => {
    let startNode = startNodeSelect.value;
    let endNode = endNodeSelect.value;
    let algorithm = algorithmSelect.value;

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

