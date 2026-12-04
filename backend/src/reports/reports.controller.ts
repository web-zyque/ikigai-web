import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { AdminGuard } from '../auth/jwt/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { GetReportsQuerySchema, type GetReportsQueryDto, type ReportsResponse } from './dto/reports.dto';

@Controller('admin/reports')
@UseGuards(AdminGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get()
  async getReports(
    @Query(new ZodValidationPipe(GetReportsQuerySchema)) query: GetReportsQueryDto,
  ): Promise<ReportsResponse> {
    return this.reportsService.getReports(query);
  }
}
