// The Android app hands over a finished walk in the address. If sign-in comes first, it waits here until the planner opens.
if (location.hash.startsWith('#walk=')) try { localStorage.setItem('prodmaxx-walk-in', location.hash); } catch {}
