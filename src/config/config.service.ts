import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class ConfigService {
  constructor(private prisma: PrismaService) {}
  async getAllConfigs() {
    return this.prisma.configCategory.findMany({ include: { items: true } });
  }

  async getConfigByName(name: string) {
    const config = await this.prisma.configCategory.findUnique({
      where: { name },
      include: {
        items: {
          orderBy: {
            name: 'asc',
          },
        },
      },
    });

    if (!config) throw new NotFoundException('Config not found');

    return config;
  }
}
