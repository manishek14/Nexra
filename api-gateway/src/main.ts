import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { RpcExceptionFilter } from './common/filters/rpc-exception.filter';
import { JwtAuthGuard } from './core/guards/jwtAuth.guard';
import { RolesGuard } from './core/guards/roles.guard';
import { TransformResponseInterceptor } from './common/interceptor/tarnsformResponse.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const reflector = app.get(Reflector);

  // app.useGlobalInterceptors(new TransformResponseInterceptor());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // app.useGlobalFilters(new RpcExceptionFilter());

  app.useGlobalGuards(
    new JwtAuthGuard(reflector),
    new RolesGuard(reflector),
  );

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  console.log(`api gateway running on port : ${port}`);
}
bootstrap();
