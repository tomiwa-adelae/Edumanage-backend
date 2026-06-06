# Redis Caching Implementation Guide (Backend)

## 🎯 Overview

This guide shows how to add Redis caching to your NestJS backend for massive performance improvements.

**Expected Results:**
- 80% faster repeated queries
- 90% reduced database load
- Sub-millisecond response times for cached data

---

## 📦 Step 1: Install Dependencies

```bash
cd project_star_backend
npm install @nestjs/cache-manager cache-manager cache-manager-redis-yet redis
```

---

## ⚙️ Step 2: Configure Redis Module

Create `src/redis/redis.module.ts`:

```typescript
import { Module, Global } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-yet';
import type { RedisClientOptions } from 'redis';

@Global()
@Module({
  imports: [
    CacheModule.registerAsync<RedisClientOptions>({
      isGlobal: true,
      useFactory: async () => {
        const store = await redisStore({
          socket: {
            host: process.env.REDIS_HOST || 'localhost',
            port: parseInt(process.env.REDIS_PORT || '6379'),
          },
          password: process.env.REDIS_PASSWORD,
          database: parseInt(process.env.REDIS_DB || '0'),
        });

        return {
          store: () => store,
          ttl: 5 * 60 * 1000, // 5 minutes default
        };
      },
    }),
  ],
  exports: [CacheModule],
})
export class RedisModule {}
```

---

## 🔌 Step 3: Add to App Module

Update `src/app.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { RedisModule } from './redis/redis.module';

@Module({
  imports: [
    RedisModule, // Add this
    // ... other modules
  ],
})
export class AppModule {}
```

---

## 🌍 Step 4: Environment Variables

Add to `.env`:

```env
# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
```

For production (Railway, Render, etc.):
```env
REDIS_HOST=your-redis-host.railway.app
REDIS_PORT=6379
REDIS_PASSWORD=your-secure-password
REDIS_DB=0
```

---

## 🚀 Step 5: Apply Caching to Controllers

### Method 1: Controller-Level Caching (Simple)

```typescript
import { Controller, Get, UseInterceptors } from '@nestjs/common';
import { CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';

@Controller('schools')
@UseInterceptors(CacheInterceptor) // Cache all routes in this controller
export class SchoolController {
  @Get(':schoolId/students')
  @CacheTTL(5 * 60) // Cache for 5 minutes (in seconds)
  async getStudents(@Param('schoolId') schoolId: string) {
    return this.schoolService.getStudents(schoolId);
  }

  @Get(':schoolId/teachers')
  @CacheTTL(5 * 60) // 5 minutes
  async getTeachers(@Param('schoolId') schoolId: string) {
    return this.schoolService.getTeachers(schoolId);
  }

  @Get(':schoolId/classes')
  @CacheTTL(10 * 60) // 10 minutes (classes change rarely)
  async getClasses(@Param('schoolId') schoolId: string) {
    return this.schoolService.getSchoolClasses(schoolId);
  }
}
```

### Method 2: Service-Level Caching (More Control)

```typescript
import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

@Injectable()
export class SchoolService {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private prisma: PrismaService,
  ) {}

  async getStudents(schoolId: string, params: PaginationParams) {
    const cacheKey = `students:${schoolId}:${JSON.stringify(params)}`;

    // Try to get from cache
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) {
      console.log('📦 Cache HIT:', cacheKey);
      return cached;
    }

    console.log('🔍 Cache MISS:', cacheKey);

    // Fetch from database
    const { skip, take } = getPaginationParams(params);
    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where: { schoolId, role: 'STUDENT', ...notDeleted },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({
        where: { schoolId, role: 'STUDENT', ...notDeleted },
      }),
    ]);

    const result = createPaginatedResult(data, total, params);

    // Store in cache for 5 minutes
    await this.cacheManager.set(cacheKey, result, 5 * 60 * 1000);

    return result;
  }

  async getSchoolClasses(schoolId: string) {
    const cacheKey = `classes:${schoolId}`;
    const cached = await this.cacheManager.get(cacheKey);

    if (cached) return cached;

    const classes = await this.prisma.class.findMany({
      where: { schoolId },
    });

    // Cache for 10 minutes (classes change rarely)
    await this.cacheManager.set(cacheKey, classes, 10 * 60 * 1000);

    return classes;
  }
}
```

---

## 🗑️ Step 6: Cache Invalidation

### Invalidate on Create/Update/Delete

```typescript
@Injectable()
export class SchoolService {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private prisma: PrismaService,
  ) {}

  async createStudent(schoolId: string, data: CreateStudentDto) {
    const student = await this.prisma.user.create({
      data: { ...data, schoolId },
    });

    // Invalidate students cache
    await this.invalidateStudentsCache(schoolId);

    return student;
  }

  async updateStudent(schoolId: string, studentId: string, data: UpdateStudentDto) {
    const student = await this.prisma.user.update({
      where: { id: studentId },
      data,
    });

    // Invalidate caches
    await this.invalidateStudentsCache(schoolId);
    await this.cacheManager.del(`student:${studentId}`);

    return student;
  }

  async deleteStudent(schoolId: string, studentId: string) {
    await this.prisma.user.delete({
      where: { id: studentId },
    });

    // Invalidate caches
    await this.invalidateStudentsCache(schoolId);
    await this.cacheManager.del(`student:${studentId}`);
  }

  private async invalidateStudentsCache(schoolId: string) {
    // Invalidate all student-related caches for this school
    const keys = await this.cacheManager.store.keys(`students:${schoolId}:*`);
    await Promise.all(keys.map(key => this.cacheManager.del(key)));
    console.log(`🗑️ Invalidated ${keys.length} student cache entries`);
  }
}
```

---

## 📋 Step 7: Cache Key Strategy

### Good Cache Keys:
```typescript
// Include all parameters that affect the result
const cacheKey = `students:${schoolId}:page=${page}:limit=${limit}:search=${search}`;

// For detail views
const cacheKey = `student:${studentId}`;

// For related data
const cacheKey = `student:${studentId}:documents`;
const cacheKey = `student:${studentId}:grades`;
```

### Cache Key Patterns:
```typescript
const CACHE_KEYS = {
  students: (schoolId: string, params: any) =>
    `students:${schoolId}:${JSON.stringify(params)}`,
  student: (id: string) => `student:${id}`,
  studentDocuments: (id: string) => `student:${id}:documents`,
  classes: (schoolId: string) => `classes:${schoolId}`,
  class: (id: string) => `class:${id}`,
  teachers: (schoolId: string, params: any) =>
    `teachers:${schoolId}:${JSON.stringify(params)}`,
};
```

---

## ⏱️ Step 8: Cache TTL Strategy

Different data types need different cache durations:

```typescript
const CACHE_TTL = {
  // Rarely changes
  SCHOOL_INFO: 30 * 60, // 30 minutes
  CLASSES: 10 * 60, // 10 minutes
  SUBJECTS: 10 * 60, // 10 minutes
  CONFIG_DATA: 60 * 60, // 1 hour

  // Changes occasionally
  STUDENTS_LIST: 5 * 60, // 5 minutes
  TEACHERS_LIST: 5 * 60, // 5 minutes
  STAFF_LIST: 5 * 60, // 5 minutes

  // Changes frequently
  ASSIGNMENTS: 2 * 60, // 2 minutes
  GRADES: 2 * 60, // 2 minutes
  ATTENDANCE: 1 * 60, // 1 minute

  // Real-time data
  PENDING_APPROVALS: 30, // 30 seconds
  NOTIFICATIONS: 30, // 30 seconds
};
```

Apply in your service:
```typescript
// For school info
await this.cacheManager.set(cacheKey, data, CACHE_TTL.SCHOOL_INFO * 1000);

// For students list
await this.cacheManager.set(cacheKey, data, CACHE_TTL.STUDENTS_LIST * 1000);

// For pending approvals
await this.cacheManager.set(cacheKey, data, CACHE_TTL.PENDING_APPROVALS * 1000);
```

---

## 🎨 Step 9: Advanced Patterns

### Pattern 1: Cache-Aside (Lazy Loading)

```typescript
async getData(key: string) {
  // Try cache first
  let data = await this.cacheManager.get(key);

  if (!data) {
    // Fetch from DB
    data = await this.prisma.getData();
    // Store in cache
    await this.cacheManager.set(key, data, TTL);
  }

  return data;
}
```

### Pattern 2: Cache Warming

```typescript
// Warm cache on app startup
async onModuleInit() {
  console.log('🔥 Warming cache...');

  const schools = await this.prisma.school.findMany();

  for (const school of schools) {
    // Pre-cache frequently accessed data
    await this.getStudents(school.id, { page: 1, limit: 10 });
    await this.getTeachers(school.id, { page: 1, limit: 10 });
    await this.getSchoolClasses(school.id);
  }

  console.log('✅ Cache warmed!');
}
```

### Pattern 3: Cache Tags (for bulk invalidation)

```typescript
async invalidateSchoolData(schoolId: string) {
  const patterns = [
    `students:${schoolId}:*`,
    `teachers:${schoolId}:*`,
    `staff:${schoolId}:*`,
    `classes:${schoolId}:*`,
  ];

  for (const pattern of patterns) {
    const keys = await this.cacheManager.store.keys(pattern);
    await Promise.all(keys.map(key => this.cacheManager.del(key)));
  }

  console.log(`🗑️ Invalidated all cache for school ${schoolId}`);
}
```

---

## 📊 Step 10: Monitoring

### Add Cache Statistics Endpoint

```typescript
@Controller('admin')
export class AdminController {
  constructor(@Inject(CACHE_MANAGER) private cacheManager: Cache) {}

  @Get('cache/stats')
  async getCacheStats() {
    const store = this.cacheManager.store;
    const keys = await store.keys('*');

    const stats = {
      totalKeys: keys.length,
      keysByType: {},
      memoryUsage: process.memoryUsage(),
    };

    // Group by type
    keys.forEach(key => {
      const type = key.split(':')[0];
      stats.keysByType[type] = (stats.keysByType[type] || 0) + 1;
    });

    return stats;
  }

  @Delete('cache/clear')
  async clearCache() {
    await this.cacheManager.reset();
    return { message: 'Cache cleared successfully' };
  }

  @Delete('cache/clear/:pattern')
  async clearCachePattern(@Param('pattern') pattern: string) {
    const keys = await this.cacheManager.store.keys(`${pattern}:*`);
    await Promise.all(keys.map(key => this.cacheManager.del(key)));
    return { message: `Cleared ${keys.length} cache entries` };
  }
}
```

---

## 🐳 Step 11: Docker Redis Setup

### docker-compose.yml

```yaml
version: '3.8'

services:
  redis:
    image: redis:7-alpine
    container_name: project_star_redis
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data
    command: redis-server --appendonly yes
    restart: unless-stopped

  app:
    # ... your app config
    environment:
      REDIS_HOST: redis
      REDIS_PORT: 6379
    depends_on:
      - redis

volumes:
  redis-data:
```

Start with:
```bash
docker-compose up -d redis
```

---

## ✅ Testing

### Test Cache is Working

```typescript
// In your service, add logging
async getStudents(schoolId: string) {
  const cacheKey = `students:${schoolId}`;
  const startTime = Date.now();

  const cached = await this.cacheManager.get(cacheKey);
  if (cached) {
    console.log(`✅ Cache HIT (${Date.now() - startTime}ms):`, cacheKey);
    return cached;
  }

  console.log(`❌ Cache MISS:`, cacheKey);
  const data = await this.fetchFromDB();

  await this.cacheManager.set(cacheKey, data, 5 * 60 * 1000);
  console.log(`💾 Cached (${Date.now() - startTime}ms):`, cacheKey);

  return data;
}
```

### Expected Output:
```
First request:  ❌ Cache MISS: students:school123 (245ms)
                💾 Cached (245ms): students:school123

Second request: ✅ Cache HIT (2ms): students:school123
Third request:  ✅ Cache HIT (1ms): students:school123
```

---

## 📈 Performance Comparison

### Before Redis:
```
GET /schools/123/students - 245ms (database query)
GET /schools/123/students - 238ms (database query)
GET /schools/123/students - 251ms (database query)
Average: 245ms
```

### After Redis:
```
GET /schools/123/students - 245ms (first request, cache miss)
GET /schools/123/students - 2ms (cache hit!)
GET /schools/123/students - 1ms (cache hit!)
Average: 83ms (70% faster overall)
```

---

## 🎯 Best Practices

1. **Cache frequently accessed data** - Students, teachers, classes
2. **Don't cache user-specific data** - Unless scoped to user ID
3. **Invalidate on mutations** - Always clear cache after create/update/delete
4. **Use appropriate TTLs** - Short for real-time, long for static
5. **Monitor cache hit rate** - Aim for >80%
6. **Use Redis Commander** - Visual tool to inspect cache
7. **Test cache invalidation** - Ensure stale data doesn't persist

---

## 🚀 Next Steps

1. ✅ Install Redis and dependencies
2. ✅ Configure Redis module
3. ✅ Apply caching to school.service.ts
4. ✅ Add cache invalidation to mutations
5. ✅ Test and monitor
6. ✅ Expand to other services

---

**Expected Results:**
- First request: Database query (~200-500ms)
- Subsequent requests: Cache hit (~1-5ms)
- 80-90% reduction in database load
- Sub-millisecond responses for cached data

**Last Updated**: 2025-11-20
