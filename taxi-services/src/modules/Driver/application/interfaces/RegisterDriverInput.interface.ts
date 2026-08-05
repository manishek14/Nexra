export interface RegisterDriverInput {
  userId: number;
  nationalId?: string;
  vehicleInfo?: { plate: string; model: string; color: string; year?: number };
  supportedVehicleTypes?: string[];
  licenseNumber?: string;
  licenseImageUrl?: string;
  licenseBackImageUrl?: string;
  faceImageUrl?: string;
  vehicleImageUrl?: string;
  plateImageUrl?: string;
  referralCode?: string;
  description?: string;
}
