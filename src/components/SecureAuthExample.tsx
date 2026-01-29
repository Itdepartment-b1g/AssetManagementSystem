import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  getCurrentUser, 
  logoutUser, 
  isAuthenticated, 
  isAuthenticatedSync, 
  fetchCurrentUser 
} from './LoginForm';

interface UserData {
  id: string;
  fullName: string;
  email: string;
  role: 'Admin' | 'User';
  loginTime?: string;
}

const SecureAuthExample = () => {
  const [user, setUser] = useState<UserData | null>(null);
  const [isAuth, setIsAuth] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const { toast } = useToast();

  // Check authentication on component mount
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    setLoading(true);
    try {
      // First check with sync method for immediate UI feedback
      const syncCheck = isAuthenticatedSync();
      if (syncCheck) {
        const userData = getCurrentUser();
        setUser(userData?.user || null);
      }

      // Then verify with server for security
      const serverCheck = await isAuthenticated();
      setIsAuth(serverCheck);

      if (!serverCheck && syncCheck) {
        // If sync says yes but server says no, clear local data
        await handleLogout();
        toast({
          title: "Session Expired",
          description: "Please login again",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      setIsAuth(false);
    } finally {
      setLoading(false);
    }
  };

  const refreshUserData = async () => {
    try {
      const freshUserData = await fetchCurrentUser();
      if (freshUserData) {
        setUser(freshUserData);
        toast({
          title: "Data Refreshed",
          description: "User data updated from server",
        });
      }
    } catch (error) {
      console.error('Failed to refresh user data:', error);
      toast({
        title: "Refresh Failed",
        description: "Could not update user data",
        variant: "destructive",
      });
    }
  };

  const handleLogout = async () => {
    try {
      const success = await logoutUser();
      if (success) {
        setUser(null);
        setIsAuth(false);
        toast({
          title: "Logged Out",
          description: "Successfully logged out",
        });
      }
    } catch (error) {
      console.error('Logout failed:', error);
      toast({
        title: "Logout Error",
        description: "Could not logout properly",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2">Checking authentication...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            🔐 Secure Authentication Demo
            <Badge variant={isAuth ? "default" : "destructive"}>
              {isAuth ? "Authenticated" : "Not Authenticated"}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {isAuth && user ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h3 className="font-semibold text-lg">User Information</h3>
                  <div className="space-y-1 text-sm">
                    <p><strong>Name:</strong> {user.fullName}</p>
                    <p><strong>Email:</strong> {user.email}</p>
                    <p><strong>Role:</strong> 
                      <Badge variant={user.role === 'Admin' ? 'default' : 'secondary'} className="ml-2">
                        {user.role}
                      </Badge>
                    </p>
                    <p><strong>ID:</strong> {user.id}</p>
                    {user.loginTime && (
                      <p><strong>Login:</strong> {new Date(user.loginTime).toLocaleString()}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="font-semibold text-lg">Security Features</h3>
                  <div className="space-y-1 text-sm">
                    <p>✅ HTTP-only cookies</p>
                    <p>✅ JWT token authentication</p>
                    <p>✅ Database account validation</p>
                    <p>✅ No localStorage tokens</p>
                    <p>✅ Automatic session management</p>
                    <p>✅ XSS protection</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-4 border-t">
                <Button onClick={refreshUserData} variant="outline">
                  🔄 Refresh Data
                </Button>
                <Button onClick={checkAuthStatus} variant="outline">
                  ✅ Check Auth Status
                </Button>
                <Button onClick={handleLogout} variant="destructive">
                  🚪 Logout
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-center space-y-4">
              <div className="text-gray-500">
                <p className="text-lg">🔒 Please login to access your account</p>
                <p className="text-sm">Secure authentication via HTTP-only cookies</p>
              </div>
              <div className="space-y-2 p-4 bg-gray-50 rounded-lg">
                <p className="font-medium text-sm">Available Database Accounts:</p>
                <div className="text-xs space-y-1">
                  <p><strong>Admin:</strong> admin@company.com / Admin@123</p>
                  <p><strong>User:</strong> user@company.com / User@123</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {isAuth && (
        <Card>
          <CardHeader>
            <CardTitle>🛡️ Security Implementation Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold mb-2">Frontend Security</h4>
                <ul className="text-sm space-y-1">
                  <li>• No tokens in localStorage</li>
                  <li>• HTTP-only cookie authentication</li>
                  <li>• API-based auth verification</li>
                  <li>• Automatic cookie management</li>
                  <li>• XSS attack prevention</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Backend Security</h4>
                <ul className="text-sm space-y-1">
                  <li>• Database account validation</li>
                  <li>• bcrypt password hashing</li>
                  <li>• JWT token with user data</li>
                  <li>• Secure cookie configuration</li>
                  <li>• Rate limiting protection</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default SecureAuthExample; 