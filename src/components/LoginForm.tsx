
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

        localStorage.setItem('userDisplay', JSON.stringify(userDisplayInfo));
        localStorage.setItem('userRole', data.data.user.role);
        localStorage.setItem('permissions', JSON.stringify(data.data.accessLevel.permissions));
        localStorage.setItem('lastAuthCheck', new Date().toISOString());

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
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-center">Asset Management System</CardTitle>
          <CardDescription className="text-center">
            Sign in to your account to access the system
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                required
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  disabled={isLoading}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>


            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </Button>
          </form>

        </CardContent>
      </Card>
    </div>
  );
};

// Utility function for logout (can be used in other components)
export const logoutUser = async (): Promise<boolean> => {
  try {
    const success = await authService.logout();

    if (success) {
      // Clear localStorage display data
      localStorage.removeItem('userDisplay');
      localStorage.removeItem('userRole');
      localStorage.removeItem('permissions');
      localStorage.removeItem('lastAuthCheck');

      return true;
    }
    return false;
  } catch (error) {
    console.error('Logout error:', error);
    // Clear localStorage even if service calling fails (fail-safe)
    localStorage.removeItem('userDisplay');
    localStorage.removeItem('userRole');
    localStorage.removeItem('permissions');
    localStorage.removeItem('lastAuthCheck');
    return false;
  }
};

// Utility function to get current user display data (for UI only)
export const getCurrentUser = () => {
  try {
    const userDisplay = localStorage.getItem('userDisplay');
    const role = localStorage.getItem('userRole');
    const permissions = localStorage.getItem('permissions');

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
  const userData = getCurrentUser();
  const lastAuthCheck = localStorage.getItem('lastAuthCheck');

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
  localStorage.setItem('lastAuthCheck', new Date().toISOString());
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
