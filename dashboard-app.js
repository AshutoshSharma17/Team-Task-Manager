class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { hasError: false }; }
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    if (this.state.hasError) return <div className="p-8 text-center text-red-500">Dashboard Error</div>;
    return this.props.children;
  }
}

function DashboardApp() {
  const [user, setUser] = React.useState(null);
  const [projects, setProjects] = React.useState([]);
  const [tasks, setTasks] = React.useState([]);
  const [users, setUsers] = React.useState([]);
  const [view, setView] = React.useState('overview'); // overview, projects, tasks
  const [loading, setLoading] = React.useState(true);

  // Modals state
  const [showProjectModal, setShowProjectModal] = React.useState(false);
  const [showTaskModal, setShowTaskModal] = React.useState(false);

  React.useEffect(() => {
    const userData = localStorage.getItem('ttm_user');
    if (!userData) {
      window.location.href = 'index.html';
      return;
    }
    setUser(JSON.parse(userData));
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [projRes, taskRes, userRes] = await Promise.all([
        trickleListObjects('app_project', 100, true),
        trickleListObjects('app_task', 100, true),
        trickleListObjects('app_user', 100, true)
      ]);
      setProjects(projRes.items || []);
      setTasks(taskRes.items || []);
      setUsers(userRes.items || []);
    } catch (err) {
      console.error('Error fetching data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('ttm_user');
    window.location.href = 'index.html';
  };

  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      const task = tasks.find(t => t.objectId === taskId);
      await trickleUpdateObject('app_task', taskId, { ...task.objectData, Status: newStatus });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading && !user) return <div className="min-h-screen flex items-center justify-center"><div className="icon-loader animate-spin text-3xl text-[var(--primary)]"></div></div>;
  if (!user) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg-color)]" data-name="dashboard-layout" data-file="dashboard-app.js">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-[var(--border-color)] flex flex-col">
        <div className="p-5 flex items-center space-x-2 border-b border-[var(--border-color)]">
          <div className="w-8 h-8 bg-[var(--primary)] rounded flex items-center justify-center">
            <i className="icon-square-check text-white"></i>
          </div>
          <span className="font-bold text-lg text-gray-900">Team Task Manager</span>
        </div>
        
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <div className={`nav-item ${view === 'overview' ? 'active' : ''}`} onClick={() => setView('overview')}>
            <i className="icon-house text-lg"></i>
            <span>Overview</span>
          </div>
          <div className={`nav-item ${view === 'projects' ? 'active' : ''}`} onClick={() => setView('projects')}>
            <i className="icon-folder text-lg"></i>
            <span>Projects</span>
          </div>
          <div className={`nav-item ${view === 'tasks' ? 'active' : ''}`} onClick={() => setView('tasks')}>
            <i className="icon-list-todo text-lg"></i>
            <span>My Tasks</span>
          </div>
        </nav>

        <div className="p-4 border-t border-[var(--border-color)]">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-[var(--primary)] font-bold">
              {user.Name.charAt(0)}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium truncate">{user.Name}</p>
              <p className="text-xs text-[var(--text-muted)] truncate">{user.Role}</p>
            </div>
          </div>
          <button onClick={handleLogout} className="w-full flex items-center justify-center space-x-2 text-sm text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors">
            <i className="icon-log-out"></i>
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="bg-white border-b border-[var(--border-color)] px-8 py-5 flex justify-between items-center sticky top-0 z-10">
          <h1 className="text-2xl font-bold capitalize">{view}</h1>
          <div className="flex space-x-3">
            {user.Role === 'Admin' && (
              <button onClick={() => setShowProjectModal(true)} className="btn btn-outline">
                <i className="icon-plus text-sm"></i>
                <span>New Project</span>
              </button>
            )}
            <button onClick={() => setShowTaskModal(true)} className="btn btn-primary">
              <i className="icon-plus text-sm"></i>
              <span>New Task</span>
            </button>
          </div>
        </header>

        <div className="p-8">
          {loading ? (
            <div className="flex justify-center py-12"><i className="icon-loader animate-spin text-3xl text-[var(--primary)]"></i></div>
          ) : (
            <>
              {view === 'overview' && <OverviewView projects={projects} tasks={tasks} userId={user.id} />}
              {view === 'projects' && <ProjectsView projects={projects} tasks={tasks} users={users} />}
              {view === 'tasks' && <TasksView tasks={tasks} projects={projects} users={users} userId={user.id} updateStatus={updateTaskStatus} />}
            </>
          )}
        </div>
      </main>

      {/* Modals */}
      {showProjectModal && <ProjectModal onClose={() => setShowProjectModal(false)} onSave={fetchData} user={user} />}
      {showTaskModal && <TaskModal onClose={() => setShowTaskModal(false)} onSave={fetchData} projects={projects} users={users} />}
    </div>
  );
}

function OverviewView({ projects, tasks, userId }) {
  const myTasks = tasks.filter(t => t.objectData.AssigneeId === userId);
  const completed = myTasks.filter(t => t.objectData.Status === 'Done').length;
  
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card flex items-center space-x-4">
          <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
            <i className="icon-folder text-xl"></i>
          </div>
          <div>
            <p className="text-[var(--text-muted)] text-sm font-medium">Total Projects</p>
            <p className="text-2xl font-bold">{projects.length}</p>
          </div>
        </div>
        <div className="card flex items-center space-x-4">
          <div className="w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center text-yellow-600">
            <i className="icon-list-todo text-xl"></i>
          </div>
          <div>
            <p className="text-[var(--text-muted)] text-sm font-medium">My Active Tasks</p>
            <p className="text-2xl font-bold">{myTasks.length - completed}</p>
          </div>
        </div>
        <div className="card flex items-center space-x-4">
          <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-green-600">
            <i className="icon-circle-check text-xl"></i>
          </div>
          <div>
            <p className="text-[var(--text-muted)] text-sm font-medium">Completed Tasks</p>
            <p className="text-2xl font-bold">{completed}</p>
          </div>
        </div>
      </div>
      
      <div className="card mt-8">
        <h2 className="text-lg font-bold mb-4">Recent Projects</h2>
        <div className="space-y-4">
          {projects.slice(0, 5).map(p => (
            <div key={p.objectId} className="flex justify-between items-center p-4 border border-[var(--border-color)] rounded-lg">
              <div>
                <h3 className="font-semibold">{p.objectData.Name}</h3>
                <p className="text-sm text-[var(--text-muted)]">{p.objectData.Description}</p>
              </div>
              <span className="text-xs font-medium text-[var(--text-muted)]">
                {tasks.filter(t => t.objectData.ProjectId === p.objectId).length} Tasks
              </span>
            </div>
          ))}
          {projects.length === 0 && <p className="text-[var(--text-muted)] text-sm">No projects found.</p>}
        </div>
      </div>
    </div>
  );
}

function ProjectsView({ projects, tasks, users }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
      {projects.map(p => {
        const pTasks = tasks.filter(t => t.objectData.ProjectId === p.objectId);
        const owner = users.find(u => u.objectId === p.objectData.OwnerId);
        const progress = pTasks.length === 0 ? 0 : Math.round((pTasks.filter(t => t.objectData.Status === 'Done').length / pTasks.length) * 100);

        return (
          <div key={p.objectId} className="card hover:shadow-md transition-shadow">
            <h3 className="text-lg font-bold mb-1">{p.objectData.Name}</h3>
            <p className="text-sm text-[var(--text-muted)] mb-4 h-10 line-clamp-2">{p.objectData.Description}</p>
            
            <div className="mb-4">
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium">Progress</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-[var(--primary)] h-2 rounded-full" style={{ width: `${progress}%` }}></div>
              </div>
            </div>

            <div className="flex justify-between items-center border-t border-[var(--border-color)] pt-4 mt-4">
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium">
                  {owner ? owner.objectData.Name.charAt(0) : '?'}
                </div>
                <span className="text-xs text-[var(--text-muted)]">{owner ? owner.objectData.Name : 'Unknown'}</span>
              </div>
              <div className="text-xs text-[var(--text-muted)] flex items-center">
                <i className="icon-list-todo mr-1"></i>
                {pTasks.length} tasks
              </div>
            </div>
          </div>
        );
      })}
      {projects.length === 0 && (
        <div className="col-span-full text-center py-12 text-[var(--text-muted)]">
          <i className="icon-folder-open text-4xl mb-3 mx-auto text-gray-300"></i>
          <p>No projects yet. Create one to get started.</p>
        </div>
      )}
    </div>
  );
}

function TasksView({ tasks, projects, users, userId, updateStatus }) {
  const columns = ['Todo', 'In Progress', 'Done'];
  
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-12rem)]">
      {columns.map(status => (
        <div key={status} className="bg-gray-50 rounded-xl p-4 flex flex-col h-full border border-[var(--border-color)]">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold">{status}</h3>
            <span className="bg-gray-200 text-gray-700 text-xs py-0.5 px-2 rounded-full">
              {tasks.filter(t => t.objectData.Status === status).length}
            </span>
          </div>
          
          <div className="flex-1 overflow-y-auto space-y-3">
            {tasks.filter(t => t.objectData.Status === status).map(t => {
              const project = projects.find(p => p.objectId === t.objectData.ProjectId);
              const assignee = users.find(u => u.objectId === t.objectData.AssigneeId);
              
              return (
                <div key={t.objectId} className="bg-white p-4 rounded-lg shadow-sm border border-[var(--border-color)]">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--primary)] bg-indigo-50 px-2 py-1 rounded">
                      {project ? project.objectData.Name : 'No Project'}
                    </span>
                    <select 
                      value={status}
                      onChange={(e) => updateStatus(t.objectId, e.target.value)}
                      className="text-xs bg-transparent border-none text-[var(--text-muted)] cursor-pointer outline-none"
                    >
                      {columns.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <h4 className="font-semibold text-sm mb-1">{t.objectData.Title}</h4>
                  <p className="text-xs text-[var(--text-muted)] mb-3 line-clamp-2">{t.objectData.Description}</p>
                  
                  <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-100">
                    <div className="flex items-center space-x-1 text-xs text-gray-500">
                      <i className="icon-calendar text-[10px]"></i>
                      <span>{new Date(t.objectData.DueDate).toLocaleDateString()}</span>
                    </div>
                    {assignee && (
                      <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-[10px] font-bold text-blue-700" title={assignee.objectData.Name}>
                        {assignee.objectData.Name.charAt(0)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// Modals
function ProjectModal({ onClose, onSave, user }) {
  const [name, setName] = React.useState('');
  const [desc, setDesc] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await trickleCreateObject('app_project', { Name: name, Description: desc, OwnerId: user.id });
      onSave();
      onClose();
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-md">
        <h2 className="text-xl font-bold mb-4">Create New Project</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Project Name</label>
            <input type="text" required value={name} onChange={e=>setName(e.target.value)} className="w-full border rounded-lg p-2" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea required value={desc} onChange={e=>setDesc(e.target.value)} className="w-full border rounded-lg p-2 h-24"></textarea>
          </div>
          <div className="flex justify-end space-x-3 mt-6">
            <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg">Cancel</button>
            <button type="submit" disabled={loading} className="px-4 py-2 bg-[var(--primary)] text-white rounded-lg">Save Project</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TaskModal({ onClose, onSave, projects, users }) {
  const [title, setTitle] = React.useState('');
  const [desc, setDesc] = React.useState('');
  const [projectId, setProjectId] = React.useState(projects[0]?.objectId || '');
  const [assigneeId, setAssigneeId] = React.useState(users[0]?.objectId || '');
  const [dueDate, setDueDate] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await trickleCreateObject('app_task', {
        Title: title, Description: desc, ProjectId: projectId, AssigneeId: assigneeId, Status: 'Todo', DueDate: dueDate + 'T00:00:00Z'
      });
      onSave();
      onClose();
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-md">
        <h2 className="text-xl font-bold mb-4">Create New Task</h2>
        {projects.length === 0 ? (
          <div>
            <p className="text-red-500 mb-4">You need to create a project first before creating tasks.</p>
            <button onClick={onClose} className="px-4 py-2 border rounded-lg">Close</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Task Title</label>
              <input type="text" required value={title} onChange={e=>setTitle(e.target.value)} className="w-full border rounded-lg p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Project</label>
              <select required value={projectId} onChange={e=>setProjectId(e.target.value)} className="w-full border rounded-lg p-2">
                {projects.map(p => <option key={p.objectId} value={p.objectId}>{p.objectData.Name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Assign To</label>
              <select required value={assigneeId} onChange={e=>setAssigneeId(e.target.value)} className="w-full border rounded-lg p-2">
                {users.map(u => <option key={u.objectId} value={u.objectId}>{u.objectData.Name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Due Date</label>
              <input type="date" required value={dueDate} onChange={e=>setDueDate(e.target.value)} className="w-full border rounded-lg p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <textarea value={desc} onChange={e=>setDesc(e.target.value)} className="w-full border rounded-lg p-2 h-20"></textarea>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg">Cancel</button>
              <button type="submit" disabled={loading} className="px-4 py-2 bg-[var(--primary)] text-white rounded-lg">Save Task</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<ErrorBoundary><DashboardApp /></ErrorBoundary>);