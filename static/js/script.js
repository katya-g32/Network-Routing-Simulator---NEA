//navbar menu animation for adjusted screen view
const menu = document.querySelector('#mobile-menu');
const menuLinks = document.querySelector('.navbar__menu');

menu.addEventListener('click', function () {
    menu.classList.toggle('is-active');
    menuLinks.classList.toggle('active');
});

// sign up form validation
// working together with /validate-user route in app.py
// to check if user email already exists in database
const checkIfUserExists = function () {
    return
    const registrationForm = document.forms['registration-form']
    const emailFormElement = registrationForm['email-address']
    const email = emailFormElement.value
    axios.post('/validate-user', {
        email: email
    })
        .then(function(response) { return
            if (response.data.user_exists == "true") {
                emailFormElement.setCustomValidity('This user already exists, please login instead.')
                emailFormElement.reportValidity()
            }
        }, function(error)  { return
            console.log(error)
        })
}

const checkIfUserExistsWithEvent = function (event) {
    return // event listener for email input field on registration form
    emailFormElement = event.target
    email = event.target.value
    console.log(email)
    axios.post('/validate-user', {
        email: email
    })
        .then(function (response) {
            return // checks response from server and sets custom validity message if user exists
            if (response.data.user_exists == "true") {
                emailFormElement.setCustomValidity('This user already exists, please login instead.')
                emailFormElement.reportValidity()
            }
        }, function(error)  { return
            console.log(error)
        })
}

// load saved networks on SavedGraphs page
function loadGraph(filename) {
    // Redirect to home page and trigger load
    window.location.href = '/?load=' + encodeURIComponent(filename);
}

function deleteGraph(filename) {
    // Ask user to confirm deletion
    const userConfirmed = confirm('Are you sure you want to delete "' + filename + '"?');
    if (!userConfirmed) {
        return; // User cancelled, do nothing
    }

    fetch('/delete_network', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ filename: filename })
    })
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {
            if (data.success) {
                // Remove the file item from the page
                const fileItem = document.querySelector(`[data-filename="${filename}"]`);
                if (fileItem) {
                    fileItem.remove();
                }

                // Check if no files left then shows no files message on saved graphs page
                const filesContainer = document.querySelector('.files-list');
                if (filesContainer.children.length === 0) {
                    filesContainer.innerHTML = `
                                <div class="no-files">
                                    <h2>No saved graphs yet</h2>
                                    <p>Create and save a graph on the <a href="/">home page</a> to see it here.</p>
                                </div>
                            `;
                }

                alert('Graph deleted successfully!');
            } else {
                alert('Error: ' + data.message);
            }
        })
        .catch(function (error) {
            alert('Error deleting graph: ' + error);
        });
}


// helper functions
// find node by id
// by iterating through nodes array
// returns node object or null if not found
function findNodeById(nodesArray, id) {
    for (let i = 0; i < nodesArray.length; i++) {
        if (nodesArray[i].id === id) {
            return nodesArray[i];
        }
    }
    return null;
}

// find node by coordinates
// by iterating through nodes array
// returns node object or null if not found
function getNodeAtPosition(nodesArray, x, y, radius = 15) {
    for (let i = 0; i < nodesArray.length; i++) {
        let node = nodesArray[i];
        let dist = Math.hypot(x - node.x, y - node.y);
        if (dist < radius) return node;
    }
    return null;
}


// main variables
// canvas and UI elements
const canvas = document.getElementById('networkCanvas');
const ctx = canvas.getContext('2d');

// buttons
const addNodeBtn = document.getElementById('addNodeBtn');
const addCableBtn = document.getElementById('addCableBtn');
const clearCanvasBtn = document.getElementById('clearCanvasBtn');
const solveBtn = document.getElementById('routecontrol_solveBtn');
const saveBtn = document.getElementById('saveBtn');
const loadBtn = document.getElementById('loadBtn');

// graph traversal tools
const algorithmSelect = document.getElementById('algorithmSelect');
const dijkstraTooltip = document.getElementById('dijkstraTooltip');
const bfsTooltip = document.getElementById('bfsTooltip');
const primsTooltip = document.getElementById('primsTooltip');
const astarTooltip = document.getElementById('astarTooltip');
const startNodeSelect = document.getElementById('startNodeSelect');
const endNodeSelect = document.getElementById('endNodeSelect');

// file tools
const filenameInput = document.getElementById('filenameInput');
const overwriteCheckbox = document.getElementById('overwriteCheckbox');
const messageBox = document.getElementById('messageBox');

// cable modals
const cableInputModal = document.getElementById('cableInputModal');
const cableWeightInput = document.getElementById('cableWeight');
const isDirectedCheckbox = document.getElementById('isDirected');
const saveCableBtn = document.getElementById('saveCableBtn');
const cancelCableBtn = document.getElementById('cancelCableBtn');

// node modals
const nodeNameModal = document.getElementById('nodeNameModal');
const nodeNameInput = document.getElementById('nodeNameInput');
const saveNodeNameBtn = document.getElementById('saveNodeNameBtn');
const cancelNodeNameBtn = document.getElementById('cancelNodeNameBtn');


// variables
let nodes = []; // format [{id:'A', x:100, y:100, name:'A'}]
let edges = []; // format [{source:'A', target:'B', weight:5, directed:false}]
let nodeCounter = 0;
let mode = 'none'; // 'addNode', 'addCable', 'none'
let selectedNode = null;
let draggedNode = null;
let currentPath = [];
let currentDistance = null;
let pendingNodePosition = null;

// canvas setup
// set to size of parent container with max width
function resizeCanvas() {
    const parentWidth = canvas.parentElement.clientWidth;
    canvas.width = Math.min(parentWidth - 32, 900);
    canvas.height = 600;
    drawGraph();
}

window.addEventListener('load', resizeCanvas);
window.addEventListener('resize', resizeCanvas);

// drawing functions for graph
// main draw function
// clears canvas and redraws nodes and edges
// highlights current path if exists
// shows edge weights
function drawGraph() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // draw edges
    for (let i = 0; i < edges.length; i++) { // iterate through edges array
        let edge = edges[i];
        let fromNode = findNodeById(nodes, edge.from);
        let toNode = findNodeById(nodes, edge.to);

        if (fromNode && toNode) { // if both nodes exist, draw edge
            ctx.beginPath();
            ctx.moveTo(fromNode.x, fromNode.y);
            ctx.lineTo(toNode.x, toNode.y);
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#cbd5e0';
            ctx.stroke();

            if (edge.directed) { // if edge is directed, draw arrow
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
    for (let i = 0; i < nodes.length; i++) { // iterate through nodes array
        let node = nodes[i];

        ctx.beginPath();
        ctx.arc(node.x, node.y, 15, 0, Math.PI * 2);
        ctx.fillStyle = (selectedNode === node.id) ? '#6366f1' : '#4299e1';
        ctx.fill();

        ctx.strokeStyle = '#2b6cb0';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#000000';
        ctx.font = '14px Inter';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(node.name, node.x, node.y);
    }

    // draw current path
    if (currentPath.length > 1) { // if there is a path to highlight
        for (let i = 0; i < currentPath.length - 1; i++) {
            let fromNode = findNodeById(nodes, currentPath[i]);
            let toNode = findNodeById(nodes, currentPath[i + 1]);
            if (fromNode && toNode) { // if both nodes exist, draw highlighted edge
                ctx.beginPath();
                ctx.moveTo(fromNode.x, fromNode.y);
                ctx.lineTo(toNode.x, toNode.y);
                ctx.lineWidth = 4;
                ctx.strokeStyle = '#8b5cf6';
                ctx.stroke();
                drawArrow(fromNode.x, fromNode.y, toNode.x, toNode.y, ctx, '#8b5cf6', 8);
            }
        }

        if (currentDistance !== null && currentDistance !== Infinity) { // if distance is valid, show it in message box
            showMessage(`Optimal path distance: ${currentDistance}`, 'success');
        }
    }
}

// draw arrow for directed edges
function drawArrow(fromX, fromY, toX, toY, context, color, arrowSize = 6) { // calculates angle of line and draws triangle at end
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
    context.restore();
}

// actions that the user can take
// add node
addNodeBtn.addEventListener('click', function () {
    mode = 'addNode';
    selectedNode = null;
    showMessage('Click on the canvas to add a new node:', 'info');
    drawGraph();
});

// add cable
addCableBtn.addEventListener('click', function () {
    mode = 'addCable';
    selectedNode = null;
    showMessage('Click on the first node, then the second node to create a cable.', 'info');
    drawGraph();
});

// clear canvas
clearCanvasBtn.addEventListener('click', function () {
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

// Canvas click
// handle adding nodes and cables based on mode
canvas.addEventListener('click', function (event) {
    let rect = canvas.getBoundingClientRect();
    let x = event.clientX - rect.left;
    let y = event.clientY - rect.top;

    // add node
    // opens modal to enter node name
    if (mode === 'addNode') {
        pendingNodePosition = { x, y };
        nodeNameInput.value = '';
        nodeNameModal.style.display = 'flex';
        showMessage('Enter a name for the new node.', 'info');
        mode = 'none';
    }

    // add cable
        // first click selects first node
        // second click selects second node and opens modal to enter cable weight and direction
        // checks for existing cable and self-loop
    else if (mode === 'addCable') {
        let clickedNode = getNodeAtPosition(nodes, x, y);
        if (clickedNode) {
            if (!selectedNode) {
                selectedNode = clickedNode.id;
                showMessage(`Selected ${selectedNode}. Click on the second node.`, 'info');
            }
            else if (selectedNode === clickedNode.id) {
                showMessage('Cannot connect a node to itself. Select a different node.', 'warning');
                selectedNode = null;
            }
            else {
                // Check existing edge
                let existingEdge = edges.find(function (edge) {
                    return (
                        (edge.from === selectedNode && edge.to === clickedNode.id) ||
                        (!edge.directed && edge.from === clickedNode.id && edge.to === selectedNode)
                    );
                });
                if (existingEdge) {
                    showMessage('Cable already exists between these two nodes.', 'warning');
                    selectedNode = null;
                }
                else {
                    openCableInputModal(selectedNode, clickedNode.id);
                }
                mode = 'none';
            }
        }
        else {
            showMessage('No node clicked. Please click on a node to start or end a cable.', 'warning');
            selectedNode = null;
        }
    }
    drawGraph();
});

//detect edge click
// by calculating distance from click to each edge
// returns edge object or null if none clicked
function getClickedEdge(x, y) { // uses projection to find closest point on edge and checks if within tolerance
    let tolerance = 6;
    for (let i = 0; i < edges.length; i++) {
        let edge = edges[i];
        let fromNode = findNodeById(nodes, edge.from);
        let toNode = findNodeById(nodes, edge.to);
        if (!fromNode || !toNode) continue;

        let dx = toNode.x - fromNode.x;
        let dy = toNode.y - fromNode.y;
        let length = Math.hypot(dx, dy);
        let t = ((x - fromNode.x) * dx + (y - fromNode.y) * dy) / (length ** 2);
        if (t < 0 || t > 1) continue;

        let px = fromNode.x + t * dx;
        let py = fromNode.y + t * dy;
        if (Math.hypot(px - x, py - y) < tolerance) return edge;
    }
    return null;
}

// menu for edges
// right-click on edge to open edit modal
// prevents default context menu
canvas.addEventListener('contextmenu', function (event) {
    event.preventDefault();
    let rect = canvas.getBoundingClientRect();
    let x = event.clientX - rect.left;
    let y = event.clientY - rect.top;
    let edge = getClickedEdge(x, y);
    if (!edge) return;
    openCableEditModal(edge);
});

//cable and node modals
// open cable edit modal
// by setting modal data attributes
// and populating fields with existing edge data
function openCableEditModal(edge) { // sets modal to editing mode and fills in current weight and direction
    cableInputModal.style.display = 'flex';
    cableInputModal.dataset.editing = 'true';
    cableInputModal.dataset.edgeIndex = edges.indexOf(edge);
    cableWeightInput.value = edge.weight;
    isDirectedCheckbox.checked = edge.directed;
    showMessage(`Editing cable ${edge.from} → ${edge.to}`, 'info');
}

function openCableInputModal(fromId, toId) { // sets modal to creation mode and stores from/to node ids in data attributes
    cableInputModal.style.display = 'flex';
    cableInputModal.dataset.fromNode = fromId;
    cableInputModal.dataset.toNode = toId;
    cableWeightInput.value = 1;
    isDirectedCheckbox.checked = false;
}

function openNodeNameModal(nodeId) { // sets modal to editing mode and fills in current node name
    nodeNameModal.style.display = 'flex';
    nodeNameModal.dataset.nodeId = nodeId;
    const node = findNodeById(nodes, nodeId);
    nodeNameInput.value = node ? node.name : nodeId;
}

//save/ cancel buttons
// by validating inputs and updating data structures
// then redrawing graph
saveCableBtn.addEventListener('click', function () { // validates weight input and updates or creates edge based on modal mode
    let weight = parseInt(cableWeightInput.value);
    let directed = isDirectedCheckbox.checked;
    if (isNaN(weight) || weight <= 0) {
        showMessage('Weight must be a positive number.', 'error');
        return;
    }
    if (cableInputModal.dataset.editing === 'true') { // update existing edge
        let index = parseInt(cableInputModal.dataset.edgeIndex);
        edges[index].weight = weight;
        edges[index].directed = directed;
        showMessage('Cable updated successfully.', 'success');
    } else { // create new edge
        let fromId = cableInputModal.dataset.fromNode;
        let toId = cableInputModal.dataset.toNode;
        edges.push({ from: fromId, to: toId, weight, directed });
        showMessage('Cable added successfully.', 'success');
    }
    cableInputModal.dataset.editing = 'false';
    cableInputModal.style.display = 'none';
    selectedNode = null;
    drawGraph();
});

// cancel cable creation/ editing
cancelCableBtn.addEventListener('click', function () {
    cableInputModal.style.display = 'none';
    selectedNode = null;
    showMessage('Cable creation cancelled.', 'info');
    drawGraph();
});

// save node name
// by validating name uniqueness and non-emptiness
// then adding node to data structure and redrawing graph
saveNodeNameBtn.addEventListener('click', function () {
    let newName = nodeNameInput.value.trim();

    // Validation 1: empty name
    if (!newName) {
        showMessage('Node name cannot be empty.', 'error');
        return;
    }

    // Validation 2: duplicate name
    let nameExists = false;
    for (let i = 0; i < nodes.length; i++) {
        if (nodes[i].name === newName) {
            nameExists = true;
            break;
        }
    }

    if (nameExists) {
        showMessage('Node name already exists. Choose another name.', 'error');
        return;
    }

    // Create node ONLY now
    let newNodeId = String.fromCharCode(65 + nodeCounter);
    nodeCounter++;

    nodes.push({ // add new node to nodes array
        id: newNodeId,
        x: pendingNodePosition.x,
        y: pendingNodePosition.y,
        name: newName
    });

    pendingNodePosition = null;

    nodeNameModal.style.display = 'none';
    populateNodeSelects();
    drawGraph();
    showMessage(`Node "${newName}" added successfully.`, 'success');
});

cancelNodeNameBtn.addEventListener('click', function () {
    pendingNodePosition = null;
    nodeNameModal.style.display = 'none';
    showMessage('Node naming cancelled.', 'info');
});

//node dragging
// by tracking mouse down, move, and up events
// updates node position and redraws graph
canvas.addEventListener('mousedown', function (e) { // if in add mode, check if clicked on a node to start dragging
    if (mode === 'none' || mode === 'addCable') {
        let rect = canvas.getBoundingClientRect();
        let x = e.clientX - rect.left;
        let y = e.clientY - rect.top;
        draggedNode = getNodeAtPosition(nodes, x, y);
        if (draggedNode) canvas.style.cursor = 'grabbing';
    }
});

canvas.addEventListener('mousemove', function (e) { // if dragging a node, update its position; otherwise, change cursor if hovering over a node
    let rect = canvas.getBoundingClientRect();
    let x = e.clientX - rect.left;
    let y = e.clientY - rect.top;

    if (draggedNode) {
        draggedNode.x = x;
        draggedNode.y = y;
        drawGraph();
    } else {
        canvas.style.cursor = getNodeAtPosition(nodes, x, y) ? 'grab' : 'default';
    }
});

canvas.addEventListener('mouseup', function () { // stop dragging node
    draggedNode = null;
    canvas.style.cursor = 'default';
});

// node selects dropdowns are populated everytime nodes are added/ removed
// by clearing existing options and adding current nodes
// to both start and end node selects
function populateNodeSelects() {
    startNodeSelect.innerHTML = '<option value="">Select Start Node</option>';
    endNodeSelect.innerHTML = '<option value="">Select End Node</option>';
    nodes.forEach(function (node) {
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

//message box
function showMessage(message, type = 'info') {
    messageBox.textContent = message;
    messageBox.className = 'text-center py-2 px-4 rounded-lg mb-4';
    if (type === 'success') {
        messageBox.classList.add('bg-green-100', 'text-green-800');
    } else if (type === 'error') {
        messageBox.classList.add('bg-red-100', 'text-red-800');
    } else {
        messageBox.classList.add('bg-blue-100', 'text-blue-800');
    }
    messageBox.classList.remove('hidden');
    setTimeout(() => messageBox.classList.add('hidden'), 5000);
}

// backend communication
solveBtn.addEventListener('click', async function () { // validates start and end node selection, then sends graph data and selected algorithm to server for solving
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

    let graphData = { // prepare graph data in format expected by server
        nodes: nodes.map(function (n) {
            return {
                id: n.id,
                x: n.x,
                y: n.y,
                name: n.name
            };
        }),
        edges: edges.map(function (e) { // convert edge data to expected format
            return {
                from: e.from,
                to: e.to,
                weight: e.weight,
                directed: e.directed
            };
        })
    };

    try { // send POST request to server with graph data and selected algorithm
        const response = await fetch('/solve', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                graph: graphData,
                startNode: startNode,
                endNode: endNode,
                algorithm: algorithm
            })
        });

        const result = await response.json();

        if (result.success) { // if server returns success, update current path and distance, redraw graph, and show success message
            currentPath = result.path;
            currentDistance = result.distance;
            drawGraph();
            showMessage(result.message, 'success');
        } else { // if server returns error, clear current path and distance, redraw graph, and show error message
            currentPath = [];
            currentDistance = null;
            drawGraph();
            showMessage(result.message, 'error');
        }

    } catch (error) { // if there is an error with the fetch request, log it and show generic error message
        console.error('Error solving network:', error);
        showMessage('An error occurred while solving the network.', 'error');
    }
});

saveBtn.addEventListener('click', async function () { // validates filename input, prepares graph data, and sends POST request to server to save the network
    let filename = filenameInput.value.trim();
    let overwrite = overwriteCheckbox.checked;

    if (!filename) { // validate that filename is not empty before sending request to server
        showMessage('Please enter a filename to save the network.', 'error');
        return;
    }

    let graphData = { // prepare graph data in format expected by server
        nodes: nodes.map(function (n) {
            return { id: n.id, x: n.x, y: n.y, name: n.name };
        }),
        edges: edges.map(function (e) {
            return { from: e.from, to: e.to, weight: e.weight, directed: e.directed };
        })
    };

    try { // send POST request to server with filename, graph data, and overwrite option
        const response = await fetch('/save_network', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                filename: filename,
                graph: graphData,
                overwrite: overwrite
            })
        });

        const result = await response.json();

        if (result.success) {
            showMessage(result.message, 'success');
        } else {
            showMessage(result.message, 'error');
        }

    } catch (error) { // if there is an error with the fetch request, log it and show generic error message
        console.error('Error saving network:', error);
        showMessage('An error occurred while saving the network.', 'error');
    }
});

loadBtn.addEventListener('click', async function () { // validates filename input and sends POST request to server to load the network, then updates graph data and redraws graph based on response
    let filename = filenameInput.value.trim();

    if (!filename) {
        showMessage('Please enter a filename to load the network.', 'error');
        return;
    }

    try { // send POST request to server with filename to load the network
        const response = await fetch('/load_network', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ filename: filename })
        });

        const result = await response.json();

        if (result.success) {
            nodes = [];
            edges = [];
            currentPath = [];
            currentDistance = null;
            nodeCounter = 0;

            result.graph.nodes.forEach(function (node) {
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
                    nodeCounter = Math.max(
                        nodeCounter,
                        node.id.charCodeAt(0) - 65 + 1
                    );
                }
            });

            result.graph.edges.forEach(function (edge) {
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
        } else {
            showMessage(result.message, 'error');
        }

    } catch (error) {
        console.error('Error loading network:', error);
        showMessage('An error occurred while loading the network.', 'error');
    }
});


// Initial draw when the page loads
window.onload = function() {
    resizeCanvas(); // Set initial canvas size and draw
    populateNodeSelects(); // Populate dropdowns initially
};

