import { SecurityModule } from './auth/security.js';
import { ResourcesModule } from './resources/resources.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ComunicadosController } from './comunicados.controller.js';

@Module({
  imports: [SecurityModule, PrismaModule, ResourcesModule],
  controllers: [AppController, ComunicadosController],
  providers: [AppService],
})
export class AppModule {}
