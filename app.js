class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  componentDidCatch(error, errorInfo) { console.error('ErrorBoundary caught an error:', error, errorInfo.componentStack); }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Something went wrong</h1>
            <button onClick={() => window.location.reload()} className="btn-primary">Reload Page</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  const [isLogin, setIsLogin] = React.useState(true);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [name, setName] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    const user = localStorage.getItem('ttm_user');
    if (user) window.location.href = 'dashboard.html';
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (isLogin) {
        // Simple auth check using trickleListObjects
        const res = await trickleListObjects('app_user', 100, true);
        const user = res.items.find(u => u.objectData.Email === email && u.objectData.Password === password);
        if (user) {
          localStorage.setItem('ttm_user', JSON.stringify({ id: user.objectId, ...user.objectData }));
          window.location.href = 'dashboard.html';
        } else {
          setError('Invalid email or password');
        }
      } else {
        // Signup
        const res = await trickleListObjects('app_user', 100, true);
        if (res.items.some(u => u.objectData.Email === email)) {
          setError('Email already exists');
          setLoading(false);
          return;
        }
        const newUser = await trickleCreateObject('app_user', {
          Name: name,
          Email: email,
          Password: password,
          Role: 'Admin' // Defaulting to Admin for simplicity in this demo
        });
        localStorage.setItem('ttm_user', JSON.stringify({ id: newUser.objectId, ...newUser.objectData }));
        window.location.href = 'dashboard.html';
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" data-name="auth-app" data-file="app.js">
      <div className="bg-white rounded-xl shadow-lg p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-[var(--primary)] rounded-lg flex items-center justify-center mx-auto mb-4">
            <i className="icon-square-check text-white text-2xl"></i>
          </div>
          <h1 className="text-2xl font-bold">{isLogin ? 'Welcome back' : 'Create an account'}</h1>
          <p className="text-[var(--text-muted)] mt-2">
            {isLogin ? 'Enter your details to access your account' : 'Sign up to start managing your projects'}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-6 text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="block text-sm font-medium mb-1">Full Name</label>
              <input type="text" required value={name} onChange={e => setName(e.target.value)} className="input-field" placeholder="John Doe" />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="input-field" placeholder="you@example.com" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="input-field" placeholder="••••••••" />
          </div>
          <button type="submit" disabled={loading} className="btn-primary mt-6">
            {loading ? <i className="icon-loader animate-spin"></i> : (isLogin ? 'Sign In' : 'Sign Up')}
          </button>
        </form>

        <p className="text-center mt-6 text-sm text-[var(--text-muted)]">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button onClick={() => { setIsLogin(!isLogin); setError(''); }} className="text-[var(--primary)] font-medium hover:underline">
            {isLogin ? 'Sign up' : 'Log in'}
          </button>
        </p>
      </div>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<ErrorBoundary><App /></ErrorBoundary>);