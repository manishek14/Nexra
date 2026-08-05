import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';

async function bootstrap() {
  const host = process.env.INSTALLMENT_HOST ?? '127.0.0.1';
  const port = parseInt(process.env.INSTALLMENT_PORT ?? '4004');

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
    transport: Transport.TCP,
    options: {
      host,
      port
    }
  });
  await app.listen();
  console.log(`Taxi microservice (TCP) is listening on ${host}:${port}`);
}
bootstrap();
