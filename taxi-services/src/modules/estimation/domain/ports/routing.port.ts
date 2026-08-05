export const ROUTING_PORT = Symbol('ROUTING_PORT');

export interface RouteInfo {
  distanceInKm: number;
  durationInSeconds: number;
  overviewPolyline?: string;
}

export interface Point {
  lat: number;
  lng: number;
}

export interface RoutingPort {
  getRoute(origin: Point, destination: Point, waypoints?: Point[]): Promise<RouteInfo>;
}
