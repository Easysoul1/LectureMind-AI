import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AppConfigService } from '../../common/config/app-config.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ILmsProvider, LMS_PROVIDER, LmsCourseSummary } from '../lms/lms.interface';
import { AuthenticatedUser, JwtPayload } from './auth.types';

export interface LoginResponse {
  accessToken: string;
  user: AuthenticatedUser;
  courses: LmsCourseSummary[];
  lmsIntegrationMode: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: AppConfigService,
    @Inject(LMS_PROVIDER) private readonly lmsProvider: ILmsProvider,
  ) {}

  async login(email: string, password: string): Promise<LoginResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      });
    }

    const authUser: AuthenticatedUser = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      externalLmsId: user.externalLmsId,
    };

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      externalLmsId: user.externalLmsId,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.config.env.JWT_SECRET,
      expiresIn: this.config.env.JWT_EXPIRES_IN as Parameters<JwtService['signAsync']>[1] extends {
        expiresIn?: infer E;
      }
        ? E
        : never,
    });

    const courses = await this.lmsProvider.getAuthorizedCourses(user.id, user.role);

    return {
      accessToken,
      user: authUser,
      courses,
      lmsIntegrationMode: this.config.env.LMS_PROVIDER,
    };
  }

  async getProfile(user: AuthenticatedUser): Promise<{
    user: AuthenticatedUser;
    courses: LmsCourseSummary[];
    appName: string;
    institutionName: string;
  }> {
    const courses = await this.lmsProvider.getAuthorizedCourses(user.id, user.role);
    return {
      user,
      courses,
      appName: this.config.env.APP_NAME,
      institutionName: this.config.env.INSTITUTION_NAME,
    };
  }
}
