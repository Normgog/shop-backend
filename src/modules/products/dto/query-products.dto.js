import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class QueryProductsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 12;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  search;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  min_price;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  max_price;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  min_rating;

  @IsOptional()
  @IsIn(['price', 'title'])
  sort_by;

  @IsOptional()
  @IsIn(['asc', 'desc'])
  order;
}
