import { mockUsers } from './mockData';
import { User } from './userService';

export interface LoginResponse {
    success: boolean;
    message: string;
    data?: {
        user: User;
        role: string;
        accessLevel: {
            permissions: string[];
            dashboard: any;
            features: any;
        };
        loginTime: string;
        sessionInfo: {
            rememberMe: boolean;
            expiresIn: string;
        };
    };
    token?: string;
    error?: string;
}

class AuthService {
    // Login
    async login(email: string, password: string, rememberMe: boolean): Promise<LoginResponse> {
        await new Promise(resolve => setTimeout(resolve, 800)); // Simulate network delay

        const user = mockUsers.find(u => u.email === email);

        // For mock purposes, accept any password if user exists
        // OR checking against a hardcoded "password" or something specific if needed
        // Let's assume password check is "mock-pass" or just matched user for simplicity in dev
        // But typically we might want to be able to login as different users. 
        // Let's say if user exists, login succeeds for now.

        if (user) {
            return {
                success: true,
                message: 'Login successful',
                data: {
                    user: user,
                    role: user.role,
                    accessLevel: {
                        permissions: user.role === 'Admin' ? ['all'] : ['read'], // Mock permissions
                        dashboard: {},
                        features: {}
                    },
                    loginTime: new Date().toISOString(),
                    sessionInfo: {
                        rememberMe,
                        expiresIn: '24h'
                    }
                },
                token: 'mock-jwt-token'
            };
        } else {
            return {
                success: false,
                message: 'Invalid email or password',
                error: 'Invalid credentials'
            };
        }
    }

    // Logout
    async logout(): Promise<boolean> {
        await new Promise(resolve => setTimeout(resolve, 500));
        return true;
    }

    // Check Auth Status
    async checkAuthStatus(): Promise<boolean> {
        await new Promise(resolve => setTimeout(resolve, 300));
        // In a real mock, we might check a simulated cookie or local state
        // But since the UI relies on localStorage 'userDisplay' largely, 
        // and this is called to verify session on backend, assume valid if called for now 
        // or rely on what's in localStorage?
        // Actually `isAuthenticated` in LoginForm calls this.
        // If we want to simulate persistent login, we can return true.
        return true;
    }

    // Get Current User (Me)
    async getCurrentUser(): Promise<User | null> {
        await new Promise(resolve => setTimeout(resolve, 400));
        // Return the first user or mock user based on "session"
        // Since we don't have a specific session tracker in this class, let's return the first mock user (Admin)
        return mockUsers[0];
    }
}

export const authService = new AuthService();
export default authService;
