import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
} from '@nestjs/common';
import { DropsDealsService } from './drops-deals.service';
import { AdminGuard } from '../auth/jwt/jwt-auth.guard';
import {
  CreateDropDealSchema,
  UpdateDropDealSchema,
} from './dto/drops-deals.dto';

@Controller('drops-deals')
export class DropsDealsController {
  constructor(private readonly dropsDealsService: DropsDealsService) {}

  @UseGuards(AdminGuard)
  @Post()
  @HttpCode(201)
  create(@Body() body: unknown) {
    const dto = CreateDropDealSchema.parse(body);
    return this.dropsDealsService.create(dto);
  }

  @UseGuards(AdminGuard)
  @Get()
  findAll() {
    return this.dropsDealsService.findAll();
  }

  @Get('active')
  findAllActive() {
    return this.dropsDealsService.findAllActive();
  }

  @UseGuards(AdminGuard)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.dropsDealsService.findOne(id);
  }

  @UseGuards(AdminGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Body() body: unknown) {
    const dto = UpdateDropDealSchema.parse(body);
    return this.dropsDealsService.update(id, dto);
  }

  @UseGuards(AdminGuard)
  @Delete(':id')
  @HttpCode(200)
  remove(@Param('id') id: string) {
    return this.dropsDealsService.remove(id);
  }
}
