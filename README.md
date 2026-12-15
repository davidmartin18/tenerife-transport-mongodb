# Tenerife public transport with MongoDB

Exploring and cleaning Tenerife's public transport line catalogue with MongoDB queries and aggregation pipelines — David Martín Arranz. Project for the NoSQL databases module of the Master's in Big Data, Data Science and AI (Complutense University of Madrid).

## Overview

The catalogue has 291 records with 7 fields each. The queries in `transportes_query.js` follow the questions of an analyst who lands on the island and has to understand its network:

1. **How do I leave the airport?** – regex filter, projection and sort.
2. **What if I arrive at night?** – night services.
3. **Which records are not regular lines?** – aggregation and count of tests, taxis, car parks and app fares.
4. **Flagging the real lines** – `updateMany` adds an `es_linea_real` field instead of deleting data.
5. **Overview by zone** – pipeline with `$group`, `$cond` and `$addToSet`.
6. **Where are the lines concentrated?** – pipeline with `$filter`, `$regexMatch` and `$unwind` to extract places from the line names.

## Findings

- 31 of the 291 records (10.7%) are not regular lines. Five of them are hidden in ordinary zones, so filtering by zone alone would miss them.
- The central zone has 118 of the 260 real lines (45%), and Santa Cruz appears in the name of 52.
- Nine lines serve an airport, but none of the nine night services belongs to the southern zone.
- Data quality is uneven: 37 real lines have no commercial number, and names are cut at 50 characters.

## How to run

The file has a single root key, `lineas`, so extract the array before importing it:

```bash
jq '.lineas' data/lineas-de-transporte-publico-en-matriz-o-d-26-10.json > lineas.json
mongoimport --db tenerife --collection transportes --jsonArray --file lineas.json
```

Then open `mongosh tenerife` and run the queries in `transportes_query.js` in order: queries 5 and 6 need the field created in query 4.

## Data

Public transport lines of Tenerife used in the origin–destination matrix (October 2026), from the Spanish open data catalogue, [datos.gob.es](https://datos.gob.es).

---

**ES** – Exploración y limpieza del catálogo de líneas de transporte público de Tenerife con MongoDB: filtros, actualizaciones y pipelines de agregación.
