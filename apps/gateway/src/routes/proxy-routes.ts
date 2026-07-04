export interface ProxyRoute {
  path: string;
  target: string;
  auth: boolean;
  ws?: boolean;
}

export const routes: ProxyRoute[] = [
  {
    path: '/api/v1/auth',
    target: process.env.AUTH_SERVICE_URL || 'http://localhost:4000',
    auth: false,
  },
  {
    path: '/api/v1/incidents',
    target: process.env.API_SERVICE_URL || 'http://localhost:4000',
    auth: true,
  },
  {
    path: '/api/v1/alerts',
    target: process.env.API_SERVICE_URL || 'http://localhost:4000',
    auth: true,
  },
  {
    path: '/api/v1/reports',
    target: process.env.API_SERVICE_URL || 'http://localhost:4000',
    auth: true,
  },
  {
    path: '/api/v1/dashboard',
    target: process.env.API_SERVICE_URL || 'http://localhost:4000',
    auth: true,
  },
  {
    path: '/api/v1/analytics',
    target: process.env.API_SERVICE_URL || 'http://localhost:4000',
    auth: true,
  },
  {
    path: '/api/v1/users',
    target: process.env.API_SERVICE_URL || 'http://localhost:4000',
    auth: true,
  },
  {
    path: '/api/v1/sources',
    target: process.env.API_SERVICE_URL || 'http://localhost:4000',
    auth: true,
  },
  {
    path: '/api/v1/ai',
    target: process.env.API_SERVICE_URL || 'http://localhost:4000',
    auth: true,
  },
  {
    path: '/api/v1/search',
    target: process.env.API_SERVICE_URL || 'http://localhost:4000',
    auth: true,
  },
  {
    path: '/api/v1/files',
    target: process.env.API_SERVICE_URL || 'http://localhost:4000',
    auth: true,
  },
  {
    path: '/api/v1/notifications',
    target: process.env.API_SERVICE_URL || 'http://localhost:4000',
    auth: true,
  },
  {
    path: '/api/v1/settings',
    target: process.env.API_SERVICE_URL || 'http://localhost:4000',
    auth: true,
  },
  {
    path: '/api/v1/blogs',
    target: process.env.API_SERVICE_URL || 'http://localhost:4000',
    auth: false,
  },
  {
    path: '/graphql',
    target: process.env.API_SERVICE_URL || 'http://localhost:4000',
    auth: true,
  },
  {
    path: '/socket.io',
    target: process.env.API_SERVICE_URL || 'http://localhost:4000',
    auth: false,
    ws: true,
  },
];
