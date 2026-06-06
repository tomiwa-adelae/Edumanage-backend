import { Controller, Get, Param } from '@nestjs/common';
import { ConfigService } from './config.service';

@Controller('config')
export class ConfigController {
  constructor(private readonly configService: ConfigService) {}

  @Get()
  async getAll() {
    return this.configService.getAllConfigs();
  }

  @Get(':name')
  async getConfig(@Param('name') name: string) {
    return this.configService.getConfigByName(name.toUpperCase());
  }
}
