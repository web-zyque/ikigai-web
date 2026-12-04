import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { randomInt, randomBytes } from 'crypto';
import { and, desc, eq } from 'drizzle-orm';
import { NeonDatabase } from 'drizzle-orm/neon-serverless';
import { DB } from '../db/db.module';
import * as schema from '../db/schema';
import { admins, otps, users } from '../db/schema';
import type { CreateAdminDto, CreateStaffDto, SignupDto, UpdateAdminProfileDto, ChangePasswordDto, UpdateStaffDto } from './dto/auth.dto';

const normalizePhone = (value: string) => {
  const cleaned = value.replace(/[\s()-]/g, '');
  if (/^\d{10}$/.test(cleaned)) return `+91${cleaned}`;
  if (/^91\d{10}$/.test(cleaned)) return `+${cleaned}`;
  return cleaned;
};

const E164 = /^\+[1-9]\d{9,14}$/;

@Injectable()
export class AuthService {
  constructor(
    @Inject(DB) private db: NeonDatabase<typeof schema>,
    private jwt: JwtService,
  ) {}

  async sendOtp(phone: string) {
    const [existing] = await this.db
      .select()
      .from(users)
      .where(eq(users.phone, phone));
    if (existing) throw new ConflictException('Phone already registered');

    const code = randomInt(100000, 1000000).toString();
    console.log('Generated OTP:', { phone, code });

    await this.db.insert(otps).values({
      phone,
      codeHash: await argon2.hash(code),
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    await this.sendSms(
      phone,
      `Your verification code is ${code}. Valid for 5 minutes.`,
    );
    return { ok: true };
  }

  async verifyOtp(phone: string, otp: string) {
    console.log('Verify OTP attempt:', { phone, otp });
    
    const [row] = await this.db
      .select()
      .from(otps)
      .where(and(eq(otps.phone, phone), eq(otps.consumed, false)))
      .orderBy(desc(otps.createdAt))
      .limit(1);

    console.log('OTP row found for verification:', row ? { 
      id: row.id, 
      phone: row.phone, 
      expiresAt: row.expiresAt, 
      attempts: row.attempts,
      consumed: row.consumed 
    } : 'No row found');

    if (!row || row.expiresAt < new Date() || row.attempts >= 5) {
      console.log('OTP verification failed:', {
        noRow: !row,
        expired: row ? row.expiresAt < new Date() : false,
        tooManyAttempts: row ? row.attempts >= 5 : false
      });
      throw new BadRequestException('OTP invalid or expired');
    }

    console.log('Verifying OTP for verification:', { inputOtp: otp, hasCodeHash: !!row.codeHash });
    const valid = await argon2.verify(row.codeHash, otp);
    console.log('OTP verification result:', valid);
    
    if (!valid) {
      await this.db
        .update(otps)
        .set({ attempts: row.attempts + 1 })
        .where(eq(otps.id, row.id));
      throw new BadRequestException('Wrong OTP');
    }

    await this.db
      .update(otps)
      .set({ consumed: true })
      .where(eq(otps.id, row.id));

    return { ok: true };
  }

  async signup(dto: SignupDto) {
    console.log('Signup attempt:', { phone: dto.phone, otp: dto.otp });
    

    const [row] = await this.db
      .select()
      .from(otps)
      .where(and(
        eq(otps.phone, dto.phone), 
        eq(otps.consumed, true)
      ))
      .orderBy(desc(otps.createdAt))
      .limit(1);

    console.log('OTP row found:', row ? { 
      id: row.id, 
      phone: row.phone, 
      expiresAt: row.expiresAt, 
      attempts: row.attempts,
      consumed: row.consumed 
    } : 'No row found');

    if (!row || row.createdAt < new Date(Date.now() - 10 * 60 * 1000)) {
      throw new BadRequestException('Please verify your OTP first');
    }


    console.log('Final OTP verification for signup:', { inputOtp: dto.otp, hasCodeHash: !!row.codeHash });
    const valid = await argon2.verify(row.codeHash, dto.otp);
    console.log('Final OTP verification result:', valid);
    
    if (!valid) {
      throw new BadRequestException('Wrong OTP');
    }

    try {
      const [user] = await this.db
        .insert(users)
        .values({
          fullName: dto.fullName.trim(),
          phone: dto.phone,
          passwordHash: await argon2.hash(dto.password),
        })
        .returning();
      return this.signToken(user.id, 'CUSTOMER');
    } catch (e: any) {
  
      if (e?.code === '23505')
        throw new ConflictException('Phone already registered');
      throw e;
    }
  }

  async login(identifier: string, password: string) {

    const normalizedPhone = normalizePhone(identifier);
    const isPhone = E164.test(normalizedPhone);
    
    if (isPhone) {

      const [user] = await this.db
        .select()
        .from(users)
        .where(eq(users.phone, normalizedPhone));
      if (user && (await argon2.verify(user.passwordHash, password))) {
        return this.signToken(user.id, 'CUSTOMER');
      }

      // If not found in users, check admins table (staff/admin)
      const [admin] = await this.db
        .select()
        .from(admins)
        .where(and(eq(admins.phone, normalizedPhone), eq(admins.isActive, true)));
      if (admin && (await argon2.verify(admin.passwordHash, password))) {
        return this.signToken(admin.id, admin.role);
      }

      // Neither user nor admin found, or password verification failed
      throw new UnauthorizedException('Invalid credentials');
    } else {

      const [admin] = await this.db
        .select()
        .from(admins)
        .where(and(identifier.includes('@') ? eq(admins.email, identifier.trim().toLowerCase()) : eq(admins.adminId, identifier), eq(admins.isActive, true)));
      if (!admin || !(await argon2.verify(admin.passwordHash, password))) {
        throw new UnauthorizedException('Invalid credentials');
      }
      return this.signToken(admin.id, admin.role);
    }
  }

  async me(userId: string, role?: string) {
    if (role === 'ADMIN' || role === 'STAFF') {
      const [admin] = await this.db
        .select({
          id: admins.id,
          adminId: admins.adminId,
          fullName: admins.fullName,
          email: admins.email,
          role: admins.role,
          isActive: admins.isActive,
          createdAt: admins.createdAt,
        })
        .from(admins)
        .where(eq(admins.id, userId));
      if (!admin) throw new UnauthorizedException();
      return { ...admin, role: admin.role };
    } else {
      const [user] = await this.db
        .select({
          id: users.id,
          fullName: users.fullName,
          phone: users.phone,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(eq(users.id, userId));
      if (!user) throw new UnauthorizedException();
      return { ...user, role: 'CUSTOMER' };
    }
  }

  async createAdmin(dto: CreateAdminDto) {
    try {
      const [admin] = await this.db
        .insert(admins)
        .values({
          adminId: dto.adminId,
          fullName: dto.fullName.trim(),
          email: dto.email.toLowerCase(),
          passwordHash: await argon2.hash(dto.password),
          role: dto.role,
        })
        .returning();
      return {
        id: admin.id,
        adminId: admin.adminId,
        fullName: admin.fullName,
        email: admin.email,
        role: admin.role,
        isActive: admin.isActive,
        createdAt: admin.createdAt,
      };
    } catch (e: any) {
      if (e?.code === '23505') {
        if (e.constraint === 'admins_admin_id_unique') {
          throw new ConflictException('Admin ID already exists');
        }
        if (e.constraint === 'admins_email_unique') {
          throw new ConflictException('Email already registered');
        }
      }
      throw e;
    }
  }

  async listStaff() {
    return this.db.select({ id: admins.id, adminId: admins.adminId, fullName: admins.fullName, email: admins.email, phone: admins.phone, role: admins.role, isActive: admins.isActive, createdAt: admins.createdAt }).from(admins).where(eq(admins.role, 'STAFF')).orderBy(desc(admins.createdAt));
  }

  async createStaff(dto: CreateStaffDto) {
    // Generate sequential zero-padded staff ID: 001, 002, 003, ...
    // Get the count of existing staff to determine next ID
    const existingStaff = await this.db
      .select({ adminId: admins.adminId })
      .from(admins)
      .where(eq(admins.role, 'STAFF'))
      .orderBy(desc(admins.createdAt));

    // Extract numeric IDs from existing staff (filter those that are numeric/sequential)
    const numericIds = existingStaff
      .map((s) => {
        const num = parseInt(s.adminId, 10);
        return isNaN(num) ? 0 : num;
      })
      .filter((num) => num > 0);

    // Get the next ID: max existing + 1, or 1 if no sequential IDs exist
    const nextId = numericIds.length > 0 ? Math.max(...numericIds) + 1 : 1;
    const adminId = String(nextId).padStart(3, '0'); // Format as 001, 002, 003, etc.

    try {
      const [admin] = await this.db.insert(admins).values({ adminId, fullName: dto.fullName, email: dto.email.toLowerCase(), phone: dto.phone, passwordHash: await argon2.hash(dto.password), role: 'STAFF' }).returning({ id: admins.id, adminId: admins.adminId, fullName: admins.fullName, email: admins.email, phone: admins.phone, role: admins.role, isActive: admins.isActive, createdAt: admins.createdAt });
      return admin;
    } catch (e: any) {
      if (e?.code === '23505') throw new ConflictException(e.constraint?.includes('phone') ? 'Phone number already registered' : 'Email already registered');
      throw e;
    }
  }

  async updateStaff(id: string, dto: UpdateStaffDto) {
    try {
      const [updated] = await this.db.update(admins).set({ ...dto, email: dto.email?.toLowerCase(), updatedAt: new Date() }).where(and(eq(admins.id, id), eq(admins.role, 'STAFF'))).returning({ id: admins.id, adminId: admins.adminId, fullName: admins.fullName, email: admins.email, phone: admins.phone, role: admins.role, isActive: admins.isActive, createdAt: admins.createdAt });
      if (!updated) throw new BadRequestException('Staff account not found');
      return updated;
    } catch (e: any) {
      if (e?.code === '23505') throw new ConflictException(e.constraint?.includes('phone') ? 'Phone number already registered' : 'Email already registered');
      throw e;
    }
  }

  async deleteStaff(id: string) {
    const [deleted] = await this.db.delete(admins).where(and(eq(admins.id, id), eq(admins.role, 'STAFF'))).returning({ id: admins.id });
    if (!deleted) throw new BadRequestException('Staff account not found');
    return { ok: true };
  }


  async updateAdminProfile(userId: string, dto: UpdateAdminProfileDto) {
    const updates: Partial<typeof admins.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (dto.fullName !== undefined) updates.fullName = dto.fullName.trim();
    if (dto.email !== undefined) updates.email = dto.email.toLowerCase();

    const [updated] = await this.db
      .update(admins)
      .set(updates)
      .where(eq(admins.id, userId))
      .returning({
        id: admins.id,
        adminId: admins.adminId,
        fullName: admins.fullName,
        email: admins.email,
        role: admins.role,
        isActive: admins.isActive,
        createdAt: admins.createdAt,
      });

    if (!updated) throw new UnauthorizedException();
    return { ...updated, role: updated.role };
  }

  async changeAdminPassword(userId: string, dto: ChangePasswordDto) {
    const [admin] = await this.db
      .select({ passwordHash: admins.passwordHash })
      .from(admins)
      .where(eq(admins.id, userId));

    if (!admin) throw new UnauthorizedException();

    const valid = await argon2.verify(admin.passwordHash, dto.currentPassword);
    if (!valid) throw new BadRequestException('Current password is incorrect');

    await this.db
      .update(admins)
      .set({
        passwordHash: await argon2.hash(dto.newPassword),
        updatedAt: new Date(),
      })
      .where(eq(admins.id, userId));

    return { ok: true };
  }
  private signToken(userId: string, role: 'CUSTOMER' | 'ADMIN' | 'STAFF' = 'CUSTOMER') {
    return this.jwt.sign({ sub: userId, role });
  }

  private async sendSms(phone: string, message: string) {

    console.log(`[SMS] ${phone}: ${message}`);
    
    if (process.env.NODE_ENV === 'production') {
      // TODO: call MSG91 / Twilio here
      throw new Error('SMS provider not configured');
    }
  }
}
