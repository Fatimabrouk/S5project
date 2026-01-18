import React from 'react';
import { UserPlus } from 'lucide-react';

const Register = ({ 
  registerForm, 
  setRegisterForm, 
  handleRegister, 
  loading, 
  handleKeyPress, 
  setIsRegistering, 
  resetForms 
}) => {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">Full Name *</label>
        <input
          type="text"
          value={registerForm.fullName}
          onChange={(e) => setRegisterForm({ ...registerForm, fullName: e.target.value })}
          onKeyPress={handleKeyPress}
          className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
          placeholder="Enter your full name"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">Email *</label>
        <input
          type="email"
          value={registerForm.email}
          onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
          onKeyPress={handleKeyPress}
          className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
          placeholder="Enter your email"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">Username *</label>
        <input
          type="text"
          value={registerForm.username}
          onChange={(e) => setRegisterForm({ ...registerForm, username: e.target.value })}
          onKeyPress={handleKeyPress}
          className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
          placeholder="Choose a username"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">Department</label>
        <select
          value={registerForm.department}
          onChange={(e) => setRegisterForm({ ...registerForm, department: e.target.value })}
          className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
        >
          <option value="Engineering">Engineering</option>
          <option value="Marketing">Marketing</option>
          <option value="Sales">Sales</option>
          <option value="Design">Design</option>
          <option value="Product">Product</option>
          <option value="HR">HR</option>
          <option value="Finance">Finance</option>
          <option value="Operations">Operations</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">Password *</label>
        <input
          type="password"
          value={registerForm.password}
          onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
          onKeyPress={handleKeyPress}
          className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
          placeholder="Create a password (min. 6 characters)"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">Confirm Password *</label>
        <input
          type="password"
          value={registerForm.confirmPassword}
          onChange={(e) => setRegisterForm({ ...registerForm, confirmPassword: e.target.value })}
          onKeyPress={handleKeyPress}
          className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
          placeholder="Confirm your password"
        />
      </div>

      <button
        onClick={handleRegister}
        disabled={loading}
        className="w-full bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-semibold py-3 rounded-lg transition-all duration-200 shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2"
      >
        <UserPlus className="w-5 h-5" />
        {loading ? 'Creating account...' : 'Create Account'}
      </button>

      <div className="text-center pt-4">
        <p className="text-slate-400 text-sm">
          Already have an account?{' '}
          <button
            onClick={() => {
              setIsRegistering(false);
              resetForms();
            }}
            className="text-blue-400 hover:text-blue-300 font-medium"
          >
            Sign in here
          </button>
        </p>
      </div>
    </div>
  );
};

export default Register;