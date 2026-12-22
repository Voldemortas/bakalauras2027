# Geo duomenys

Šiame kataloge yra žemėlapio šaltiniai ir skriptas, generuojantis skaitmenintus (Voronoi) artefaktus.

## Failai

- `base.svg` – pagrindinis šaltinis (SVG).
  - pagrindinis kontūras: `mainland`
  - atskiri regionai (salos/išskirtos teritorijos): `spit`, `region-kp-*`
  - lingvistinių punktų žymekliai: `<circle id="kp_..." cx="..." cy="..." r="...">` su `<desc>` (punkto pavadinimas)
  - SVG paruoštas patogesniam redagavimui Inkscape (sluoksniai/etiketės, bendros klasės)
- `generate.ts` – generavimo skriptas.

## Generavimas

Skriptas:

- nuskaito punktų ID/koordinates iš `geo/base.svg`
- sugeneruoja Voronoi daugiakampius taškams žemėlapio kontūro viduje (naudojant `d3-delaunay` ir `polygon-clipping`; taškai priskiriami regionams pagal `config` faile `generate.ts`)
- įrašo rezultatus į:
  - `artifacts/map.svg` – Voronoi žemėlapis (SVG)
  - `artifacts/points.toml` – punktų metaduomenys (`id`, `x`, `y`, `name`)

Paleidimas:

```sh
bun run generate-artifacts
```

## Artefaktai

`/artifacts` yra ignoruojamas git'e (generuojamas iš `geo/base.svg`).
