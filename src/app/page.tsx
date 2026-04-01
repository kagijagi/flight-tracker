"use client";

import { useState } from "react";

interface Flight {
  flightNumber: string;
  startTime: string;
  endTime: string;
  startZone: string;
  endZone: string;
  startLocation: string;
  endLocation: string;
  airline: string;
}

export default function Home() {
  const [flightNumber, setFlightNumber] = useState("");
  const [flights, setFlights] = useState<Flight[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flightNumber.trim()) return;

    setLoading(true);
    setError("");
    setSearched(true);

    try {
      const res = await fetch(`/api/flights?flightNumber=${encodeURIComponent(flightNumber)}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to fetch flights");
      }

      setFlights(data.flights || []);
    } catch (err: any) {
      setError(err.message);
      setFlights([]);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (timeString: string, timeZone: string) => {
    const date = new Date(timeString);
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "numeric",
      hour12: true,
      timeZone: timeZone,
      month: "short",
      day: "numeric",
    }).format(date);
  };

  const getGoogleCalendarUrl = (flight: Flight) => {
    const title = encodeURIComponent(`${flight.airline} Flight ${flight.flightNumber.toUpperCase()}`);

    const formatDate = (dateString: string) => {
      const date = new Date(dateString);
      return date.toISOString().replace(/-|:|\.\d\d\d/g, "");
    };

    const startDate = formatDate(flight.startTime);
    const endDate = formatDate(flight.endTime);

    const details = encodeURIComponent(
      `Flight: ${flight.airline} ${flight.flightNumber.toUpperCase()}\n` +
      `Departure: ${flight.startLocation} (${flight.startZone.replace("_", " ")})\n` +
      `Arrival: ${flight.endLocation} (${flight.endZone.replace("_", " ")})`
    );

    const location = encodeURIComponent(`${flight.startLocation} to ${flight.endLocation}`);

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startDate}/${endDate}&details=${details}&location=${location}`;
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 sm:p-12 font-[family-name:var(--font-geist-sans)] flex flex-col items-center">
      {/* Search Header Section */}
      <div className="w-full max-w-4xl flex flex-col items-center justify-center mt-12 mb-16 space-y-8 text-center animate-fade-in-up">
        <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 backdrop-blur-sm text-indigo-300 text-sm font-medium tracking-wide">
          <span>✈️</span>
          <span>Next-Generation Flight Tracking</span>
        </div>

        <h1 className="text-5xl sm:text-7xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400 drop-shadow-sm">
          SkyTrack
        </h1>

        <p className="text-lg sm:text-xl text-slate-400 max-w-2xl font-light">
          Real-time insights for your journey. Enter a flight number to instantly view schedule, locations, and timezones.
        </p>

        {/* Search Form Glassmorphism */}
        <div className="w-full max-w-md relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
          <form
            onSubmit={handleSearch}
            className="relative w-full"
          >
            <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none text-indigo-400">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="e.g. AA123"
              value={flightNumber}
              onChange={(e) => setFlightNumber(e.target.value)}
              className="block w-full bg-[#171822]/80 backdrop-blur-xl border border-white/10 rounded-full py-4 pl-14 pr-32 text-xl sm:text-2xl text-white placeholder-slate-400 shadow-2xl transition-all duration-300 hover:border-white/20 focus:outline-none focus:border-indigo-500"
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="absolute inset-y-1.5 right-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-8 rounded-full transition-all duration-300 transform active:scale-95 disabled:opacity-70 disabled:hover:bg-indigo-600 disabled:cursor-not-allowed shadow-[0_0_15px_rgba(79,70,229,0.5)] flex items-center justify-center"
            >
              {loading ? (
                <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                "Track"
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Results Section */}
      <div className="w-full max-w-4xl flex flex-col space-y-6 z-10">
        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-2xl backdrop-blur-md text-center">
            {error}
          </div>
        )}

        {searched && !loading && !error && flights.length === 0 && (
          <div className="p-12 border border-white/5 rounded-3xl bg-white/5 backdrop-blur-xl flex flex-col items-center justify-center text-center space-y-4">
            <div className="text-6xl mb-4 opacity-50">🧭</div>
            <h3 className="text-2xl font-semibold text-slate-200">No flights found</h3>
            <p className="text-slate-400">We couldn't find any flights matching "{flightNumber}". Please check the flight number and try again.</p>
          </div>
        )}

        {flights.map((flight, index) => (
          <a
            key={index}
            href={getGoogleCalendarUrl(flight)}
            target="_blank"
            rel="noopener noreferrer"
            className="relative group animate-[slideIn_0.5s_ease-out_forwards] block cursor-pointer"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-[1.75rem] blur opacity-0 group-hover:opacity-30 transition duration-500"></div>
            <div className="relative bg-[#1e2030]/80 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row justify-between items-center md:items-stretch gap-8 transition-all duration-300 hover:border-white/20 hover:bg-[#1e2030] overflow-hidden shadow-2xl">

              {/* Airline Watermark (decorative) */}
              <div className="absolute top-0 right-0 p-8 opacity-[0.03] text-8xl font-black italic select-none pointer-events-none transform translate-x-4 -translate-y-4">
                {flight.airline}
              </div>

              {/* Departure Info */}
              <div className="flex-1 flex flex-col justify-center text-center md:text-left z-10">
                <p className="text-slate-400 text-sm font-medium uppercase tracking-wider mb-2">Departure</p>
                <h2 className="text-3xl sm:text-4xl font-bold text-white mb-1">{formatTime(flight.startTime, flight.startZone)}</h2>
                <div className="text-indigo-300 font-medium mb-1">{flight.startLocation}</div>
                <div className="text-slate-500 text-sm flex items-center justify-center md:justify-start space-x-1">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{flight.startZone.replace("_", " ")}</span>
                </div>
              </div>

              {/* Flight Details Divider */}
              <div className="flex-1 flex flex-col items-center justify-center px-4 w-full md:w-auto z-10 shrink-0">
                <div className="bg-indigo-500/20 text-indigo-300 px-4 py-1.5 rounded-full text-sm font-semibold mb-4 text-center border border-indigo-500/30">
                  {flight.airline} • {flight.flightNumber.toUpperCase()}
                </div>

                <div className="flex items-center w-full max-w-[200px]">
                  <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-indigo-500/50 to-indigo-500/50"></div>
                  <div className="mx-2 text-indigo-400 animate-pulse">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 transform rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                  </div>
                  <div className="h-[2px] w-full bg-gradient-to-r from-indigo-500/50 via-indigo-500/50 to-transparent"></div>
                </div>

                {/* Duration Placeholder (could calculate difference) */}
                <div className="text-slate-500 text-xs mt-4 font-medium tracking-widest uppercase">
                  Direct Flight
                </div>
              </div>

              {/* Arrival Info */}
              <div className="flex-1 flex flex-col justify-center text-center md:text-right z-10">
                <p className="text-slate-400 text-sm font-medium uppercase tracking-wider mb-2">Arrival</p>
                <h2 className="text-3xl sm:text-4xl font-bold text-white mb-1">{formatTime(flight.endTime, flight.endZone)}</h2>
                <div className="text-purple-300 font-medium mb-1">{flight.endLocation}</div>
                <div className="text-slate-500 text-sm flex items-center justify-center md:justify-end space-x-1">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{flight.endZone.replace("_", " ")}</span>
                </div>
              </div>

            </div>
          </a>
        ))}
      </div>

      <style jsx global>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes fade-in-up {
          0% {
            opacity: 0;
            transform: translateY(30px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in-up {
          animation: fade-in-up 1s ease-out forwards;
        }
      `}</style>
    </main>
  );
}
