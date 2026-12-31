# Reelplexi
- Every Reelplexi request goes through the one signed request helper in reelplexi.server.ts and is refused when the key or signing secret is missing; an unsigned live key gets the server blocked.
- Player and download links are requested fresh on each press and never stored, because they expire.
- The visitor's website address picks the Reelplexi key (account() in reelplexi.server.ts), because Reelplexi only plays a link on the addresses registered for the key that issued it; unknown addresses use the main key.
