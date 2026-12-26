# Antariksh

Fly a rocket through the clouds to orbit, dock with a station, and land on the Moon.

**[Play it here](https://shineyrbl-byte.github.io/antariksh/)**

![Screenshot of Antariksh](screenshot.png)

## How it works

- **To orbit:** lean along the guide mark, drop the empty stage, and build sideways speed. Height, fuel, gravity and air resistance use real units, with time running 8 times faster.
- **Docking:** no friction, so every push needs a push back.
- **Moon landing:** one engine, one tank, one landing ring.
- Up to three stars per flight. Works with a keyboard or touch.
- The Earth is drawn at its true size, but its continents are made up.

Inspired by [AstroSim](https://github.com/Aavishkar331/AstroSim) by Aavishkar331. This version is written from scratch. 3D drawing uses [three.js](https://threejs.org) (MIT licence, in `vendor/`).

## Run it

`npm run dev` opens it at http://localhost:4190 (needs Python 3). `npm test` checks the rules (Node 20 or newer). Plain HTML, CSS and JavaScript: no server, no accounts, no keys.
