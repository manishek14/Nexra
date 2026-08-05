# TODO - Adding Persian Validation Messages to DTOs

## Steps

1. [x] Update `api-gateway/src/estimation/dto/estimate-fare.dto.ts` — add Persian messages to `PointDto` (lat/lng/address) and `EstimateFareDto` (pickup/dropoff/waypoints/vehicleType/discountAmount).
2. [x] Update `api-gateway/src/driver/dto/driver.dto.ts` — add Persian messages to `UpdateLocationDto`, `RegisterDriverDto`, `FindNearbyDriversDto`.
3. [x] Update `api-gateway/src/driver/dto/VehicleInfo.dto.ts` — add Persian messages to `plate`, `model`, `color`, `year`.
4. [x] Update `api-gateway/src/allocation/dto/allocation.dto.ts` — add Persian messages to `AcceptRideDto`, `BroadcastRideDto`.
5. [x] Run TypeScript build (`npx tsc --noEmit` or `nest build`) to verify no errors.

