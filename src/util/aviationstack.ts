// AviationStack API client
// Docs: https://aviationstack.com/documentation

const API_BASE = "http://api.aviationstack.com/v1";
const API_KEY = process.env.AVIATIONSTACK_API_KEY ?? "";

// ── Types ────────────────────────────────────────────────────────────

export type FlightStatus =
    | "scheduled"
    | "active"
    | "landed"
    | "cancelled"
    | "incident"
    | "diverted";

export interface FlightEndpoint {
    airport: string;
    timezone: string;
    iata: string;
    icao: string;
    terminal: string | null;
    gate: string | null;
    delay: number | null;
    scheduled: string; // ISO 8601
    estimated: string | null;
    actual: string | null;
    estimated_runway: string | null;
    actual_runway: string | null;
}

export interface ArrivalEndpoint extends FlightEndpoint {
    baggage: string | null;
}

export interface CodesharedFlight {
    airline_name: string;
    airline_iata: string;
    airline_icao: string;
    flight_number: string;
    flight_iata: string;
    flight_icao: string;
}

export interface LiveData {
    updated: string;
    latitude: number;
    longitude: number;
    altitude: number;
    direction: number;
    speed_horizontal: number;
    speed_vertical: number;
    is_ground: boolean;
}

export interface AviationStackFlight {
    flight_date: string; // "YYYY-MM-DD"
    flight_status: FlightStatus;
    departure: FlightEndpoint;
    arrival: ArrivalEndpoint;
    airline: {
        name: string;
        iata: string;
        icao: string;
    };
    flight: {
        number: string;
        iata: string;
        icao: string;
        codeshared: CodesharedFlight | null;
    };
    aircraft: {
        registration: string | null;
        iata: string | null;
        icao: string | null;
        icao24: string | null;
    };
    live: LiveData | null;
}

export interface Pagination {
    limit: number;
    offset: number;
    count: number;
    total: number;
}

export interface AviationStackResponse {
    pagination: Pagination;
    data: AviationStackFlight[];
}

export interface AviationStackError {
    error: {
        code: string;
        message: string;
        context?: Record<string, { key: string; message: string }[]>;
    };
}

// ── Query parameters ─────────────────────────────────────────────────

export interface FlightsQuery {
    /** IATA flight code, e.g. "AA100" */
    flight_iata?: string;
    /** ICAO flight code, e.g. "AAL100" */
    flight_icao?: string;
    /** Flight number only (no airline prefix), e.g. "100" */
    flight_number?: string;
    /** Filter by airline IATA, e.g. "AA" */
    airline_iata?: string;
    /** Filter by airline ICAO, e.g. "AAL" */
    airline_icao?: string;
    /** Filter by airline name, e.g. "American Airlines" */
    airline_name?: string;
    /** Departure airport IATA, e.g. "JFK" */
    dep_iata?: string;
    /** Arrival airport IATA, e.g. "LHR" */
    arr_iata?: string;
    /** Departure airport ICAO, e.g. "KJFK" */
    dep_icao?: string;
    /** Arrival airport ICAO, e.g. "EGLL" */
    arr_icao?: string;
    /** Filter by flight status */
    flight_status?: FlightStatus;
    /** Historical date (Basic+ plan only), "YYYY-MM-DD" */
    flight_date?: string;
    /** Results per page, max 100 (default 100) */
    limit?: number;
    /** Pagination offset */
    offset?: number;
    /** Minimum departure delay in minutes */
    min_delay_dep?: number;
    /** Minimum arrival delay in minutes */
    min_delay_arr?: number;
    /** Maximum departure delay in minutes */
    max_delay_dep?: number;
    /** Maximum arrival delay in minutes */
    max_delay_arr?: number;
}

// ── API client ───────────────────────────────────────────────────────

function buildUrl(endpoint: string, params: Record<string, string | number | undefined>): string {
    const url = new URL(`${API_BASE}/${endpoint}`);
    url.searchParams.set("access_key", API_KEY);

    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
            url.searchParams.set(key, String(value));
        }
    }

    return url.toString();
}

function isErrorResponse(body: unknown): body is AviationStackError {
    return typeof body === "object" && body !== null && "error" in body;
}

/**
 * Fetch flights from AviationStack.
 *
 * @example
 * // Search by IATA flight code
 * const result = await fetchFlights({ flight_iata: "AA100" });
 *
 * // Search by departure airport
 * const result = await fetchFlights({ dep_iata: "JFK", limit: 10 });
 *
 * // Search active flights only
 * const result = await fetchFlights({ flight_status: "active", limit: 5 });
 */
export async function fetchFlights(query: FlightsQuery): Promise<AviationStackResponse> {
    const url = buildUrl("flights", query as Record<string, string | number | undefined>);

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`AviationStack HTTP error: ${response.status} ${response.statusText}`);
    }

    const body = await response.json();

    if (isErrorResponse(body)) {
        throw new Error(`AviationStack API error [${body.error.code}]: ${body.error.message}`);
    }

    return body as AviationStackResponse;
}

/**
 * Convenience: look up a flight by its IATA code (e.g. "AA100").
 * Returns all matching flight instances (today + recent).
 */
export async function fetchFlightByIata(flightIata: string): Promise<AviationStackFlight[]> {
    const result = await fetchFlights({ flight_iata: flightIata.toUpperCase() });
    return result.data;
}

/**
 * Convenience: look up flights departing from a specific airport.
 */
export async function fetchDepartures(
    airportIata: string,
    options?: { limit?: number; offset?: number; flight_status?: FlightStatus }
): Promise<AviationStackResponse> {
    return fetchFlights({
        dep_iata: airportIata.toUpperCase(),
        ...options,
    });
}

/**
 * Convenience: look up flights arriving at a specific airport.
 */
export async function fetchArrivals(
    airportIata: string,
    options?: { limit?: number; offset?: number; flight_status?: FlightStatus }
): Promise<AviationStackResponse> {
    return fetchFlights({
        arr_iata: airportIata.toUpperCase(),
        ...options,
    });
}
