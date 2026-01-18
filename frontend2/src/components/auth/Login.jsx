import React from 'react';

const Login = ({ 
  loginForm, 
  setLoginForm, 
  handleLogin, 
  loading, 
  handleKeyPress, 
  setIsRegistering, 
  resetForms 
}) => {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">Username</label>
        <input
          type="text"
          value={loginForm.username}
          onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
          onKeyPress={handleKeyPress}
          className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
          placeholder="Enter username"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">Password</label>
        <input
          type="password"
          value={loginForm.password}
          onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
          onKeyPress={handleKeyPress}
          className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
          placeholder="Enter password"
        />
      </div>

      <button
        onClick={handleLogin}
        disabled={loading}
        className="w-full bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white font-semibold py-3 rounded-lg transition-all duration-200 shadow-lg shadow-blue-600/25"
      >
        {loading ? 'Signing in...' : 'Sign In'}
      </button>

      <div className="text-center pt-4">
        <p className="text-slate-400 text-sm">
          Don't have an account?{' '}
          <button
            onClick={() => {
              setIsRegistering(true);
              resetForms();
            }}
            className="text-blue-400 hover:text-blue-300 font-medium"
          >
            Register here
          </button>
        </p>
      </div>
    </div>
  );
};

export default Login;