import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PromoCode } from './entities/promo-code.entity';

@Injectable()
export class PromoCodesService {
  constructor(@InjectRepository(PromoCode) promoCodeRepository) {
    this.promoCodeRepository = promoCodeRepository;
  }

  findActiveByCode(code) {
    return this.promoCodeRepository
      .createQueryBuilder('promo')
      .where('LOWER(promo.code) = LOWER(:code)', { code: code.trim() })
      .andWhere('promo.isActive = true')
      .getOne();
  }
}
