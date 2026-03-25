import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { NotificationController } from '../src/modules/notification/notification.controller';
import { NotificationService } from '../src/modules/notification/notification.service';
import { NotificationPriority } from '../src/common/enums/notification.enums';

const mockNotificationService = {
  sendNotification: jest.fn().mockResolvedValue({
    requestId: 'req-123',
    acceptedChannels: ['EMAIL'],
  }),
  getByRequestId: jest.fn().mockResolvedValue([]),
  getByUserId: jest.fn().mockResolvedValue([]),
};

describe('Notification (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [NotificationController],
      providers: [
        {
          provide: NotificationService,
          useValue: mockNotificationService,
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
  });

  it('/notifications (POST) - success', async () => {
    const res = await request(app.getHttpServer())
      .post('/notifications')
      .send({
        userId: '550e8400-e29b-41d4-a716-446655440000',
        channels: ['EMAIL'],
        message: 'Test message',
        priority: NotificationPriority.HIGH,
        requestId: 'req-demo-1',
      })
      .expect(202);

    expect(res.body).toEqual({ requestId: 'req-123', acceptedChannels: ['EMAIL'] });
    expect(mockNotificationService.sendNotification).toHaveBeenCalled();
  });

  afterAll(async () => {
    await app.close();
  });
});
