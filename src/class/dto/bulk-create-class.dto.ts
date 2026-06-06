import { Type } from 'class-transformer';
import { ValidateNested, ArrayNotEmpty } from 'class-validator';
import { CreateClassDto } from './create-class.dto';

export class BulkCreateClassDto {
  @ValidateNested({ each: true })
  @Type(() => CreateClassDto)
  @ArrayNotEmpty()
  classes: CreateClassDto[];
}
