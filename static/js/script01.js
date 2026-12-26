// Navbar toggle menu script
const menu = document.querySelector('#mobile-menu')
const menuLinks = document.querySelector('.navbar__menu')

menu.addEventListener('click', function () {
    menu.classList.toggle('is-active')
    menuLinks.classList.toggle('active');
})

// the backend stuff

// graph, algorithm selected, start node, end node
// send to Flask, backend, via fetch POST
// recieves the path and distance
// drawn path on canvas

// OOP structure implementation:
// class Graph: constructor; addNode; addEdge; toJSON; fromJSON; dijkstra; bfs; dfs; astar
// manages lists of nodes and edges; provides algorithms; to/from JSON
// class Node
// x,y position; ID, name ; hit detection; stores UI styling; stores metadata
// class Edge: constructor(sourceNode, targetNode, weight=int, directed=bool)
// fromNode, toNode (aka source/target) ; weight; (un)directed; hit detection; stores UI styling; stores metadata
// class CanvasRenderer: constructor; resize; draw; drawNode; drawEdge; drawGraph; highlightPath
// class InteractionController: constructor; setMode; handleClick; handleDrag; handleDrop
// class ModalManager

// requirements for JS
// draw graph on canvas
// tracking node positions
// node dragging and interactions
// storing temporary graph state before sending to backend
// allowing user to edit nodes, edges, names, weights
// UI elements references


// route control
const startNodeSelect = document.getElementById('startNodeSelect');
const endNodeSelect = document.getElementById('endNodeSelect');
const solveBtn = document.getElementById('routecontrol_solveBtn');

solveBtn.addEventListener("click", async () => {
    const data = {
        algorithm: algorithmSelect.value,
        startNode: startNodeSelect.value,
        endNode: endNodeSelect.value,
        graph: graph.toJSON()
    };

    try {
        const response = await fetch("/solve", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();
        console.log("Received from backend:", result);

        // later:
        // renderer.highlightPath(result.path);

    } catch (error) {
        console.error("Backend error:", error);
    }
});


// hero section inputs

//buttons/controls and inputs from hero section
const addNodeBtn = document.getElementById('addNodeBtn');
const addCableBtn = document.getElementById('addCableBtn');
const clearCanvasBtn = document.getElementById('clearCanvasBtn');

addNodeBtn.addEventListener("click", () => {
    controller.setMode("addNode");
});

addCableBtn.addEventListener("click", () => {
    controller.setMode("addEdge");
});

clearCanvasBtn.addEventListener("click", () => {
    graph.nodes = [];
    graph.edges = [];
    renderer.draw();
    updateNodeDropdowns();
});


//algoirthm selection and tooltips
const algorithmSelect = document.getElementById('algorithmSelect');
const dijkstraTooltip = document.getElementById('dijkstraTooltip');
const bfsTooltip = document.getElementById('bfsTooltip');
const dfsTooltip = document.getElementById('dfsTooltip');
const astarTooltip = document.getElementById('astarTooltip');


//save/load controls
const saveBtn = document.getElementById('saveBtn');
const loadBtn = document.getElementById('loadBtn');
const filenameInput = document.getElementById('filenameInput');
const overwriteCheckbox = document.getElementById('overwriteCheckbox');

// canvas whiteboard thingy
const messageBox = document.getElementById('messageBox');
const canvas = document.getElementById('networkCanvas');
const ctx = canvas.getContext('2d');

window.addEventListener("load", () => {
    renderer.draw();
});


//modals and inputs

//cable input modal
const cableInputModal = document.getElementById('cableInputModal');
const cableWeightInput = document.getElementById('cableWeight');
const isDirectedCheckbox = document.getElementById('isDirected');
const saveCableBtn = document.getElementById('saveCableBtn');
const cancelCableBtn = document.getElementById('cancelCableBtn');

saveCableBtn.addEventListener("click", () => {
    const weight = Number(cableWeightInput.value);
    const directed = isDirectedCheckbox.checked;

    const edge = new Edge(
        window.edgeStart,
        window.edgeEnd,
        weight,
        directed
    );

    graph.addEdge(edge);
    renderer.draw();
    cableInputModal.style.display = "none";
});

cancelCableBtn.addEventListener("click", () => {
    cableInputModal.style.display = "none";
});



//node name imput modal
const nodeNameModal = document.getElementById('nodeNameModal');
const nodeNameInput = document.getElementById('nodeNameInput');
const saveNodeNameBtn = document.getElementById('saveNodeNameBtn');
const cancelNodeNameBtn = document.getElementById('cancelNodeNameBtn');

let dragging = false;

canvas.addEventListener("mousedown", e => {
    dragging = true;
    const pos = getMousePos(e);
    controller.handleDragStart(pos.x, pos.y);
});

canvas.addEventListener("mousemove", e => {
    if (!dragging) return;
    const pos = getMousePos(e);
    controller.handleDragMove(pos.x, pos.y);
});

canvas.addEventListener("mouseup", () => {
    dragging = false;
    controller.handleDragEnd();
});

canvas.addEventListener("click", e => {
    const pos = getMousePos(e);
    controller.handleClick(pos.x, pos.y);
});

function getMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
    };
}

function updateNodeDropdowns() {
    startNodeSelect.innerHTML = "";
    endNodeSelect.innerHTML = "";

    graph.nodes.forEach(node => {
        startNodeSelect.add(new Option(node.name, node.id));
        endNodeSelect.add(new Option(node.name, node.id));
    });
}

//what the code should do in theory..
//draw nodes and edges
//interactions with canvas
// send stuff to Flask: aka graph, algorithm, start/end
// receive stuff from Flask: path, distance
//highlight path


//private, public properties of classes

//class definitions

//input into Flask
class Graph {
    #nodes;
    #edges;

    get nodes() { return this.#nodes; }
    get edges() { return this.#edges; }

    addNode(node) {
        this.#nodes.push(node);
    }

    addEdge(edge) {
        this.#edges.push(edge);
    }

    toJSON() {
        return {
            nodes: this.#nodes.map(node => ({
                id: node.id,
                x: node.x,
                y: node.y,
                name: node.name,
            })),
            edges: this.edges.map(edge => ({
                sourceNodeId: edge.source.id,
                targetNodeId: edge.target.id,
                weight: edge.weight,
                directed: edge.directed,
            }))
        };
    }
    static fromJSON(data) {
        const graph = new Graph();
        const idToNode = new Map();

        // recreate nodes
        data.nodes.forEach(n => {
            const node = new Node(node.id, node.x, node.y, node.name);
            graph.addNode(node);
            idToNode.set(node.id, node);
        });

        // recreate edges
        data.edges.forEach(edge => {
            const edge = new Edge(
                idToNode.get(edge.source),
                idToNode.get(edge.target),
                edge.weight,
                edge.directed
            );
            graph.addEdge(edge);
        });

        return graph;
    }
}

class Node {
    constructor(id, x, y, name) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.name = name;
        this.radius = 15; // for hit detection and drawing
    }

    hitTest(mx, my) {
        const dx = mx - this.x;
        const dy = my - this.y;
        return Math.sqrt(dx * dx + dy * dy) <= this.radius;
    }
//isHit(x, y):
//calculate distance from (x, y) to this node's center
//return true if within radius, else false
}

class Edge {
    constructor(source, target, weight, directed = false) {
        this.source = source;
        this.target = target;
        this.weight = weight;
        this.directed = directed;
    }
}

class CanvasRenderer {
    constructor(canvas, ctx, graph) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.graph = graph;
    }

    draw() {
        //clear bg
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        //draw nodes and edges
        this.graph.nodes.forEach(node => this.drawNode(node));
        this.graph.edges.forEach(edge => this.drawEdge(edge));
    }

    drawNode(node) {
        this.ctx.beginPath();
        this.ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        this.ctx.fillStyle = 'lightblue';
        this.ctx.fill();
        //draw name text
        this.ctx.fillStyle = 'black';
        this.ctx.textAlign = 'center';
        this.ctx.font = '12px Arial';
        this.ctx.fillText(node.name, node.x, node.y + 5);
    }

    drawEdge(edge) {
        const source = edge.source;
        const target = edge.target;

        this.ctx.beginPath();
        this.ctx.moveTo(source.x, source.y);
        this.ctx.lineTo(target.x, target.y);
        this.ctx.strokeStyle = 'gray';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();

        //draw weight text at midpoint
        const midX = (source.x + target.x) / 2;
        const midY = (source.y + target.y) / 2;
        this.ctx.fillStyle = 'black';
        this.ctx.fillText(edge.weight, midX, midY);
    }

    highlightPath(path) {
        this.ctx.strokeStyle = 'green';
        path.forEach(id => {
            const node = this.graph.nodes.find(node => node.id === id);
            if (node) {
                this.ctx.beginPath();
                this.ctx.arc(node.x, node.y, node.radius + 5, 0, Math.PI * 2);
                this.ctx.fill();
            }
        });
    }
}

class InteractionController {
    constructor(graph, renderer) {
        this.graph = graph;
        this.renderer = renderer;
        this.mode = "none";
        this.draggedNode = null;
        this.edgeStart = null;
    }

    setMode(mode) {
        this.mode = mode;
    }

    findNode(x, y) {
        return this.graph.nodes.find(node => node.hitTest(x, y));
    }

    handleClick(x, y) {
        if (this.mode === "addNode") {
            const id = this.graph.nodes.length;
            const node = new Node(id, x, y, "Node " + id);
            this.graph.addNode(node);
            updateNodeDropdowns();
            this.renderer.draw();
        }

        if (this.mode === "addEdge") {
            const node = this.findNode(x, y);
            if (!node) return;

            if (!this.edgeStart) {
                this.edgeStart = node;
            } else {
                window.edgeStart = this.edgeStart;
                window.edgeEnd = node;
                cableInputModal.style.display = "block";
                this.edgeStart = null;
            }
        }
    }

    handleDragStart(x, y) {
        this.draggedNode = this.findNode(x, y);
    }

    handleDragMove(x, y) {
        if (this.draggedNode) {
            this.draggedNode.x = x;
            this.draggedNode.y = y;
            this.renderer.draw();
        }
    }

    handleDragEnd() {
        this.draggedNode = null;
    }

}


//display of path
class Route {
    constructor() {
        this.startNodeSelect = startNodeSelect;
        this.endNodeSelect = endNodeSelect;
    }
}

const graph = new Graph();
const renderer = new CanvasRenderer(canvas, ctx, graph);
const controller = new InteractionController(graph, renderer);


function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    ctx.scale(dpr, dpr);
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);






