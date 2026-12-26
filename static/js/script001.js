// get the canvas and drawing context
const canvas = document.getElementById("networkCanvas");
const ctx = canvas.getContext("2d");

let nodes = []; //{ id: "A", x: 100, y: 100, name: "A" }
let edges = []; //{ from: "A", to: "B", weight: 5, directed: false }

// set a fixed canvas size
canvas.width = 800;
canvas.height = 600;


// main function that draws everything
function drawGraph() {

    // clear the canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // draw edges first
    for (let i = 0; i < edges.length; i++) {

        let edge = edges[i];

        // find the nodes connected by this edge
        let fromNode = nodes.find(n => n.id === edge.from);
        let toNode = nodes.find(n => n.id === edge.to);

        if (fromNode && toNode) {

            // draw the line
            ctx.beginPath();
            ctx.moveTo(fromNode.x, fromNode.y);
            ctx.lineTo(toNode.x, toNode.y);
            ctx.strokeStyle = "#cccccc";
            ctx.lineWidth = 2;
            ctx.stroke();

            // draw arrow if directed
            if (edge.directed === true) {
                drawArrow(
                    fromNode.x,
                    fromNode.y,
                    toNode.x,
                    toNode.y
                );
            }

            // draw the weight in the middle
            let midX = (fromNode.x + toNode.x) / 2;
            let midY = (fromNode.y + toNode.y) / 2;

            ctx.fillStyle = "#333333";
            ctx.font = "12px Arial";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(edge.weight, midX, midY);
        }
    }

    // draw node
    for (let i = 0; i < nodes.length; i++) {
        let node = nodes[i];
        // draw circle
        ctx.beginPath();
        ctx.arc(node.x, node.y, 15, 0, Math.PI * 2);
        ctx.fillStyle = "#4299e1";
        ctx.fill();
        ctx.strokeStyle = "#2b6cb0";
        ctx.lineWidth = 2;
        ctx.stroke();

        // draw node name
        ctx.fillStyle = "white";
        ctx.font = "14px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(node.name, node.x, node.y);
    }
}

function drawArrow(fromX, fromY, toX, toY) {

    let arrowSize = 6;
    let angle = Math.atan2(toY - fromY, toX - fromX);

    ctx.save();
    ctx.translate(toX, toY);
    ctx.rotate(angle);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-arrowSize, -arrowSize / 2);
    ctx.lineTo(-arrowSize, arrowSize / 2);
    ctx.closePath();

    ctx.fillStyle = "#cccccc";
    ctx.fill();

    ctx.restore();
}


// test
nodes.push({ id: "A", x: 200, y: 300, name: "A" });
nodes.push({ id: "B", x: 500, y: 300, name: "B" });

edges.push({ from: "A", to: "B", weight: 5, directed: true });

// draw once
drawGraph();

