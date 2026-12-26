from flask import Flask, render_template, request, jsonify, session, url_for, flash, redirect
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from sqlalchemy.exc import IntegrityError
from functools import wraps
import json
import os
import math
import heapq #priority queue for Dijkstra's and A* algorithms

# Initialize Flask app and database
app = Flask(__name__, instance_relative_config=True)
app.config['UPLOAD_FOLDER'] = 'saved_networks'
app.config['SECRET_KEY'] = os.urandom(32).hex() #generate a random secret key for session management
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///user_information.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True) #ensure upload folder exists
#helper for keeping track of logged-in users
#if user not logged in, redirect to login page
def login_required(function):
    @wraps(function)
    def decorated_function(*args, **kwargs):
        if 'user' not in session:
            flash('Please log in to access this page.')
            return redirect(url_for('login'))
        return function(*args, **kwargs)
    return decorated_function

# node properties: id, x, y, name
class Node:
    def __init__(self, node_id, x, y, name=None):
        self.id = str(node_id)
        self.x = x
        self.y = y
        if name is not None:
            self.name=name
        else:
            str(node_id)

    def to_dict(self):
        return {
            'id': self.id,
            'x': self.x,
            'y': self.y,
            'name': self.name
        }

class Graph:
    def __init__(self):
        self.nodes = {}   # {id: Node}
        self.edges = {}   # {from: {to: {weight, directed}}}

    # user operations
    def add_node(self, node_id, x, y, name=None):
        node_id = str(node_id)
        if node_id in self.nodes:
            return False
        self.nodes[node_id] = Node(node_id, x, y, name)
        self.edges[node_id] = {}
        return True

    def add_edge(self, source, target, weight, directed=False):
        source = str(source)
        target = str(target)

        if source not in self.nodes or target not in self.nodes:
            return False

        self.edges[source][target] = { #store edge properties in a dict for extensibility
            'weight': float(weight),
            'directed': directed
        }

        if not directed: #undirected edge means we add the reverse edge as well
            self.edges[target][source] = {
                'weight': float(weight),
                'directed': False
            }
        return True

    def neighbours(self, node_id): #returns a dict of neighbours and edge properties for a given node
        return self.edges.get(str(node_id), {})

    # serialisation
    def to_dict(self):
        return {
            'nodes': {nid: node.to_dict() for nid, node in self.nodes.items()},
            'edges': self.edges
        }

    @staticmethod
    def from_dict(data): #creates a Graph object from a dict (e.g. loaded from JSON)
        graph = Graph()

        # Add nodes
        for node in data.get('nodes', []):
            graph.add_node(
                node['id'],
                node['x'],
                node['y'],
                node.get('name')
            )

        # Add edges
        for edge in data.get('edges', []):
            graph.add_edge(
                edge['from'],
                edge['to'],
                edge['weight'],
                edge.get('directed', False)
            )

        return graph

    #algorithms for walkthrough
    #traversal algorithms
    def dijkstra(self, start_id, end_id):
        start = str(start_id)
        end = str(end_id)
        dist = {node: float('inf') for node in self.nodes}
        prev = {node: None for node in self.nodes}
        dist[start] = 0
        unvisited = set(self.nodes)

        while unvisited: #find the unvisited node with the smallest distance
            shortest = None
            for node in unvisited:
                if shortest is None or dist[node] < dist[shortest]:
                    shortest = node

            if dist[shortest] == float('inf'): #if the smallest distance is infinity, then the remaining nodes are unreachable
                break

            for neighbour, edge in self.neighbours(shortest).items(): #update distances to neighbours
                new_dist = dist[shortest] + edge['weight']
                if new_dist < dist[neighbour]:
                    dist[neighbour] = new_dist
                    prev[neighbour] = shortest

            unvisited.remove(shortest)

            # stop early if target reached
            if shortest == end:
                break
        return self._reconstruct_path(prev, end), dist[end]

    def BreadthFirstSearch(self, start_id, end_id):
        start_node = str(start_id)
        target_node = str(end_id)

        if start_node not in self.nodes or target_node not in self.nodes:
            return [], float("inf")

        queue = [start_node]
        prev_node = {start_node: None}
        dist = {start_node: 0}

        while queue:
            current_node = queue.pop(0)
        
            if current_node == target_node:
                break

            for neighbour, edge in self.neighbours(current_node).items():
                if neighbour not in prev_node:
                    prev_node[neighbour] = current_node
                    dist[neighbour] = dist[current_node] + edge["weight"]
                    queue.append(neighbour)

        if target_node not in prev_node:
            return [], float("inf")

        path = self._reconstruct_path(prev_node, target_node)
        return path, dist[target_node]

    def astar(self, start_id, end_id):
        start_node = str(start_id)
        target_node = str(end_id)

        if start_node not in self.nodes or target_node not in self.nodes:
            return [], float("inf")

        def heuristic(node_a, node_b): #Euclidean distance between two nodes as heuristic
            node_a_obj = self.nodes[node_a]
            node_b_obj = self.nodes[node_b]
            return math.sqrt((node_a_obj.x - node_b_obj.x)**2 + (node_a_obj.y - node_b_obj.y)**2)

        g_score = {node: float("inf") for node in self.nodes} #cost from start to node
        g_score[start_node] = 0

        prev = {node: None for node in self.nodes}

        priority_queue = [(heuristic(start_node, target_node), start_node)]
        visited = set()

        while priority_queue:
            current_f, current_node = heapq.heappop(priority_queue)

            if current_node in visited:
                continue #skip if we've already processed this node with a lower f-score
            
            visited.add(current_node)

            if current_node == target_node:
                path = self._reconstruct_path(prev, target_node)
                return path, g_score[target_node]

            for neighbour, edge in self.neighbours(current_node).items():
                if neighbour in visited:
                    continue

                tentative_g = g_score[current_node] + edge["weight"]

                if tentative_g < g_score[neighbour]: #if this path to neighbour is better than any previous one, update scores and path
                    prev[neighbour] = current_node
                    g_score[neighbour] = tentative_g
                    f_score = tentative_g + heuristic(neighbour, target_node)
                    heapq.heappush(priority_queue, (f_score, neighbour))

        return [], float("inf")

    def prims(self, start_id=None): 
        # If the graph is empty, return empty MST
        if not self.nodes:
            return [], 0.0

        if start_id in self.nodes:
            start = str(start_id)
        else:
            start = next(iter(self.nodes))

        mst = []                
        visited = {start} # Nodes already added to the MST
        total_weight = 0        

        priority_queue = []
        for neighbour, edge in self.neighbours(start).items():
            heapq.heappush(priority_queue, (edge['weight'], start, neighbour))

        while priority_queue and len(visited) < len(self.nodes):
            # Pick the edge with the smallest weight
            weight, from_node, to_node = heapq.heappop(priority_queue)

            # Skip if the node is already visited
            if to_node in visited:
                continue

            # Add the edge and node to MST
            visited.add(to_node)
            mst.append((from_node, to_node))
            total_weight += weight

            # Add edges from the new node to the priority queue
            for neighbour, edge in self.neighbours(to_node).items():
                if neighbour not in visited:
                    heapq.heappush(priority_queue, (edge['weight'], to_node, neighbour))

        return mst, total_weight

    # helpers
    def _reconstruct_path(self, prev, end):
        path = []
        curr = end
        while curr is not None:
            path.append(curr)
            curr = prev[curr]
        return path[::-1]

class Edge: 
    def __init__(self, source_id, target_id, weight, directed=False):
        self.source = str(source_id)
        self.target = str(target_id)
        self.weight = weight
        self.directed = directed

    def to_dict(self):
        return {
            'weight': self.weight,
            'directed': self.directed
        }

class Route:
    def __init__(self, path, total_distance='inf'):
        self.path = path or []
        self.total_distance = total_distance

    def to_json(self):
        return {
            'path': self.path,
            'total_distance': self.total_distance
        }
    
class Stack:
    def __init__(self):
        self._data = []

    def push(self, item):
        self._data.append(item)

    def pop(self):
        if not self.is_empty():
            return self._data.pop()
        else:
            return None

    def is_empty(self):
        return len(self._data) == 0

# the database using 'user' model
class User(db.Model):
    __tablename__='user'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    email = db.Column(db.String(150), index=True, unique=True, nullable=False)
    password_hash = db.Column(db.String(256))
    time_created = db.Column(db.DateTime, default=db.func.current_timestamp())
    files = db.relationship('File', backref='owner', lazy=True, cascade='all, delete-orphan')

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)  
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)  

class File(db.Model):
    __tablename__ = 'file'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    filename = db.Column(db.String(150), nullable=False)
    graph_data = db.Column(db.Text, nullable=False) #JSON data as string because sqlalchemy doesnt have built-in JSON type
    time_uploaded = db.Column(db.DateTime, default=db.func.current_timestamp())


# Flask Routes
# Page Routes
@app.route('/')
def index():
    # Check if user is logged in
    logged_in = 'user' in session
    username = None
    if logged_in:
        user = User.query.get(session['user'])
        username = user.name if user else None
    
    return render_template('index.html', logged_in=logged_in, username=username)

@app.route('/signup')
def signup():
    return render_template('SignUp.html')

@app.route('/login')
def login():
    return render_template('LogIn.html')

@app.route('/saved_graphs')
@login_required
def saved_graphs():
    user_id = session['user']
    user = User.query.get(user_id)
    files = File.query.filter_by(user_id=user_id).order_by(File.time_uploaded.desc()).all()
    
    return render_template('SavedGraphs.html', files=files, username=user.name)



# Authentication routes
@app.route('/register-user', methods=['POST'])
def register_user():
    try:
        name = request.form.get('name')
        email = request.form.get('email-address')
        password = request.form.get('password-hash')
        
        # Check if user already exists
        existing_user = User.query.filter_by(email=email).first()
        if existing_user:
            flash('Email already registered. Please log in.')
            return redirect(url_for('login'))
        
        # Create new user
        new_user = User(name=name, email=email)
        new_user.set_password(password)
        
        db.session.add(new_user)
        db.session.commit()
        
        flash('Registration successful! Please log in.')
        return redirect(url_for('login'))
    
    except Exception as e:
        db.session.rollback()
        flash(f'Error during registration: {str(e)}')
        return redirect(url_for('signup'))

@app.route('/login-user', methods=['POST'])
def login_user():
    email = request.form.get('email-address')
    password = request.form.get('password-hash')
    
    user = User.query.filter_by(email=email).first()
    
    if user and user.check_password(password):
        session['user'] = user.id
        flash('Login successful!')
        return redirect(url_for('index'))
    else:
        flash('Invalid email or password.')
        return redirect(url_for('login'))

@app.route('/logout-user', methods=['POST', 'GET'])
def logout_user():
    session.pop('user', None)
    flash('You have been logged out.')
    return redirect(url_for('index'))


# Network operations
@app.route('/solve', methods=['POST'])
def solve_network():
    
    #Receives network data, runs the selected algorithm,
    #and returns the shortest path and its total distance.
    
    request_data = request.json
    graph_data = request_data.get('graph')
    start_node = request_data.get('startNode')
    end_node = request_data.get('endNode')
    algorithm = request_data.get('algorithm')  # only Dijkstra's is supported though

    graph = Graph.from_dict(graph_data)

    try:
        if algorithm == 'dijkstra':
            path, distance = graph.dijkstra(start_node, end_node)
        elif algorithm == 'prims':
            path, distance = graph.prims(start_node)
        elif algorithm == 'bfs':
            path, distance = graph.BreadthFirstSearch(start_node, end_node)
        elif algorithm == 'astar':
            path, distance = graph.astar(start_node, end_node)
        else:
            # Default to Dijkstra's if algorithm is not recognized or missing
            path, distance = graph.dijkstra(start_node, end_node)

        if path:
            return jsonify({
                'success': True,
                'path': path,
                'distance': distance,
                'message': f'Shortest path found with {algorithm.capitalize()}.'
            })
        else:
            return jsonify({
                'success': False,
                'path': [],
                'distance': float('inf'),
                'message': 'No path found between the selected nodes.'
            })
    except Exception as e:
        error_message = 'Error during solving: ' + str(e)
        return jsonify(success=False, message=error_message), 500

@app.route('/save_network', methods=['POST'])
def save_network():
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Not logged in'}), 401

    data = request.json
    filename = data.get('filename')
    graph = data.get('graph')
    overwrite = data.get('overwrite', False)
    user_id = session['user'] #get user id from session

    # Validate input
    if filename is None:
        return jsonify({'success': False, 'message': 'Filename is required.'}), 400
    if graph is None:
        return jsonify({'success': False, 'message': 'Graph data is required.'}), 400

    #check filename exists for this user
    existing_file = File.query.filter_by(user_id=user_id, filename=filename).first()
    if existing_file and not overwrite:
        return jsonify({'success': False, 'message': 'File already exists. Use overwrite option to replace.'}), 409
    try:
        graph_json = json.dumps(graph)
        if existing_file and overwrite:
            existing_file.graph_data = graph_json
            existing_file.time_uploaded = db.func.current_timestamp()
        else:
            new_file = File(
                user_id=user_id,
                filename=filename,
                graph_data=graph_json
            )
            db.session.add(new_file)
        db.session.commit()

        return jsonify({'success':True, 'message': 'Network saved as ' + filename + '.'}), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Error saving network: ' + str(e)}), 500

@app.route('/load_network', methods=['POST'])
def load_network():
    #check if user is logged in
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Not logged in'}), 401

    data = request.json
    filename = data.get('filename')

    # Check filename exists
    if filename is None:
        return jsonify({'success': False, 'message': 'Filename is required.'}), 400

    user_id= session['user']
    file=File.query.filter_by(user_id=user_id, filename=filename).first()

    # Check file exists
    if not file:
        return jsonify({'success': False, 'message': 'File not found.'}), 404

    # Load the file
    try:
        graph_data = json.loads(file.graph_data)

        return jsonify({'success': True, 'graph': graph_data,'message': 'Network loaded from ' + filename + '.json'})

    except:
        return jsonify({'success': False,'message': 'Error loading network.'}), 500

@app.route('/delete_network', methods=['POST'])
def delete_network():
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Not logged in'}), 401

    data = request.json
    filename = data.get('filename')

    if filename is None:
        return jsonify({'success': False, 'message': 'Filename is required.'}), 400

    user_id = session['user']
    file = File.query.filter_by(user_id=user_id, filename=filename).first()

    if not file:
        return jsonify({'success': False, 'message': 'File not found.'}), 404

    try:
        db.session.delete(file)
        db.session.commit()
        return jsonify({'success': True, 'message': 'Network deleted successfully.'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Error deleting network: ' + str(e)}), 500

@app.route('/get_user_files', methods=['GET'])
def get_user_files():
    '''API endpoint to get all files for the logged-in user'''
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Not logged in'}), 401

    user_id = session['user']
    files = File.query.filter_by(user_id=user_id).order_by(File.time_uploaded.desc()).all()
    
    files_list = [{
        'filename': f.filename,
        'time_uploaded': f.time_uploaded.strftime('%Y-%m-%d %H:%M:%S') if f.time_uploaded else ''
    } for f in files]
    
    return jsonify({'success': True, 'files': files_list})


if __name__ == '__main__':
    app.run(debug=True)


