import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private connection: any;
  private channel: any;

  async onModuleInit() {
    await this.connect();
  }

  async onModuleDestroy() {
    await this.channel?.close();
    await this.connection?.close();
  }

  private async connect() {
    try {
      const amqp = await import('amqplib');
      this.connection = await amqp.connect(
        process.env.RABBITMQ_URL || 'amqp://localhost:5672',
      );
      this.channel = await this.connection.createChannel();
      this.logger.log('RabbitMQ connected');
    } catch (error) {
      this.logger.error('Failed to connect to RabbitMQ', error);
    }
  }

  async publish(queue: string, message: unknown, options?: any) {
    if (!this.channel) {
      this.logger.warn('RabbitMQ channel not available');
      return;
    }
    await this.channel.assertQueue(queue, { durable: true });
    this.channel.sendToQueue(
      queue,
      Buffer.from(JSON.stringify(message)),
      { persistent: true, ...options },
    );
  }

  async consume(queue: string, callback: (msg: any) => Promise<void>) {
    if (!this.channel) {
      this.logger.warn('RabbitMQ channel not available');
      return;
    }
    await this.channel.assertQueue(queue, { durable: true });
    await this.channel.consume(queue, async (msg: any) => {
      if (msg) {
        try {
          await callback(msg);
          this.channel.ack(msg);
        } catch (error) {
          this.logger.error(`Error processing message from ${queue}`, error);
          this.channel.nack(msg, false, true);
        }
      }
    });
  }
}
