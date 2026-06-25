import { Controller, Get } from "@nestjs/common";
import { Public } from "./auth/public.decorator";

@Controller()
export class AppController {
  @Public()
  @Get()
  root(): { service: string; status: string } {
    return { service: "api-gateway", status: "ok" };
  }
}
