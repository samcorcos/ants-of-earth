# Fair Oaks • first geography test

## What the build depicts

The opening is a fictional yard inspired by Fair Oaks, California. No imagery, map tiles, measured coordinates, private addresses or observed ant locations went into this layout.

- [Terrain](../src/terrain.js) places the nests, barriers and first food sites by hand in a 3,200 × 2,200 game space. A seed varies later sites and supplies. These units have no surveyed scale.
- [Surface art](../src/yard.js) paints the soil, leaf litter, planted edges and stones procedurally. The [survey map](../src/map.js) uses that same drawing.
- The slanted concrete strip and curving refuge share their geometry with movement costs. The precise crack, shade, heat cycle and travel penalties are gameplay hypotheses. The game tests whether a player takes the direct crossing in cool conditions and seeks shelter as the slab heats up.

## Next experiment • one public path bend

Use **Village Park in Fair Oaks** as a candidate. Confirm the site and public boundary with the [Fair Oaks Recreation & Park District](https://www.forpd.org/). Pick a bend in an interior path adjoining tree canopy, away from homes. If the boundary or the bend is unclear, choose another public park. Never use a player's home location for this test.

Obtain one California National Agriculture Imagery Program (NAIP) orthophoto covering that bend and its matching FGDC metadata. Review the acquisition date, resolution, provider, credit line, access constraints and use constraints before tracing. Keep a record of the tile identifier, source URL, date, attribution text and permission for derivative geometry and distribution. If reuse remains unclear, leave the fictional yard in place.

Trace just the path edges and canopy outline in a local coordinate system. Scale the crop into game space, recording any exaggeration. Exclude houses, addresses, private parcel geometry and raw imagery from the game. Aerial canopy is a cue for potential shade. Infer the ground cover, crack and individual ant routes separately. Ask someone familiar with the park to identify the bend from the survey map without a place label and explain how they would cross it during the hot spell.

## Evidence and limits • 14 December 2026

The [AWS open data catalog entry](https://github.com/awslabs/open-data-registry/blob/main/datasets/naip.yaml) lists **“Public Domain with Attribution”** for NAIP on AWS. Its [distribution documentation](https://github.com/awslabs/open-data-docs/tree/main/docs/naip) describes typical 30–100 cm pixels, a tile index and matching metadata under the `fgdc/` prefix. Its buckets use Requester Pays. No paid request was made.

These are distribution-level references. The cloud network denied access to the park district, USGS and USDA pages during this review. The exact site, current path layout, available imagery and rights for a particular tile remain unverified. No geographic dataset has been downloaded or incorporated.
