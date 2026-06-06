import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { PrismaService } from 'src/prisma/prisma.service';
import { randomUUID } from 'crypto';
import { StudentService } from 'src/student/student.service';
import { notDeleted } from 'src/utils/prismaFilters';

@Injectable()
export class UploadService {
  private s3: S3Client;
  private bucket = process.env.CLOUDFLARE_BUCKET_NAME;
  private publicUrl = process.env.CLOUDFLARE_PUBLIC_URL;

  constructor(
    private prisma: PrismaService,
    private studentService: StudentService,
  ) {
    this.s3 = new S3Client({
      region: 'auto', // Cloudflare uses 'auto'
      endpoint: `https://${process.env.CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.CLOUDFLARE_ACCESS_KEY_ID!,
        secretAccessKey: process.env.CLOUDFLARE_SECRET_ACCESS_KEY!,
      },
    });
  }

  async uploadProfilePicture(userId: string, file: Express.Multer.File) {
    try {
      // 🔹 Fetch user to check for existing image
      const user = await this.prisma.user.findUnique({
        where: { id: userId, ...notDeleted() },
      });
      if (!user) throw new NotFoundException('User not found');

      // 🔹 If user already has an image, delete it from Cloudflare R2
      if (user.image) {
        try {
          // Extract the object key from the stored image URL
          const oldKey = user.image.replace(`${this.publicUrl}/`, '');
          await this.s3.send(
            new DeleteObjectCommand({
              Bucket: this.bucket,
              Key: oldKey,
            }),
          );
        } catch (deleteErr) {
          console.warn(
            'Failed to delete old image from Cloudflare R2:',
            deleteErr,
          );
          // We won’t block the upload just because delete failed
        }
      }

      // 🔹 Generate a new key and upload new image
      const key = `profile-pictures/${userId}/${randomUUID()}-${file.originalname}`;

      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );

      const fileUrl = `${this.publicUrl}/${key}`;

      // 🔹 Update user record
      const updatedUser = await this.prisma.user.update({
        where: { id: userId },
        data: { image: fileUrl },
        include: { school: true },
      });

      return {
        message: 'Profile picture uploaded successfully!',
        imageUrl: fileUrl,
        user: updatedUser,
      };
    } catch (err) {
      throw new InternalServerErrorException('Cloudflare R2 upload failed');
    }
  }

  // 🏫 New method for school logo upload
  async uploadSchoolLogo(schoolId: string, file: Express.Multer.File) {
    try {
      const school = await this.prisma.school.findUnique({
        where: { id: schoolId },
      });
      if (!school) throw new NotFoundException('School not found');

      // Delete old logo if exists
      if (school.logo) {
        try {
          const oldKey = school.logo.replace(`${this.publicUrl}/`, '');
          await this.s3.send(
            new DeleteObjectCommand({ Bucket: this.bucket, Key: oldKey }),
          );
        } catch (deleteErr) {
          console.warn('Failed to delete old logo:', deleteErr);
        }
      }

      // Upload new logo
      const key = `school-logos/${schoolId}/${randomUUID()}-${file.originalname}`;
      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );

      const fileUrl = `${this.publicUrl}/${key}`;

      // Update school record
      const updatedSchool = await this.prisma.school.update({
        where: { id: schoolId },
        data: { logo: fileUrl },
      });

      return {
        message: 'School logo uploaded successfully!',
        logoUrl: fileUrl,
        school: updatedSchool,
      };
    } catch (err) {
      throw new InternalServerErrorException('Cloudflare R2 upload failed');
    }
  }

  async uploadStudentDocument(
    studentId: string,
    type: string,
    file: Express.Multer.File,
  ) {
    try {
      // ✅ Check that student exists
      const user = await this.prisma.user.findUnique({
        where: { id: studentId, role: 'STUDENT', ...notDeleted() },
      });

      if (!user) throw new NotFoundException('Student not found');

      // ✅ Check that student exists
      const student = await this.prisma.student.findUnique({
        where: { userId: user.id },
      });

      if (!student) throw new NotFoundException('Student not found');

      // ✅ Check if existing document of this type exists
      const existingDoc = await this.prisma.studentDocument.findFirst({
        where: { studentId: student.id, type },
      });

      // ✅ Delete old file from Cloudflare (optional but clean)
      if (existingDoc?.url) {
        try {
          const oldKey = existingDoc.url.replace(`${this.publicUrl}/`, '');
          await this.s3.send(
            new DeleteObjectCommand({
              Bucket: this.bucket,
              Key: oldKey,
            }),
          );
        } catch (deleteErr) {
          console.warn('Failed to delete old document:', deleteErr);
        }
      }

      // ✅ Upload new file
      const key = `student-documents/${student.id}/${type}/${randomUUID()}-${file.originalname}`;
      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );

      const fileUrl = `${this.publicUrl}/${key}`;

      // ✅ Upsert record (update if exists, otherwise create)
      const document = await this.prisma.studentDocument.upsert({
        where: {
          // unique compound index recommended in schema:
          // @@unique([studentId, type])
          studentId_type: { studentId: student.id, type },
        },
        update: {
          url: fileUrl,
          status: 'under-review', // reset to review when re-uploaded
          remarks: null,
          createdAt: new Date(),
          name: type,
        },
        create: {
          studentId: student.id,
          type,
          url: fileUrl,
          status: 'under-review',
          name: type,
        },
      });

      await this.studentService.addTimeline(
        student.id,
        'Document upload',
        'New document uploaded.',
      );
      return {
        message: `Document uploaded successfully!`,
        document,
      };
    } catch (err) {
      console.error('Document upload error:', err);
      throw new InternalServerErrorException(
        'Failed to upload student document',
      );
    }
  }

  // src/upload/upload.service.ts
  async uploadAssignmentDocument(teacherId: string, file: Express.Multer.File) {
    try {
      // ✅ Check teacher exists
      const teacher = await this.prisma.user.findUnique({
        where: { id: teacherId, role: 'TEACHER', ...notDeleted() },
      });

      if (!teacher) throw new NotFoundException('Teacher not found');

      // ✅ Generate storage key
      const key = `teacher-assignments/${teacherId}/${randomUUID()}-${file.originalname}`;

      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );

      const fileUrl = `${this.publicUrl}/${key}`;

      return {
        message: 'Assignment file uploaded successfully!',
        url: fileUrl,
      };
    } catch (err) {
      console.error('Upload error:', err);
      throw new InternalServerErrorException(
        'Failed to upload assignment file',
      );
    }
  }

  // src/upload/upload.service.ts
  async uploadAssignmentSubmissionDocument(
    studentId: string,
    file: Express.Multer.File,
  ) {
    try {
      // ✅ Check teacher exists
      const teacher = await this.prisma.user.findUnique({
        where: { id: studentId, role: 'STUDENT', ...notDeleted() },
      });

      if (!teacher) throw new NotFoundException('Teacher not found');

      // ✅ Generate storage key
      const key = `student-assignments-submissions/${studentId}/${randomUUID()}-${file.originalname}`;

      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );

      const fileUrl = `${this.publicUrl}/${key}`;

      return {
        message: 'Assignment file uploaded successfully!',
        url: fileUrl,
      };
    } catch (err) {
      console.error('Upload error:', err);
      throw new InternalServerErrorException(
        'Failed to upload assignment file',
      );
    }
  }
}
