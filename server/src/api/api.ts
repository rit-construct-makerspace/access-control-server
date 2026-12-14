import expressWs from 'express-ws';
import * as DeviceAPI from "./devices/deviceApi.js";
import * as ShiftCalendarAPI from "./shifts/shiftCalendarApi.js";

export function registerEndpoints(app: expressWs.Application) {
  DeviceAPI.registerEndpoints(app);
  ShiftCalendarAPI.registerEndpoints(app);
}