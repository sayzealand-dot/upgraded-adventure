import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { authApi } from '@/api/endpoints';
import type { User, AuthTokens, UserRole } from '@/types';
import { io, Socket } from 'socket.io-client';

interface AuthContextType {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  hasRole: (...roles: UserRole[]) => boolean;
  socket: Socket | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000/realtime';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [tokens, setTokens] = useState<AuthTokens | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('accessToken');
    const storedRefresh = localStorage.getItem('refreshToken');
    if (storedUser && storedToken) {
      setUser(JSON.parse(storedUser));
      setTokens({ accessToken: storedToken, refreshToken: storedRefresh || '', expiresIn: 0 });
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (user && tokens) {
      const newSocket = io(SOCKET_URL, {
        query: { userId: user.id },
        transports: ['websocket', 'polling'],
      });
      setSocket(newSocket);
      return () => { newSocket.close(); };
    }
  }, [user, tokens]);

  const login = useCallback(async (email: string, password: string) => {
    const response = await authApi.login(email, password);
    const data = response.data as any;
    const loginData = data.data || data;
    localStorage.setItem('accessToken', loginData.tokens.accessToken);
    localStorage.setItem('refreshToken', loginData.tokens.refreshToken);
    localStorage.setItem('user', JSON.stringify(loginData.user));
    setUser(loginData.user);
    setTokens(loginData.tokens);
  }, []);

  const register = useCallback(async (data: any) => {
    const response = await authApi.register(data);
    const regData = response.data as any;
    const registerData = regData.data || regData;
    localStorage.setItem('accessToken', registerData.tokens.accessToken);
    localStorage.setItem('refreshToken', registerData.tokens.refreshToken);
    localStorage.setItem('user', JSON.stringify(registerData.user));
    setUser(registerData.user);
    setTokens(registerData.tokens);
  }, []);

  const logout = useCallback(() => {
    authApi.logout(tokens?.refreshToken).catch(() => {});
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setUser(null);
    setTokens(null);
    if (socket) socket.close();
  }, [tokens, socket]);

  const hasRole = useCallback((...roles: UserRole[]) => {
    if (!user) return false;
    return roles.includes(user.role.name);
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        tokens,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        hasRole,
        socket,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
