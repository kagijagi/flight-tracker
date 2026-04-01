import { NextResponse } from 'next/server';
import { fetchFlightByIata, AviationStackFlight } from '@/util/aviationstack';

export interface Flight {
    flightNumber: string;
    startTime: string;
    endTime: string;
    startZone: string;
    endZone: string;
    startLocation: string;
    endLocation: string;
    airline: string;
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const flightNumber = searchParams.get('flightNumber');

    if (!flightNumber) {
        return NextResponse.json({ error: 'Flight number is required' }, { status: 400 });
    }

    try {
        const aviationFlights = await fetchFlightByIata(flightNumber);

        const matches = aviationFlights.map((f: AviationStackFlight) => ({
            flightNumber: f.flight.iata || `${f.airline.iata}${f.flight.number}`,
            airline: f.airline.name,
            startTime: f.departure.scheduled,
            endTime: f.arrival.scheduled,
            startZone: f.departure.timezone,
            endZone: f.arrival.timezone,
            startLocation: f.departure.airport,
            endLocation: f.arrival.airport,
        }));

        return NextResponse.json({ flights: matches });
    } catch (error) {
        console.error('Error fetching flights:', error);
        return NextResponse.json(
            { error: 'Failed to fetch flight data' },
            { status: 500 }
        );
    }
}
