// Deye Cloud API v1.0 response types.
//
// Derived from the Swagger spec each regional host publishes at /v2/api-docs,
// cross-checked against real responses documented by the Home Assistant
// integration (heavenknows1978/hass-deyecloud).
//
// Two traps encoded below:
//  - Almost every metric is nullable, and Deye returns `null` rather than `0`
//    for inactive flows (a site that never exports gets `gridPower: null`).
//  - Timestamps are declared `string` in the spec but arrive as numbers
//    (epoch seconds), so they are typed `string | number`.

/** Every response carries this envelope. HTTP is 200 even on failure. */
export interface DeyeEnvelope {
  code: string; // "1000000" on success — a STRING, not a number
  msg: string;
  success: boolean;
  requestId?: string;
}

export interface DeyeTokenResponse extends DeyeEnvelope {
  accessToken: string;
  refreshToken?: string;
  tokenType?: string;
  expiresIn: string; // seconds, as a STRING (~5183999 ≈ 60 days)
  scope?: string;
  uid?: number;
}

export interface DeyeStation {
  id: number;
  name: string;
  locationLat?: number | null;
  locationLng?: number | null;
  locationAddress?: string | null;
  regionTimezone?: string | null;
  installedCapacity?: number | null; // kWp
  startOperatingTime?: string | number | null;
  createdDate?: string | number | null;
  batterySOC?: number | null;
  connectionStatus?: string | null;
  generationPower?: number | null;
  lastUpdateTime?: string | number | null;
}

export interface DeyeStationListResponse extends DeyeEnvelope {
  /** null (not []) for a business account called without companyId. */
  stationList: DeyeStation[] | null;
  total?: number;
}

/** /v1.0/station/latest — fields sit flat on the root, not in a wrapper. */
export interface DeyeStationLatestResponse extends DeyeEnvelope {
  generationPower?: number | null; // PV production, W
  consumptionPower?: number | null; // site load, W
  gridPower?: number | null; // EXPORT to grid, W
  purchasePower?: number | null; // IMPORT from grid, W
  wirePower?: number | null;
  chargePower?: number | null;
  dischargePower?: number | null;
  batteryPower?: number | null; // signed: negative = charging
  batterySOC?: number | null; // %
  irradiateIntensity?: number | null;
  lastUpdateTime?: string | number | null;
}

/**
 * One row of station history. Energy (`*Value`, kWh) and power (`*Power`, W)
 * are mutually exclusive field families: at granularity 1 the Value fields are
 * null; at granularity 2/3/4 the Power fields are null.
 */
export interface DeyeStationDataItem {
  // Energy totals — populated at granularity 2 (day) / 3 (month) / 4 (year)
  generationValue?: number | null; // PV produced, kWh
  consumptionValue?: number | null; // site load, kWh
  gridValue?: number | null; // EXPORTED to grid, kWh
  purchaseValue?: number | null; // IMPORTED from grid, kWh
  chargeValue?: number | null;
  dischargeValue?: number | null;

  // Instantaneous power — populated at granularity 1 (frame) and by history/power
  generationPower?: number | null;
  consumptionPower?: number | null;
  gridPower?: number | null;
  purchasePower?: number | null;
  wirePower?: number | null;
  chargePower?: number | null;
  dischargePower?: number | null;
  batteryPower?: number | null;
  batterySOC?: number | null; // % — only ever present on power-family rows

  timeStamp?: string | number | null; // epoch seconds

  // Date components. Unused parts are 0, NOT absent — a daily row for
  // 2024-01-01 is {year: 2024, month: 1, day: 1}; a monthly row has day: 0.
  year?: number | null;
  month?: number | null;
  day?: number | null;
}

export interface DeyeStationHistoryResponse extends DeyeEnvelope {
  stationDataItems: DeyeStationDataItem[] | null;
  total?: number;
}

/** granularity for /v1.0/station/history */
export const GRANULARITY = {
  /** intraday ~5-min frames, power fields only, one day per call */
  FRAME: 1,
  /** daily buckets, ≤31 days per call, endAt is EXCLUDED */
  DAY: 2,
  /** monthly buckets, ≤12 months per call */
  MONTH: 3,
  /** yearly buckets */
  YEAR: 4,
} as const;

export type Granularity = (typeof GRANULARITY)[keyof typeof GRANULARITY];
