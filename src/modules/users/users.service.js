import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) usersRepository) {
    this.usersRepository = usersRepository;
  }

  normalizeEmail(email) {
    return email.trim().toLowerCase();
  }

  findByEmail(email) {
    return this.usersRepository.findOneBy({
      email: this.normalizeEmail(email),
    });
  }

  findById(id) {
    return this.usersRepository.findOneBy({ id });
  }

  async create(data) {
    const user = this.usersRepository.create({
      ...data,
      email: this.normalizeEmail(data.email),
    });

    try {
      return await this.usersRepository.save(user);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        error.driverError.code === '23505' &&
        error.driverError.constraint === 'UQ_users_email'
      ) {
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }
  }

  /**
   * Never expose `password_hash` through the API.
   */
  toPublicUser(user) {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
