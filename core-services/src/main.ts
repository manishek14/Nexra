import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const host = process.env.CORE_HOST ?? 'localhost';
  const port = parseInt(process.env.CORE_PORT ?? '4000');

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.TCP,
      options: {
        host,
        port,
      },
    },
  );

  app.useGlobalPipes(new ValidationPipe());


  await app.listen();
  console.log(`Core micreservice (TCP) is listning on ${host}:${port}`);
}
bootstrap();
