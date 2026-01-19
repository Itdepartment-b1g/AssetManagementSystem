
import React, { useState, useEffect } from 'react';
import LoginForm, { isAuthenticated, getCurrentUser, logoutUser, updateAuthCheckTimestamp } from '../components/LoginForm';
import AssetDashboard from '../components/AssetDashboard';

const Index = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [userData, setUserData] = useState(null);

  // Check authentication status when app loads
  useEffect(() => {
    checkAuthenticationStatus();
  }, []);

  const checkAuthenticationStatus = async () => {
    setIsLoading(true);
    try {
      // First check if we have local user data (for quick UI)
      const localUser = getCurrentUser();
      
      if (localUser) {
        // Check if user data is recent (within last 24 hours)
        const userLoginTime = new Date(localUser.user.loginTime);
        const now = new Date();
        const hoursSinceLogin = (now.getTime() - userLoginTime.getTime()) / (1000 * 60 * 60);
        
        if (hoursSinceLogin < 24) {
          // Recent login, trust the local data temporarily
          setUserData(localUser);
          setIsLoggedIn(true);
          console.log('✅ Using cached authentication (recent login)');
          
                     // Verify with server in background (non-blocking)
           isAuthenticated().then(isAuth => {
             if (!isAuth) {
               console.log('🚪 Background auth check failed, logging out');
               handleLogout();
             } else {
               console.log('✅ Background auth check passed');
               updateAuthCheckTimestamp();
             }
           }).catch(error => {
             console.warn('Background auth check failed:', error);
             // Don't logout on background check failure to avoid interrupting user
           });
          
          setIsLoading(false);
          return;
        }
      }

      // No recent local data, or data is old - verify with server
      const isAuth = await isAuthenticated();
      
             if (isAuth && localUser) {
         // User is authenticated and we have local data
         setUserData(localUser);
         setIsLoggedIn(true);
         updateAuthCheckTimestamp();
         console.log('✅ Session restored from cookies');
       } else if (!isAuth && localUser) {
        // Local data exists but server says not authenticated (expired session)
        console.log('🚪 Session expired, clearing local data');
        await handleLogout();
      } else if (!isAuth) {
        // Not authenticated, show login
        setIsLoggedIn(false);
      }
    } catch (error) {
      console.error('❌ Auth check failed:', error);
      
      // Check if we have local user data as fallback
      const localUser = getCurrentUser();
      if (localUser) {
        console.log('⚠️ Using local data as fallback due to auth check failure');
        setUserData(localUser);
        setIsLoggedIn(true);
      } else {
        setIsLoggedIn(false);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = (loginData: any) => {
    setUserData(loginData);
    setIsLoggedIn(true);
    console.log('✅ User logged in:', loginData.user?.fullName);
  };

  const handleLogout = async () => {
    try {
      await logoutUser(); // This clears cookies and localStorage
      setIsLoggedIn(false);
      setUserData(null);
      console.log('🚪 User logged out');
    } catch (error) {
      console.error('❌ Logout error:', error);
      // Force logout even if API call fails
      setIsLoggedIn(false);
      setUserData(null);
    }
  };

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Checking authentication...</p>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return <LoginForm onLogin={handleLogin} />;
  }

  return <AssetDashboard onLogout={handleLogout} />;
};

export default Index;
