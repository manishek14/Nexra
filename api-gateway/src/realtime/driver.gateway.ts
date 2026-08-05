import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { GatewayRedisService } from './gateway-redis.service';
import { NotFoundException } from '@nestjs/common';

@WebSocketGateway({
  namespace: '/driver',
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
})
export class DriverGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{

  @WebSocketServer()
  server!: Server;

  private socketToDriver = new Map<string, string>();

  constructor(private readonly redis: GatewayRedisService) {}

  afterInit(server: Server) {

    const sub = this.redis.getSubscriber();

    sub.psubscribe('driver:offer:*', 'driver:offer_closed:*');

    sub.on('pmessage', (pattern: string, channel: string, message: string) => {
      try {
        const data = JSON.parse(message);
        const parts = channel.split(':');
        const driverId = parts[2];

        if (!driverId) throw new NotFoundException("شناسه راننده یاقت نشد!")

        this.server.to(`driver:${driverId}`).emit(channel.startsWith('driver:offer_closed') ? 'ride_offer_closed' : 'ride_offer', data);

      } catch (err: any) {
        console.error('Driver gateway pmessage error:', err);
      }
    });
  }

  async handleConnection(client: Socket, ...args: any[]) {
    const driverId = client.handshake.query.driverId as string;

    if (!driverId) {
      client.disconnect();
      return;
    }

    this.socketToDriver.set(client.id, driverId);
    await client.join(`driver:${driverId}`);

  }

  handleDisconnect(client: Socket) {
    const driverId = this.socketToDriver.get(client.id);
    if (driverId) {
      this.socketToDriver.delete(client.id);
    }
  }

  @SubscribeMessage('update_location')
  async handleUpdateLocation(
    @MessageBody() data: { lat: number; lng: number },
    @ConnectedSocket() client: Socket,
  ) {
    return { success: true, receivedAt: new Date().toISOString() };
  }
}
