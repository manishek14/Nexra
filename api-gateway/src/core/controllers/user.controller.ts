import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Put, UseGuards } from "@nestjs/common";
import { CoreService } from "../core.service";
import { CreateUserDto } from "../dto/users/create-user.dto";
import { UpdateUserDto } from "../dto/users/update-user.dto";
import { Role } from "../decorators/roles.decorator";
import { Roles } from "@/shared/enums/user.role.enum";
import { JwtAuthGuard } from "../guards/jwtAuth.guard";
import { AuthGuard } from "@nestjs/passport";

@Controller("users")
@UseGuards(JwtAuthGuard)
export class UserController {
    constructor(
        private readonly coreService : CoreService
    ){}
    
    @Post()
    async createUser(@Body() dto : CreateUserDto) {
        return await this.coreService.send("users_create", dto)
    }

    @Role(Roles.ADMIN)
    @Get()
    async getAll() {
        return await this.coreService.send("users_get_all");
    }

    @Get(':id')
    async getById(@Param('id', ParseIntPipe) id: number) {
        return await this.coreService.send("users_find_by_id", { id });
    }

    @Get('phone/:phone')
    async getByPhone(@Param('phone') phone: string) {
        return await this.coreService.send("users_find_by_phone", { phone });
    }

    @Get('email/:email')
    async getByEmail(@Param('email') email: string) {
        return await this.coreService.send("users_find_by_email", { email });
    }

    @Put(':id')
    async update( @Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserDto) {
      return this.coreService.send('users_update', { id, dto });
    }

    @Patch(':id/partial')
    async updatePartial(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserDto) {
      return this.coreService.send('users_update_partial', { id, dto });
    }
}