import { Global, Module } from '@nestjs/common';
import { DemoLmsProvider } from './demo-lms.provider';
import { LMS_PROVIDER } from './lms.interface';

@Global()
@Module({
  providers: [
    DemoLmsProvider,
    {
      provide: LMS_PROVIDER,
      useExisting: DemoLmsProvider,
    },
  ],
  exports: [LMS_PROVIDER, DemoLmsProvider],
})
export class LmsModule {}
