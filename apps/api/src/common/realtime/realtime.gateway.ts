import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:5173'],
    credentials: true,
  },
  namespace: '/realtime',
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(RealtimeGateway.name);
  private connectedUsers = new Map<string, string>();

  constructor(private jwtService: JwtService) {}

  handleConnection(client: Socket) {
    const token = client.handshake.auth?.token || client.handshake.query?.token as string;
    if (!token) {
      this.logger.warn('WebSocket connection rejected: no token');
      client.disconnect();
      return;
    }

    try {
      const payload = this.jwtService.verify(token);
      const userId = payload.sub || payload.userId;
      if (userId) {
        this.connectedUsers.set(userId, client.id);
        this.logger.log(`User ${userId} connected via WebSocket`);
        this.server.emit('user:online', { userId });
      } else {
        client.disconnect();
      }
    } catch {
      this.logger.warn('WebSocket connection rejected: invalid token');
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    for (const [userId, socketId] of this.connectedUsers.entries()) {
      if (socketId === client.id) {
        this.connectedUsers.delete(userId);
        this.logger.log(`User ${userId} disconnected`);
        this.server.emit('user:offline', { userId });
        break;
      }
    }
  }

  @SubscribeMessage('subscribe:incident')
  handleIncidentSubscribe(@ConnectedSocket() client: Socket, @MessageBody() incidentId: string) {
    client.join(`incident:${incidentId}`);
  }

  @SubscribeMessage('subscribe:alerts')
  handleAlertsSubscribe(@ConnectedSocket() client: Socket) {
    client.join('alerts');
  }

  @SubscribeMessage('subscribe:dashboard')
  handleDashboardSubscribe(@ConnectedSocket() client: Socket) {
    client.join('dashboard');
  }

  emitIncidentUpdate(incidentId: string, data: unknown) {
    this.server.to(`incident:${incidentId}`).emit('incident:updated', data);
  }

  emitNewAlert(data: unknown) {
    this.server.to('alerts').emit('alert:new', data);
  }

  emitDashboardUpdate(data: unknown) {
    this.server.to('dashboard').emit('dashboard:update', data);
  }

  emitNotification(userId: string, data: unknown) {
    const socketId = this.connectedUsers.get(userId);
    if (socketId) {
      this.server.to(socketId).emit('notification', data);
    }
  }

  emitToAll(event: string, data: unknown) {
    this.server.emit(event, data);
  }
}
