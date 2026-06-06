import fs from 'fs';
import path from 'path';
import ExcelJS from 'exceljs';
import { getDMMF } from '@prisma/internals';

// Paths
const SCHEMA_PATH = path.join(process.cwd(), 'prisma/schema.prisma');
const OUTPUT_DIR = path.join(process.cwd(), 'public/templates');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'subject-import-template.xlsx');

// Fields we don’t want in the Excel
const EXCLUDED_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'schoolId',
  'ownerId',
  'assignments',
  'teachers',
  'students',
  'slug',
];

// 🧩 Generate the Subject import template
export async function generateSubjectTemplate() {
  console.log('🔍 Reading Prisma schema...');
  const schema = fs.readFileSync(SCHEMA_PATH, 'utf-8');
  const dmmf = await getDMMF({ datamodel: schema });

  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const workbook = new ExcelJS.Workbook();
  const subjectModel = dmmf.datamodel.models.find((m) => m.name === 'Subject');

  if (!subjectModel) throw new Error('❌ Subject model not found in schema!');

  const sheet = workbook.addWorksheet('Subject Template');

  // Extract valid scalar fields from Prisma
  const fields = subjectModel.fields.filter(
    (f) => !EXCLUDED_FIELDS.includes(f.name) && f.kind !== 'object',
  );

  // Prevent duplicate columns (remove manual addition of ones already in model)
  const uniqueFields = fields.filter(
    (f) => f.name !== 'classes' && f.name !== 'isCore',
  );

  // Define columns using Prisma model + manually added fields
  const columns = [
    ...uniqueFields.map((f) => ({
      header: f.name,
      key: f.name,
      width: 20,
    })),
    {
      header: 'classes',
      key: 'classes',
      width: 25,
    },
    {
      header: 'isCore',
      key: 'isCore',
      width: 10,
    },
  ];

  sheet.columns = columns;

  // Example row with placeholder values
  const exampleRow = uniqueFields.map((f) => {
    if (f.isRequired && !f.hasDefaultValue) {
      if (f.type === 'String') return `Sample_${f.name}`;
      if (f.type === 'Int') return 1;
      if (f.type === 'Boolean') return 'TRUE';
      if (f.type === 'DateTime') return new Date().toISOString().split('T')[0];
    }
    return '';
  });

  // Add only one example for `classes` and `isCore`
  exampleRow.push('SS1,SS2,SS3'); // classes
  exampleRow.push('TRUE'); // isCore

  sheet.addRow(exampleRow);

  // Highlight required fields
  sheet.getRow(1).eachCell((cell, colNumber) => {
    const field = columns[colNumber - 1];
    const prismaField = fields.find((f) => f.name === field.key);

    if (
      field.key === 'classes' ||
      field.key === 'isCore' ||
      (prismaField?.isRequired && !prismaField?.hasDefaultValue)
    ) {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF9E79F' }, // light yellow
      };
    }
  });

  await workbook.xlsx.writeFile(OUTPUT_FILE);
  console.log(`✅ Subject import template generated: ${OUTPUT_FILE}`);
}

// Run when executed directly
generateSubjectTemplate().catch((err) => {
  console.error('❌ Error generating subject template:', err);
});
