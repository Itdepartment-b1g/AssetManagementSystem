// Example component showing how to use the updated LoginForm
import React, { useState, useEffect } from 'react';
import LoginForm, { getCurrentUser, logoutUser, isAuthenticated } from './LoginForm';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const LoginExample = () => {
  const [user, setUser] = useState<any>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const { toast } = useToast();

  // Check if user is already logged in on component mount
  useEffect(() => {
    const userData = getCurrentUser();
    if (userData) {
      setUser(userData);
      setIsLoggedIn(true);
    }
  }, []);

  // Handle successful login
  const handleLogin = (userData: any) => {
    setUser(userData);
    setIsLoggedIn(true);
    
    // Role-based navigation/actions
    if (userData.user.role === 'Admin') {
      console.log('Redirecting to Admin Dashboard...');
      // Navigate to admin dashboard
      // window.location.href = '/admin-dashboard';
    } else {
      console.log('Redirecting to User Dashboard...');
      // Navigate to user dashboard
      // window.location.href = '/user-dashboard';
    }
  };

  // Handle logout
  const handleLogout = async () => {
    const success = await logoutUser();
    
    if (success) {
      setUser(null);
      setIsLoggedIn(false);
      toast({
        title: "Logged Out",
        description: "You have been successfully logged out.",
      });
    } else {
      toast({
        title: "Logout Error",
        description: "There was an error logging out.",
        variant: "destructive",
      });
    }
  };

  // If not logged in, show login form
  if (!isLoggedIn) {
    return <LoginForm onLogin={handleLogin} />;
  }

  // If logged in, show dashboard/content
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <h2 className="text-2xl font-bold mb-4">Welcome!</h2>
        
        <div className="space-y-3 mb-6">
          <p><strong>Name:</strong> {user?.user?.fullName}</p>
          <p><strong>Email:</strong> {user?.user?.email}</p>
          <p><strong>Role:</strong> {user?.user?.role}</p>
          <p><strong>Contact:</strong> {user?.user?.contact}</p>
        </div>

        <div className="space-y-3">
          <div className="text-sm">
            <strong>Permissions:</strong>
            <ul className="list-disc list-inside mt-1">
              {user?.accessLevel?.permissions?.map((permission: string, index: number) => (
                <li key={index} className="text-gray-600">{permission}</li>
              ))}
            </ul>
          </div>

          <div className="text-sm">
            <strong>Features:</strong>
            <ul className="list-disc list-inside mt-1">
              {Object.entries(user?.accessLevel?.features || {}).map(([key, value]) => (
                <li key={key} className="text-gray-600">
                  {key}: {value?.toString()}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Button onClick={handleLogout} variant="outline" className="w-full mt-6">
          Logout
        </Button>
      </div>
    </div>
  );
};

export default LoginExample; 