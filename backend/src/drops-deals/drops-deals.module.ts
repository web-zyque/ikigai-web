import { Module } from '@nestjs/common';
import { DropsDealsController } from './drops-deals.controller';
import { DropsDealsService } from './drops-deals.service';
import { DbModule } from '../db/db.module';

@Module({
  imports: [DbModule],
  controllers: [DropsDealsController],
  providers: [DropsDealsService],
  exports: [DropsDealsService],
})
export class DropsDealsModule {}
