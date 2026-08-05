import { Test, TestingModule } from '@nestjs/testing';
import { INestMicroservice } from '@nestjs/common';
import { ClientsModule, Transport, ClientProxy } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { SmsService } from '../sms/sms.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { RefreshToken } from './entities/refreshToken.entity';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../../config/redis/redis.service';

describe('AuthController (TCP message patterns)', () => {
  let app: INestMicroservice;
  let client: ClientProxy;
  let authService: jest.Mocked<AuthService>;

  beforeAll(async () => {
    authService = {
      register: jest.fn().mockResolvedValue({ id: 1, phone: '09123456789' }),
      validateUser: jest.fn().mockResolvedValue({ id: 1, phone: '09123456789', role: 'user' }),
      login: jest.fn().mockResolvedValue({
        accessToken: 'access-token-xyz',
        refreshToken: 'refresh-token-xyz',
        user: { id: 1, mobile: '09123456789', role: 'user' },
      }),
      refreshTokens: jest.fn().mockResolvedValue({
        newAccessToken: 'new-access',
        newRefreshToken: 'new-refresh',
      }),
      verifyLoginOtp: jest.fn().mockResolvedValue({
        accessToken: 'access',
        refreshToken: 'refresh',
        isNewUser: false,
      }),
      logout: jest.fn().mockResolvedValue(undefined),
      logoutAllDevices: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<AuthService>;

    const smsService = {
      generateAndSendCode: jest.fn().mockResolvedValue('123456'),
    } as unknown as jest.Mocked<SmsService>;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ClientsModule.register([{ name: 'AUTH_TEST_CLIENT', transport: Transport.TCP }]),
      ],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: SmsService, useValue: smsService },
        { provide: getRepositoryToken(User), useValue: {} },
        { provide: getRepositoryToken(RefreshToken), useValue: {} },
        { provide: JwtService, useValue: {} },
        { provide: ConfigService, useValue: { get: jest.fn() } },
        { provide: RedisService, useValue: {} },
      ],
      controllers: [AuthController],
    }).compile();

    app = moduleFixture.createNestMicroservice({ transport: Transport.TCP });
    await app.listen();
    client = app.get('AUTH_TEST_CLIENT');
    await app.connectTransportListener(client as any);
  });

  afterAll(async () => {
    await app.close();
  });

  it('handles auth_register pattern', async () => {
    const dto = { mobile: '09123456789', password: '123456' };
    const result = await lastValueFrom(client.send('auth_register', dto));

    expect(authService.register).toHaveBeenCalledWith('09123456789', '123456', undefined);
    expect(result.id).toBe(1);
  });

  it('handles auth_login pattern with deviceInfo', async () => {
    const dto = {
      mobile: '09123456789',
      password: '123456',
      deviceId: 'device-1',
      userAgent: 'Mozilla',
      ipAddress: '127.0.0.1',
    };
    const result = await lastValueFrom(client.send('auth_login', dto));

    expect(authService.validateUser).toHaveBeenCalledWith('09123456789', '123456');
    expect(authService.login).toHaveBeenCalledWith(
      { id: 1, phone: '09123456789', role: 'user' },
      { deviceId: 'device-1', userAgent: 'Mozilla', ipAddress: '127.0.0.1' },
    );
    expect(result.accessToken).toBe('access-token-xyz');
  });

  it('handles auth_refresh pattern', async () => {
    const dto = { refreshToken: 'refresh-token-xyz' };
    const result = await lastValueFrom(client.send('auth_refresh', dto));

    expect(authService.refreshTokens).toHaveBeenCalledWith('refresh-token-xyz');
    expect(result.newAccessToken).toBe('new-access');
  });

  it('handles auth_request_login_otp pattern', async () => {
    const dto = { mobile: '09123456789' };
    const result = await lastValueFrom(client.send('auth_request_login_otp', dto));

    expect(result.success).toBe(true);
    expect(result.message).toContain('code sent');
  });

  it('handles auth_verify_otp pattern', async () => {
    const dto = { mobile: '09123456789', code: '123456', fullName: 'Test User' };
    const result = await lastValueFrom(client.send('auth_verify_otp', dto));

    expect(authService.verifyLoginOtp).toHaveBeenCalledWith(
      '09123456789',
      '123456',
      'Test User',
      undefined,
    );
    expect(result.accessToken).toBeDefined();
  });

  it('handles auth_logout pattern', async () => {
    const dto = { userId: 1, refreshToken: 'refresh-token-xyz' };
    const result = await lastValueFrom(client.send('auth_logout', dto));

    expect(authService.logout).toHaveBeenCalledWith(1, 'refresh-token-xyz');
    expect(result.success).toBe(true);
  });

  it('handles auth_logout_all pattern', async () => {
    const dto = { userId: 1 };
    const result = await lastValueFrom(client.send('auth_logout_all', dto));

    expect(authService.logoutAllDevices).toHaveBeenCalledWith(1);
    expect(result.success).toBe(true);
  });
});
