import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { ValidationPipe } from '@nestjs/common';
import { Queue } from 'bull';
import { getQueueToken } from '@nestjs/bull';

async function bootstrap() {
  const host = process.env.PAYMENT_SERVICE_HOST ?? '0.0.0.0';
  const port = parseInt(process.env.PAYMENT_SERVICE_PORT ?? '4003');

  console.log(`🚀 Starting Payment Service on ${host}:${port}`);

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.TCP,
      options: {
        host,
        port,
        retryAttempts: 5,
        retryDelay: 1000,
      },
    },
  );

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: false,
      forbidNonWhitelisted: false,
      transform: true,
      skipMissingProperties: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Global error handler
  app.useGlobalFilters({
    catch: (exception: any, host: any) => {
      console.error('❌ Global error handler caught:', exception);
      console.error('❌ Exception message:', exception.message);
      console.error('❌ Exception stack:', exception.stack);
      throw exception;
    },
  } as any);

  try {
    await app.listen();
    console.log(`✅ Payment microservice (TCP) is listening on ${host}:${port}`);
  } catch (error: any) {
    console.error(`❌ Failed to start Payment Service:`, error.message);
    console.error(`❌ Full error:`, error);
    process.exit(1);
  }

  try {
    const paymentQueue = app.get<Queue>(getQueueToken('payment-queue'));
    setInterval(() => {
      paymentQueue.add('cleanup-expired', {}, {
        attempts: 1,
        removeOnComplete: true,
      });
    }, 60 * 60 * 1000);
    console.log('✅ Bull payment-queue retrieved successfully');
  } catch (err: any) {
    console.error('❌ Could not retrieve payment-queue:', err?.message ?? err);
  }
}
bootstrap();
