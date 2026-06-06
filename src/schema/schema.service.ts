import { Injectable } from '@nestjs/common';
import { CreateSchemaDto } from './dto/create-schema.dto';
import { UpdateSchemaDto } from './dto/update-schema.dto';
import { getDMMF } from '@prisma/internals';
import fs from 'fs';
import { startCase } from 'lodash';

@Injectable()
export class SchemaService {
  private dmmf: any;

  constructor() {
    this.loadSchema();
  }

  private async loadSchema() {
    const schema = fs.readFileSync('./prisma/schema.prisma', 'utf-8');
    this.dmmf = await getDMMF({ datamodel: schema });
  }

  async getModelFields(modelName: string) {
    const model = this.dmmf.datamodel.models.find((m) => m.name === modelName);
    if (!model)
      throw new Error(`Model "${modelName}" not found in Prisma schema`);

    return model.fields
      .filter(
        (f: any) =>
          !['id', 'createdAt', 'updatedAt'].includes(f.name) && !f.relationName, // skip relational joins unless you want them
      )
      .map((f: any) => ({
        key: f.name,
        label: startCase(f.name),
        type: f.type,
        required: f.isRequired,
        isList: f.isList,
      }));
  }
}
