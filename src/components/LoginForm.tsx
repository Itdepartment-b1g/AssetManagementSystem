
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import { authService, LoginResponse } from '@/services/authService';

interface LoginFormProps {
  onLogin: (userData: any) => void;
}

const LoginForm = ({ onLogin }: LoginFormProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const data = await authService.login(email, password, rememberMe);

      if (data.success && data.data) {
        // Success - store ONLY UI display data (no tokens needed for mock)
        toast({
          title: "Login Successful",
          description: `Welcome back, ${data.data.user.fullName}!`,
        });

        // Store only UI display data in localStorage (for performance)
        const userDisplayInfo = {
          id: data.data.user._id, // Updated to _id to match User interface
          fullName: data.data.user.fullName,
          email: data.data.user.email,
          role: data.data.user.role,
          loginTime: data.data.loginTime,
          sessionInfo: data.data.sessionInfo
        };

        const storage = rememberMe ? localStorage : sessionStorage;
        storage.setItem('userDisplay', JSON.stringify(userDisplayInfo));
        storage.setItem('userRole', data.data.user.role);
        storage.setItem('permissions', JSON.stringify(data.data.accessLevel.permissions));
        storage.setItem('lastAuthCheck', new Date().toISOString());

        // Call parent component with user data
        onLogin(data.data);

      } else {
        // Login failed
        toast({
          title: "Login Failed",
          description: data.message || data.error || "Invalid credentials",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Login error:', error);
      toast({
        title: "Connection Error",
        description: "Unable to connect to server. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex w-full bg-white">
      {/* Left Panel - Cinematic Branding */}
      <div className="hidden lg:flex w-1/2 relative bg-zinc-900 flex-col justify-between p-12 overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/90 via-zinc-900/90 to-zinc-900/90 mix-blend-multiply" />
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-500/30 rounded-full blur-3xl" />
          <div className="absolute top-1/2 right-0 w-64 h-64 bg-cyan-500/20 rounded-full blur-3xl transform translate-x-1/3" />
          {/* Abstract Grid Pattern (CSS-based simplifiction) */}
          <div className="absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
          </div>
        </div>

        {/* Content */}
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <span className="text-xl font-bold text-white tracking-tight">B1G Asset Manager</span>
          </div>
          <h1 className="text-4xl font-bold text-white leading-tight max-w-md">
            Streamline your asset tracking and lifecycle management.
          </h1>
        </div>

        <div className="relative z-10 text-zinc-400 text-sm">
          <p>© 2026 B1G Corporation. All rights reserved.</p>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center lg:text-left">
            <h2 className="text-3xl font-bold text-zinc-900 tracking-tight">Welcome back</h2>
            <p className="mt-2 text-zinc-500">Sign in to your account to continue</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 mt-8">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-zinc-700 font-medium">Email Address</Label>
                <div className="relative group">
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    required
                    disabled={isLoading}
                    className="h-12 bg-zinc-50 border-zinc-200 focus:border-indigo-500 focus:ring-indigo-500 transition-all pl-4 text-base"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-zinc-700 font-medium">Password</Label>
                <div className="relative group">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    disabled={isLoading}
                    className="h-12 bg-zinc-50 border-zinc-200 focus:border-indigo-500 focus:ring-indigo-500 transition-all pl-4 pr-12 text-base"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors p-1"
                    disabled={isLoading}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="remember"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="remember" className="text-sm text-zinc-600 cursor-pointer select-none">Remember me</label>
              </div>
              <a href="#" className="text-sm font-medium text-indigo-600 hover:text-indigo-500 hidden">
                Forgot password?
              </a>
            </div>

            <Button
              type="submit"
              className="w-full h-12 text-base font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/20 transition-all hover:scale-[1.01]"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </Button>
          </form>

          <div className="text-center text-sm text-zinc-500 mt-6">
            <p className="mt-8 text-xs text-zinc-400">
              By signing in, you agree to our <span className="underline cursor-pointer hover:text-indigo-600">Terms of Service</span> and <span className="underline cursor-pointer hover:text-indigo-600">Privacy Policy</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// Utility function for logout (can be used in other components)
export const logoutUser = async (): Promise<boolean> => {
  try {
    const success = await authService.logout();

    if (success) {
      // Clear localStorage AND sessionStorage logic
      ['userDisplay', 'userRole', 'permissions', 'lastAuthCheck'].forEach(key => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      });

      return true;
    }
    return false;
  } catch (error) {
    console.error('Logout error:', error);
    // Clear storage even if service calling fails (fail-safe)
    ['userDisplay', 'userRole', 'permissions', 'lastAuthCheck'].forEach(key => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });
    return false;
  }
};

// Utility function to get current user display data (for UI only)
export const getCurrentUser = () => {
  try {
    // Check sessionStorage first (session scoped), then localStorage
    const get = (key: string) => sessionStorage.getItem(key) || localStorage.getItem(key);

    const userDisplay = get('userDisplay');
    const role = get('userRole');
    const permissions = get('permissions');

    if (userDisplay && role) {
      return {
        user: JSON.parse(userDisplay),
        role,
        permissions: permissions ? JSON.parse(permissions) : []
      };
    }
    return null;
  } catch (error) {
    console.error('Error getting current user display data:', error);
    return null;
  }
};

// Utility function to check if user is authenticated (via API call)
export const isAuthenticated = async (): Promise<boolean> => {
  try {
    return await authService.checkAuthStatus();
  } catch (error) {
    console.error('Authentication check error:', error);
    return false;
  }
};

// Utility function to check text authentication synchronously (fallback for immediate UI needs)
export const isAuthenticatedSync = (): boolean => {
  const userData = getCurrentUser(); // Checks both storages
  const lastAuthCheck = sessionStorage.getItem('lastAuthCheck') || localStorage.getItem('lastAuthCheck');

  if (!userData) return false;

  // If we have recent auth check (within last 30 minutes), trust it
  if (lastAuthCheck) {
    const timeSinceCheck = Date.now() - new Date(lastAuthCheck).getTime();
    const thirtyMinutes = 30 * 60 * 1000;

    if (timeSinceCheck < thirtyMinutes) {
      return true;
    }
  }

  return !!userData; // Basic check based on display data
};

// Utility function to update last auth check timestamp
export const updateAuthCheckTimestamp = (): void => {
  // Update where it exists, or check rememberMe state? 
  // Simplified: Update both if keys exist to keep them fresh, or just localStorage if session is empty?
  // Safest: Check where userDisplay is.
  if (sessionStorage.getItem('userDisplay')) {
    sessionStorage.setItem('lastAuthCheck', new Date().toISOString());
  } else {
    localStorage.setItem('lastAuthCheck', new Date().toISOString());
  }
};

// Utility function to check if user has specific role
export const hasRole = (requiredRole: 'Admin' | 'Manager' | 'User'): boolean => {
  const userData = getCurrentUser();
  return userData?.role === requiredRole;
};

// Utility function to check if user has manager or admin privileges
export const hasManagerAccess = (): boolean => {
  const userData = getCurrentUser();
  return userData?.role === 'Admin' || userData?.role === 'Manager';
};

// Utility function to get fresh user data from server (when needed)
export const fetchCurrentUser = async () => {
  try {
    return await authService.getCurrentUser();
  } catch (error) {
    console.error('Error fetching current user:', error);
    return null;
  }
};

export default LoginForm;
