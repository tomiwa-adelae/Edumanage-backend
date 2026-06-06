import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../enums/role.enum';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // If no roles are required, allow access
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      return false;
    }

    const schoolID =
      request.params.schoolID || request.params.id || request.params.schoolId;
    if (!schoolID) {
      return false;
    }

    // ✅ Check if the user has a matching main role OR a matching schoolRole
    const hasRole =
      requiredRoles.includes(user.role as Role) || // main role
      (user.schoolRoles || []).some(
        (sr: any) =>
          sr.schoolId === schoolID && requiredRoles.includes(sr.role as Role),
      );
    return hasRole;
  }
}
