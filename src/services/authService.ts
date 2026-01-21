import { supabase } from '@/lib/supabase';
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
        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error) {
                return {
                    success: false,
                    message: error.message,
                    error: error.message
                };
            }

            if (data.user) {
                // Fetch user profile to get role and extra details
                const { data: profile, error: profileError } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', data.user.id)
                    .single();

                // If profile doesn't exist yet (first login?), we might need to handle it.
                // But normally registration creates it.
                // Fallback to metadata if needed, or default 'User'

                const role = profile?.role || 'User';
                const fullName = profile?.full_name || data.user.email; // Fallback

                // Construct User object compatible with our frontend interface
                // Note: user._id in frontend is string, supabase is uuid string. Compatible.
                const userObj: User = {
                    _id: data.user.id,
                    fullName: fullName,
                    email: data.user.email || '',
                    contact: profile?.contact || '',
                    address: profile?.address || '',
                    role: role as 'Admin' | 'Manager' | 'User',
                    createdAt: data.user.created_at,
                    updatedAt: data.user.updated_at || new Date().toISOString()
                };

                return {
                    success: true,
                    message: 'Login successful',
                    data: {
                        user: userObj,
                        role: role,
                        accessLevel: {
                            permissions: role === 'Admin' ? ['all'] : ['read'],
                            dashboard: {},
                            features: {}
                        },
                        loginTime: new Date().toISOString(),
                        sessionInfo: {
                            rememberMe,
                            expiresIn: data.session?.expires_in ? `${data.session.expires_in}` : '3600'
                        }
                    },
                    token: data.session?.access_token
                };
            }

            return {
                success: false,
                message: 'Login failed',
                error: 'Unknown error during login'
            };

        } catch (err: any) {
            console.error('Login exception:', err);
            return {
                success: false,
                message: 'An unexpected error occurred',
                error: err.message || 'Unexpected error'
            };
        }
    }

    // Logout
    async logout(): Promise<boolean> {
        const { error } = await supabase.auth.signOut();
        return !error;
    }

    // Check Auth Status
    async checkAuthStatus(): Promise<boolean> {
        const { data } = await supabase.auth.getSession();
        return !!data.session;
    }

    // Get Current User (Me)
    async getCurrentUser(): Promise<User | null> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return null;

        // Fetch profile
        const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

        return {
            _id: user.id,
            fullName: profile?.full_name || user.email || 'Unknown',
            email: user.email || '',
            contact: profile?.contact || '',
            address: profile?.address || '',
            role: (profile?.role as 'Admin' | 'Manager' | 'User') || 'User',
            createdAt: user.created_at,
            updatedAt: profile?.updated_at || new Date().toISOString()
        };
    }
}

export const authService = new AuthService();
export default authService;
