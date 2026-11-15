import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  @MaxLength(255)
  email;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  firstName;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  lastName;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone;
}
