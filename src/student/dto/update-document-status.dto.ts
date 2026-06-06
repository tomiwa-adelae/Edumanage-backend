import { IsOptional, IsString } from 'class-validator';

export class UpdateDocumentStatusDto {
  @IsString()
  @IsOptional()
  remarks: string;
}
